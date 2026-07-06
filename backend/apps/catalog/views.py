from rest_framework import viewsets, status, generics
from rest_framework.decorators import action, api_view, permission_classes
from rest_framework.permissions import IsAuthenticated, AllowAny
from rest_framework.response import Response
from django.db.models import Q, Count, Sum
from django.db.models.deletion import ProtectedError
from .models import Category, CatalogColor, CatalogSize, Product, ProductColorImage, ProductVariant, Review
from .serializers import (
    CategorySerializer, CatalogColorSerializer, CatalogSizeSerializer,
    AdminProductListSerializer, AdminProductDetailSerializer, AdminProductWriteSerializer,
    StorefrontProductListSerializer, StorefrontProductDetailSerializer,
    ReviewSerializer, ProductStatsSerializer, ProductColorImageSerializer,
)
from apps.promotions.utils import get_active_promoted_product_ids


# --- Storefront Views ---

class StorefrontCategoryListView(generics.ListAPIView):
    permission_classes = [AllowAny]
    serializer_class = CategorySerializer
    pagination_class = None

    def get_queryset(self):
        return Category.objects.filter(visible=True)


class StorefrontProductListView(generics.ListAPIView):
    permission_classes = [AllowAny]
    serializer_class = StorefrontProductListSerializer

    def get_queryset(self):
        qs = Product.objects.filter(status='published').select_related('category').prefetch_related(
            'color_images__color', 'variants__color', 'variants__size', 'product_promotions'
        )
        category = self.request.query_params.get('category')
        if category:
            qs = qs.filter(category__slug=category)

        q = self.request.query_params.get('q')
        if q:
            qs = qs.filter(Q(name_fr__icontains=q) | Q(name_ar__icontains=q))

        colors = self.request.query_params.get('colors')
        if colors:
            color_ids = [c.strip() for c in colors.split(',') if c.strip()]
            qs = qs.filter(variants__color__slug__in=color_ids).distinct()

        sizes = self.request.query_params.get('sizes')
        if sizes:
            size_labels = [s.strip() for s in sizes.split(',') if s.strip()]
            qs = qs.filter(variants__size__label__in=size_labels).distinct()

        min_price = self.request.query_params.get('minPrice')
        if min_price:
            qs = qs.filter(sell_price__gte=int(min_price))

        max_price = self.request.query_params.get('maxPrice')
        if max_price:
            qs = qs.filter(sell_price__lte=int(max_price))

        sale = self.request.query_params.get('sale')
        if sale == 'true':
            promoted_product_ids = get_active_promoted_product_ids()
            qs = qs.filter(
                Q(sale_price__isnull=False)
                | Q(variants__compare_at_price__isnull=False)
                | Q(id__in=promoted_product_ids)
            ).distinct()

        sort = self.request.query_params.get('sort', 'newest')
        if sort == 'price_asc':
            qs = qs.order_by('sell_price')
        elif sort == 'price_desc':
            qs = qs.order_by('-sell_price')
        elif sort == 'name_asc':
            qs = qs.order_by('name_fr')
        else:
            qs = qs.order_by('-created_at')

        return qs


class StorefrontProductDetailView(generics.RetrieveAPIView):
    permission_classes = [AllowAny]
    serializer_class = StorefrontProductDetailSerializer
    lookup_field = 'slug'

    def get_queryset(self):
        return Product.objects.filter(status='published').select_related('category').prefetch_related(
            'color_images__color', 'variants__color', 'variants__size', 'reviews',
            'product_promotions'
        )


class StorefrontProductByIdView(generics.RetrieveAPIView):
    permission_classes = [AllowAny]
    serializer_class = StorefrontProductDetailSerializer
    lookup_field = 'pk'

    def get_queryset(self):
        return Product.objects.filter(status='published').select_related('category').prefetch_related(
            'color_images__color', 'variants__color', 'variants__size', 'reviews',
            'product_promotions'
        )


@api_view(['GET'])
@permission_classes([AllowAny])
def storefront_product_reviews(request, slug):
    try:
        product = Product.objects.get(slug=slug, status='published')
    except Product.DoesNotExist:
        return Response({'detail': 'not found'}, status=404)
    reviews = product.reviews.all()
    return Response(ReviewSerializer(reviews, many=True).data)


@api_view(['GET'])
@permission_classes([AllowAny])
def storefront_related_products(request, slug):
    try:
        product = Product.objects.get(slug=slug, status='published')
    except Product.DoesNotExist:
        return Response({'detail': 'not found'}, status=404)
    related = Product.objects.filter(
        category=product.category, status='published'
    ).exclude(id=product.id).prefetch_related(
        'color_images__color', 'variants__color', 'variants__size', 'product_promotions'
    )[:4]
    serializer = StorefrontProductListSerializer(related, many=True, context={'request': request})
    return Response(serializer.data)


@api_view(['GET'])
@permission_classes([AllowAny])
def storefront_featured_products(request):
    from apps.promotions.models import FeaturedHomepageProduct
    base_queryset = Product.objects.filter(
        status='published',
    ).select_related(
        'category',
    ).prefetch_related(
        'color_images__color', 'variants__color', 'variants__size', 'product_promotions'
    )

    featured = (
        FeaturedHomepageProduct.objects.filter(is_active=True)
        .select_related('product__category')
        .prefetch_related(
            'product__color_images__color',
            'product__variants__color',
            'product__variants__size',
            'product__product_promotions',
        )
        .order_by('order')
    )

    products = []
    seen_ids = set()

    for featured_item in featured:
        product = featured_item.product
        if product.status != 'published' or product.id in seen_ids:
            continue
        products.append(product)
        seen_ids.add(product.id)
        if len(products) >= 4:
            break

    if len(products) < 4:
        fallback = base_queryset.filter(is_featured=True).exclude(id__in=seen_ids)
        for product in fallback:
            products.append(product)
            seen_ids.add(product.id)
            if len(products) >= 4:
                break

    serializer = StorefrontProductListSerializer(products, many=True, context={'request': request})
    return Response(serializer.data)


@api_view(['GET'])
@permission_classes([AllowAny])
def storefront_catalog_colors(request):
    colors = CatalogColor.objects.filter(active=True)
    return Response(CatalogColorSerializer(colors, many=True).data)


@api_view(['GET'])
@permission_classes([AllowAny])
def storefront_catalog_sizes(request):
    sizes = CatalogSize.objects.filter(active=True)
    return Response(CatalogSizeSerializer(sizes, many=True).data)


# --- Admin Views ---

class AdminProductViewSet(viewsets.ModelViewSet):
    permission_classes = [IsAuthenticated]

    def get_serializer_class(self):
        if self.action in ('create', 'update', 'partial_update'):
            return AdminProductWriteSerializer
        if self.action == 'retrieve':
            return AdminProductDetailSerializer
        return AdminProductListSerializer

    def get_queryset(self):
        qs = Product.objects.select_related('category').prefetch_related(
            'colors', 'color_images__color', 'variants__color', 'variants__size', 'reviews'
        )
        status_filter = self.request.query_params.get('status')
        if status_filter:
            qs = qs.filter(status=status_filter)
        category = self.request.query_params.get('category')
        if category:
            qs = qs.filter(category__slug=category)
        q = self.request.query_params.get('q')
        if q:
            qs = qs.filter(Q(name_fr__icontains=q) | Q(name_ar__icontains=q) | Q(slug__icontains=q))
        return qs

    @action(detail=False, methods=['get'])
    def stats(self, request):
        products = Product.objects.all()
        out_of_stock_count = Product.objects.filter(
            status='published'
        ).exclude(
            variants__stock_qty__gt=0
        ).distinct().count()
        data = {
            'total': products.count(),
            'published': products.filter(status='published').count(),
            'draft': products.filter(status='draft').count(),
            'archived': products.filter(status='archived').count(),
            'featured': products.filter(is_featured=True).count(),
            'out_of_stock': out_of_stock_count,
        }
        return Response(data)

    @action(detail=True, methods=['post'])
    def duplicate(self, request, pk=None):
        original = self.get_object()
        new_product = Product.objects.create(
            slug=f"{original.slug}-copy-{Product.objects.count()}",
            category=original.category,
            name_fr=f"{original.name_fr} (copie)",
            name_ar=original.name_ar,
            short_description_fr=original.short_description_fr,
            short_description_ar=original.short_description_ar,
            description_fr=original.description_fr,
            description_ar=original.description_ar,
            material_fr=original.material_fr,
            material_ar=original.material_ar,
            care_fr=original.care_fr,
            care_ar=original.care_ar,
            buy_price=original.buy_price,
            sell_price=original.sell_price,
            status='draft',
            artworks=original.artworks,
        )
        new_product.colors.set(original.colors.all())
        for v in original.variants.all():
            ProductVariant.objects.create(
                product=new_product, color=v.color, size=v.size,
                sku='', stock_qty=0, is_active=v.is_active,
                price=v.price, compare_at_price=v.compare_at_price,
            )
        for ci in original.color_images.all():
            ProductColorImage.objects.create(
                product=new_product, color=ci.color, image=ci.image,
                order=ci.order, is_primary=ci.is_primary,
            )
        serializer = AdminProductDetailSerializer(new_product, context={'request': request})
        return Response(serializer.data, status=201)

    @action(detail=True, methods=['post'], url_path='toggle-status')
    def toggle_status(self, request, pk=None):
        product = self.get_object()
        if product.status == 'published':
            product.status = 'draft'
        elif product.status == 'draft':
            product.status = 'published'
        elif product.status == 'archived':
            product.status = 'draft'
        product.save()
        return Response(AdminProductListSerializer(product, context={'request': request}).data)

    @action(detail=True, methods=['post'], url_path='toggle-featured')
    def toggle_featured(self, request, pk=None):
        product = self.get_object()
        if not product.is_featured and Product.objects.filter(
            is_featured=True
        ).exclude(status='archived').exclude(pk=product.pk).count() >= 4:
            return Response(
                {'detail': 'featured-limit-reached', 'limit': 4},
                status=status.HTTP_400_BAD_REQUEST,
            )
        product.is_featured = not product.is_featured
        product.save()
        return Response(AdminProductListSerializer(product, context={'request': request}).data)


class AdminColorViewSet(viewsets.ModelViewSet):
    permission_classes = [IsAuthenticated]
    serializer_class = CatalogColorSerializer
    queryset = CatalogColor.objects.all()
    pagination_class = None

    @action(detail=True, methods=['post'])
    def toggle(self, request, pk=None):
        color = self.get_object()
        color.active = not color.active
        color.save()
        return Response(CatalogColorSerializer(color).data)


class AdminSizeViewSet(viewsets.ModelViewSet):
    permission_classes = [IsAuthenticated]
    serializer_class = CatalogSizeSerializer
    queryset = CatalogSize.objects.all()
    pagination_class = None

    def destroy(self, request, *args, **kwargs):
        try:
            return super().destroy(request, *args, **kwargs)
        except ProtectedError:
            return Response(
                {'detail': 'Cette taille est deja utilisee par un ou plusieurs produits.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

    @action(detail=True, methods=['post'])
    def toggle(self, request, pk=None):
        size = self.get_object()
        size.active = not size.active
        size.save()
        return Response(CatalogSizeSerializer(size).data)
