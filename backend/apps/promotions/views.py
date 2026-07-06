from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated, AllowAny
from rest_framework.response import Response
from rest_framework import status

from .models import ProductPromotion, Coupon, FeaturedHomepageProduct, TopBarSettings
from .serializers import (
    ProductPromotionSerializer, CouponSerializer, CouponWriteSerializer,
    FeaturedHomepageProductSerializer, TopBarSettingsSerializer,
    PromotionPreviewRequestSerializer, CouponValidateSerializer,
)
from apps.catalog.models import Product


FEATURED_LIMIT = 4


def _featured_products_queryset():
    return Product.objects.filter(is_featured=True).exclude(
        status='archived'
    ).order_by('-updated_at', '-created_at', '-id')[:FEATURED_LIMIT]


def _sync_featured_homepage_items():
    desired_products = list(_featured_products_queryset())
    desired_ids = [product.id for product in desired_products]
    existing_items = list(
        FeaturedHomepageProduct.objects.select_related('product').order_by('order', 'id')
    )
    existing_by_product_id = {item.product_id: item for item in existing_items}

    stale_item_ids = [
        item.id for item in existing_items if item.product_id not in desired_ids
    ]
    if stale_item_ids:
        FeaturedHomepageProduct.objects.filter(id__in=stale_item_ids).delete()

    ordered_product_ids = [
        item.product_id for item in existing_items if item.product_id in desired_ids
    ]

    for product in desired_products:
        if product.id not in existing_by_product_id:
            existing_by_product_id[product.id] = FeaturedHomepageProduct.objects.create(
                product=product,
                order=0,
                is_active=True,
            )
            ordered_product_ids.append(product.id)

    for product in desired_products:
        if product.id not in ordered_product_ids:
            ordered_product_ids.append(product.id)

    for order, product_id in enumerate(ordered_product_ids, start=1):
        item = existing_by_product_id.get(product_id)
        if item and item.order != order:
            item.order = order
            item.save(update_fields=['order'])

    return FeaturedHomepageProduct.objects.select_related(
        'product__category'
    ).prefetch_related('product__color_images__color').order_by('order')


@api_view(['GET', 'POST'])
@permission_classes([IsAuthenticated])
def promotion_list(request):
    if request.method == 'GET':
        promos = ProductPromotion.objects.prefetch_related('products').all()
        return Response(ProductPromotionSerializer(promos, many=True).data)
    serializer = ProductPromotionSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    serializer.save()
    return Response(serializer.data, status=201)


@api_view(['PUT', 'DELETE'])
@permission_classes([IsAuthenticated])
def promotion_detail(request, pk):
    try:
        promo = ProductPromotion.objects.get(pk=pk)
    except ProductPromotion.DoesNotExist:
        return Response({'detail': 'not found'}, status=404)
    if request.method == 'DELETE':
        promo.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)
    serializer = ProductPromotionSerializer(promo, data=request.data)
    serializer.is_valid(raise_exception=True)
    serializer.save()
    return Response(serializer.data)


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def promotion_toggle(request, pk):
    try:
        promo = ProductPromotion.objects.get(pk=pk)
    except ProductPromotion.DoesNotExist:
        return Response({'detail': 'not found'}, status=404)
    promo.is_active = not promo.is_active
    promo.save()
    return Response(ProductPromotionSerializer(promo).data)


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def promotion_preview(request):
    serializer = PromotionPreviewRequestSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    product_ids = serializer.validated_data['product_ids']
    percentage = serializer.validated_data['percentage']
    products = Product.objects.filter(id__in=product_ids)
    result = []
    for p in products:
        discounted = max(0, round(p.sell_price * (1 - percentage / 100)))
        result.append({
            'productId': p.id,
            'productNameFr': p.name_fr,
            'image': p.primary_image,
            'buyPrice': p.buy_price,
            'sellPrice': p.sell_price,
            'discountedPrice': discounted,
            'profitBefore': p.sell_price - p.buy_price,
            'profitAfter': discounted - p.buy_price,
        })
    return Response(result)


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def promotion_catalog_products(request):
    from apps.catalog.serializers import AdminProductListSerializer
    products = Product.objects.exclude(status='archived').select_related('category').prefetch_related(
        'color_images__color', 'variants__color', 'variants__size'
    ).order_by('name_fr')
    serializer = AdminProductListSerializer(products, many=True, context={'request': request})
    return Response(serializer.data)


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def promotions_stats(request):
    promos = ProductPromotion.objects.prefetch_related('products').all()
    coupons_qs = Coupon.objects.all()
    top_bar, _ = TopBarSettings.objects.get_or_create(pk=1)
    featured_count = _sync_featured_homepage_items().filter(is_active=True).count()

    active_promos = [p for p in promos if p.is_active]
    promoted_ids = set()
    for p in active_promos:
        promoted_ids.update(p.products.values_list('id', flat=True))

    usable_coupons = sum(1 for c in coupons_qs if c.is_usable)

    return Response({
        'activePromotions': len(active_promos),
        'promotedProducts': len(promoted_ids),
        'activeCoupons': usable_coupons,
        'topBarActive': top_bar.is_visible,
        'featuredProducts': featured_count,
    })


# --- Coupons ---
@api_view(['GET', 'POST'])
@permission_classes([IsAuthenticated])
def coupon_list(request):
    if request.method == 'GET':
        coupons = Coupon.objects.all().order_by('-id')
        return Response(CouponSerializer(coupons, many=True).data)
    serializer = CouponWriteSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    code = serializer.validated_data.get('code', '').upper().strip()
    if Coupon.objects.filter(code__iexact=code).exists():
        return Response({'detail': 'coupon-code-exists'}, status=400)
    serializer.save(code=code)
    return Response(CouponSerializer(serializer.instance).data, status=201)


@api_view(['PUT', 'DELETE'])
@permission_classes([IsAuthenticated])
def coupon_detail(request, pk):
    try:
        coupon = Coupon.objects.get(pk=pk)
    except Coupon.DoesNotExist:
        return Response({'detail': 'not found'}, status=404)
    if request.method == 'DELETE':
        coupon.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)
    serializer = CouponWriteSerializer(coupon, data=request.data)
    serializer.is_valid(raise_exception=True)
    code = serializer.validated_data.get('code', '').upper().strip()
    if Coupon.objects.filter(code__iexact=code).exclude(pk=pk).exists():
        return Response({'detail': 'coupon-code-exists'}, status=400)
    serializer.save(code=code)
    return Response(CouponSerializer(coupon).data)


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def coupon_toggle(request, pk):
    try:
        coupon = Coupon.objects.get(pk=pk)
    except Coupon.DoesNotExist:
        return Response({'detail': 'not found'}, status=404)
    coupon.is_active = not coupon.is_active
    coupon.save()
    return Response(CouponSerializer(coupon).data)


@api_view(['POST'])
@permission_classes([AllowAny])
def coupon_validate(request):
    serializer = CouponValidateSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    code = serializer.validated_data['code'].strip()
    subtotal = serializer.validated_data.get('subtotal', 0)
    try:
        coupon = Coupon.objects.get(code__iexact=code)
    except Coupon.DoesNotExist:
        return Response({'valid': False, 'discount': 0})
    if not coupon.is_usable:
        return Response({'valid': False, 'discount': 0})
    if coupon.minimum_order_value and subtotal < coupon.minimum_order_value:
        return Response({
            'valid': False,
            'discount': 0,
            'reason': 'minimum-not-met',
            'minimumOrderValue': coupon.minimum_order_value,
        })
    if coupon.type == 'percentage':
        discount = min(subtotal, round(subtotal * float(coupon.value) / 100))
    else:
        discount = min(subtotal, int(coupon.value))
    return Response({
        'valid': True,
        'discount': discount,
        'coupon': CouponSerializer(coupon).data,
    })


# --- Featured Homepage ---
@api_view(['GET', 'PUT'])
@permission_classes([IsAuthenticated])
def featured_homepage_list(request):
    if request.method == 'GET':
        items = _sync_featured_homepage_items()
        return Response(FeaturedHomepageProductSerializer(items, many=True, context={'request': request}).data)

    # PUT: bulk set
    items_data = request.data if isinstance(request.data, list) else request.data.get('items', [])
    if len(items_data) > FEATURED_LIMIT:
        return Response({'detail': 'featured-limit-reached', 'limit': FEATURED_LIMIT}, status=400)

    requested_product_ids = [item['product_id'] for item in items_data]
    Product.objects.filter(is_featured=True).exclude(id__in=requested_product_ids).update(
        is_featured=False
    )
    Product.objects.filter(id__in=requested_product_ids).update(is_featured=True)

    FeaturedHomepageProduct.objects.all().delete()
    for i, item in enumerate(items_data):
        FeaturedHomepageProduct.objects.create(
            product_id=item['product_id'],
            order=item.get('order', i + 1),
            is_active=item.get('is_active', True),
        )
    items = _sync_featured_homepage_items()
    return Response(FeaturedHomepageProductSerializer(items, many=True, context={'request': request}).data)


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def featured_homepage_add(request):
    product_id = request.data.get('product_id')
    try:
        product = Product.objects.get(pk=product_id)
    except Product.DoesNotExist:
        return Response({'detail': 'not found'}, status=404)

    if product.status == 'archived':
        return Response({'detail': 'archived-product'}, status=400)

    if not product.is_featured and Product.objects.filter(is_featured=True).exclude(
        status='archived'
    ).count() >= FEATURED_LIMIT:
        return Response({'detail': 'featured-limit-reached', 'limit': FEATURED_LIMIT}, status=400)

    if FeaturedHomepageProduct.objects.filter(product_id=product_id).exists():
        return Response({'detail': 'featured-duplicate-product'}, status=400)

    if not product.is_featured:
        product.is_featured = True
        product.save(update_fields=['is_featured'])

    items = _sync_featured_homepage_items()
    return Response(FeaturedHomepageProductSerializer(items, many=True, context={'request': request}).data, status=201)


@api_view(['PATCH', 'DELETE'])
@permission_classes([IsAuthenticated])
def featured_homepage_detail(request, pk):
    try:
        item = FeaturedHomepageProduct.objects.get(pk=pk)
    except FeaturedHomepageProduct.DoesNotExist:
        return Response({'detail': 'not found'}, status=404)
    if request.method == 'DELETE':
        product = item.product
        item.delete()
        if product.is_featured:
            product.is_featured = False
            product.save(update_fields=['is_featured'])
        # reorder
        for i, f in enumerate(FeaturedHomepageProduct.objects.order_by('order')):
            f.order = i + 1
            f.save()
        return Response(status=status.HTTP_204_NO_CONTENT)
    if 'is_active' in request.data:
        item.is_active = request.data['is_active']
    if 'order' in request.data:
        item.order = request.data['order']
    item.save()
    items = _sync_featured_homepage_items()
    return Response(FeaturedHomepageProductSerializer(items, many=True, context={'request': request}).data)


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def featured_homepage_reorder(request):
    if isinstance(request.data, list):
        items_data = request.data
    else:
        items_data = request.data.get('items', [])
        if not items_data:
            ordered_ids = request.data.get('ordered_ids', [])
            items_data = [
                {'id': item_id, 'order': index + 1}
                for index, item_id in enumerate(ordered_ids)
            ]
    order_map = {item['id']: item['order'] for item in items_data}
    for featured in FeaturedHomepageProduct.objects.all():
        if featured.id in order_map:
            featured.order = order_map[featured.id]
            featured.save()
    items = _sync_featured_homepage_items()
    return Response(FeaturedHomepageProductSerializer(items, many=True, context={'request': request}).data)


# --- Top Bar ---
@api_view(['GET', 'PUT'])
@permission_classes([IsAuthenticated])
def top_bar_settings(request):
    obj, _ = TopBarSettings.objects.get_or_create(pk=1)
    if request.method == 'GET':
        return Response(TopBarSettingsSerializer(obj).data)
    serializer = TopBarSettingsSerializer(obj, data=request.data)
    serializer.is_valid(raise_exception=True)
    serializer.save()
    return Response(serializer.data)


@api_view(['GET'])
@permission_classes([AllowAny])
def storefront_promotion_bar(request):
    obj, _ = TopBarSettings.objects.get_or_create(pk=1)
    if not obj.is_visible:
        return Response(None)
    return Response({
        'active': obj.is_visible,
        'textFr': obj.text_fr,
        'textAr': obj.text_ar,
        'linkHref': obj.link_url,
        'linkTextFr': obj.link_text_fr,
        'linkTextAr': obj.link_text_ar,
    })
