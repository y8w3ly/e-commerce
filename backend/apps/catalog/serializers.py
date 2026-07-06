import json

from django.core.exceptions import DisallowedHost
from rest_framework import serializers
from django.db.models import Max
from django.utils.text import slugify
from .models import Category, CatalogColor, CatalogSize, Product, ProductColorImage, ProductVariant, Review
from apps.promotions.utils import get_primary_active_promotion, resolve_storefront_variant_pricing


def build_safe_absolute_uri(request, url):
    if not url:
        return ""
    if not request:
        return url
    try:
        return request.build_absolute_uri(url)
    except DisallowedHost:
        return url


class CategorySerializer(serializers.ModelSerializer):
    class Meta:
        model = Category
        fields = ['id', 'slug', 'name_fr', 'name_ar', 'description_fr', 'description_ar',
                  'banner_tone', 'silhouette', 'featured', 'visible', 'sort_order']


class CatalogColorSerializer(serializers.ModelSerializer):
    name_ar = serializers.CharField(required=False, allow_blank=True)

    class Meta:
        model = CatalogColor
        fields = ['id', 'slug', 'name_fr', 'name_ar', 'hex', 'active', 'sort_order']
        read_only_fields = ['slug', 'sort_order']

    def _build_unique_slug(self, name_fr, exclude_pk=None):
        base_slug = slugify(name_fr) or 'color'
        slug = base_slug
        suffix = 2
        queryset = CatalogColor.objects.all()
        if exclude_pk is not None:
            queryset = queryset.exclude(pk=exclude_pk)
        while queryset.filter(slug=slug).exists():
            slug = f'{base_slug}-{suffix}'
            suffix += 1
        return slug

    def create(self, validated_data):
        name_fr = validated_data.get('name_fr', '').strip()
        name_ar = validated_data.get('name_ar', '').strip() or name_fr
        next_sort_order = (
            CatalogColor.objects.aggregate(max_sort_order=Max('sort_order'))['max_sort_order']
            or 0
        ) + 1
        validated_data['name_fr'] = name_fr
        validated_data['name_ar'] = name_ar
        validated_data['slug'] = self._build_unique_slug(name_fr)
        validated_data['sort_order'] = next_sort_order
        return super().create(validated_data)

    def update(self, instance, validated_data):
        if 'name_fr' in validated_data:
            validated_data['name_fr'] = validated_data['name_fr'].strip()
        if 'name_ar' in validated_data:
            validated_data['name_ar'] = validated_data['name_ar'].strip() or (
                validated_data.get('name_fr') or instance.name_fr
            )
        return super().update(instance, validated_data)


class CatalogSizeSerializer(serializers.ModelSerializer):
    label_fr = serializers.CharField(required=False, allow_blank=True)
    label_ar = serializers.CharField(required=False, allow_blank=True)
    group = serializers.ChoiceField(
        choices=[('alpha', 'alpha'), ('numeric', 'numeric'), ('intimates', 'intimates')],
        required=False,
    )

    class Meta:
        model = CatalogSize
        fields = ['id', 'label', 'label_fr', 'label_ar', 'group', 'active', 'sort_order']
        read_only_fields = ['sort_order']

    def create(self, validated_data):
        label = validated_data.get('label', '').strip().upper()
        label_fr = validated_data.get('label_fr', '').strip() or label
        group = validated_data.get('group') or ('numeric' if label.isdigit() else 'alpha')
        next_sort_order = (
            CatalogSize.objects.aggregate(max_sort_order=Max('sort_order'))['max_sort_order']
            or 0
        ) + 1
        validated_data['label'] = label
        validated_data['label_fr'] = label_fr
        validated_data['label_ar'] = ''
        validated_data['group'] = group
        validated_data['sort_order'] = next_sort_order
        return super().create(validated_data)

    def update(self, instance, validated_data):
        if 'label' in validated_data:
            validated_data['label'] = validated_data['label'].strip().upper()
        if 'label_fr' in validated_data:
            validated_data['label_fr'] = validated_data['label_fr'].strip() or (
                validated_data.get('label') or instance.label
            )
        if 'group' in validated_data:
            validated_data['group'] = validated_data['group']
        else:
            label = validated_data.get('label') or instance.label
            validated_data['group'] = 'numeric' if label.isdigit() else 'alpha'
        validated_data['label_ar'] = ''
        return super().update(instance, validated_data)


class ProductColorImageSerializer(serializers.ModelSerializer):
    color_id = serializers.PrimaryKeyRelatedField(source='color', queryset=CatalogColor.objects.all())
    color_name_fr = serializers.CharField(source='color.name_fr', read_only=True)
    image = serializers.SerializerMethodField()

    class Meta:
        model = ProductColorImage
        fields = ['id', 'color_id', 'color_name_fr', 'image', 'order', 'is_primary']

    def get_image(self, obj):
        if not obj.image:
            return ''
        request = self.context.get('request')
        return build_safe_absolute_uri(request, obj.image.url)


class ProductVariantSerializer(serializers.ModelSerializer):
    color_id = serializers.PrimaryKeyRelatedField(source='color', queryset=CatalogColor.objects.all())
    size_id = serializers.PrimaryKeyRelatedField(source='size', queryset=CatalogSize.objects.all())
    color_name_fr = serializers.CharField(source='color.name_fr', read_only=True)
    color_name_ar = serializers.CharField(source='color.name_ar', read_only=True)
    size_label = serializers.CharField(source='size.label', read_only=True)

    class Meta:
        model = ProductVariant
        fields = ['id', 'color_id', 'color_name_fr', 'color_name_ar', 'size_id', 'size_label',
                  'sku', 'stock_qty', 'is_active', 'price', 'compare_at_price']


class ReviewSerializer(serializers.ModelSerializer):
    class Meta:
        model = Review
        fields = ['id', 'author', 'rating', 'title_fr', 'title_ar', 'comment_fr', 'comment_ar', 'date']


class AdminProductListSerializer(serializers.ModelSerializer):
    category_name = serializers.CharField(source='category.name_fr', read_only=True)
    color_ids = serializers.PrimaryKeyRelatedField(many=True, source='colors', read_only=True)
    sizes = serializers.SerializerMethodField()
    primary_image = serializers.SerializerMethodField()
    color_images = ProductColorImageSerializer(many=True, read_only=True)
    variants = ProductVariantSerializer(many=True, read_only=True)

    class Meta:
        model = Product
        fields = ['id', 'slug', 'name_fr', 'name_ar', 'category', 'category_name',
                  'buy_price', 'sell_price', 'sale_price', 'sale_percent',
                  'is_featured', 'is_new', 'status', 'color_ids', 'sizes',
                  'primary_image', 'color_images', 'variants',
                  'rating', 'review_count', 'created_at', 'updated_at']

    def get_sizes(self, obj):
        return list(obj.variants.values_list('size__label', flat=True).distinct())

    def get_primary_image(self, obj):
        img = obj.color_images.order_by('-is_primary', 'order').first()
        if img and img.image:
            request = self.context.get('request')
            return build_safe_absolute_uri(request, img.image.url)
        return ''


class AdminProductDetailSerializer(AdminProductListSerializer):
    reviews = ReviewSerializer(many=True, read_only=True)

    class Meta(AdminProductListSerializer.Meta):
        fields = AdminProductListSerializer.Meta.fields + [
            'short_description_fr', 'short_description_ar',
            'description_fr', 'description_ar',
            'material_fr', 'material_ar',
            'care_fr', 'care_ar',
            'fit_notes_fr', 'fit_notes_ar',
            'story_fr', 'story_ar',
            'tags_fr', 'tags_ar',
            'artworks', 'promotion_label_fr', 'promotion_label_ar',
            'reviews',
        ]


class AdminProductWriteSerializer(serializers.ModelSerializer):
    color_ids = serializers.PrimaryKeyRelatedField(
        many=True, source='colors', queryset=CatalogColor.objects.all(), required=False
    )
    variants_data = serializers.ListField(child=serializers.DictField(), required=False, write_only=True)
    color_images_data = serializers.ListField(child=serializers.DictField(), required=False, write_only=True)

    class Meta:
        model = Product
        fields = [
            'slug', 'category', 'name_fr', 'name_ar',
            'short_description_fr', 'short_description_ar',
            'description_fr', 'description_ar',
            'material_fr', 'material_ar',
            'care_fr', 'care_ar',
            'fit_notes_fr', 'fit_notes_ar',
            'story_fr', 'story_ar',
            'tags_fr', 'tags_ar',
            'buy_price', 'sell_price', 'sale_price', 'sale_percent',
            'is_featured', 'is_new', 'status',
            'artworks', 'promotion_label_fr', 'promotion_label_ar',
            'color_ids', 'variants_data', 'color_images_data',
        ]

    def to_internal_value(self, data):
        if hasattr(data, 'keys'):
            parsed_data = {}
            for key in data.keys():
                parsed_data[key] = data.get(key)

            for key in ('sale_price', 'sale_percent'):
                if data.get(key) == '':
                    parsed_data[key] = None

            for key in ('color_ids', 'variants_data', 'color_images_data'):
                value = data.get(key)
                if isinstance(value, str) and value:
                    try:
                        parsed_data[key] = json.loads(value)
                    except json.JSONDecodeError as exc:
                        raise serializers.ValidationError(
                            {key: ['Invalid JSON payload.']}
                        ) from exc
                elif value in (None, ''):
                    parsed_data[key] = [] if key != 'color_images_data' else []

            data = parsed_data

        return super().to_internal_value(data)

    def _resolve_sale_price(self, validated_data):
        sell_price = validated_data.get('sell_price', 0)
        sale_percent = validated_data.get('sale_percent')
        sale_price = validated_data.get('sale_price')
        if sale_percent and not sale_price and sell_price > 0:
            sale_price = round(sell_price * (1 - sale_percent / 100))
        if sale_price and sale_price >= sell_price:
            sale_price = None
            sale_percent = None
        elif sale_price and sell_price > 0:
            sale_percent = round((1 - sale_price / sell_price) * 100)
        validated_data['sale_price'] = sale_price
        validated_data['sale_percent'] = sale_percent

    def validate(self, attrs):
        attrs = super().validate(attrs)
        name_fr = str(attrs.get('name_fr', '')).strip()
        if not name_fr:
            raise serializers.ValidationError({'name_fr': ['Nom requis.']})

        if attrs.get('is_featured'):
            featured_qs = Product.objects.filter(is_featured=True).exclude(status='archived')
            if self.instance:
                featured_qs = featured_qs.exclude(pk=self.instance.pk)
            if featured_qs.count() >= 4:
                raise serializers.ValidationError(
                    {'is_featured': ['featured-limit-reached']}
                )

        colors = list(attrs.get('colors', []))
        if not colors:
            raise serializers.ValidationError({
                'color_ids': ['Sélectionnez au moins une couleur.']
            })

        images_data = list(attrs.get('color_images_data', []))
        request = self.context.get('request')
        files = getattr(request, 'FILES', None)
        existing_images = {}
        if self.instance is not None:
            existing_images = {
                str(image.id): image
                for image in self.instance.color_images.all()
            }

        missing_colors = []
        for color in colors:
            color_id = str(color.id)
            has_image = False
            for image_item in images_data:
                if str(image_item.get('color_id')) != color_id:
                    continue
                image_id = str(image_item.get('id', '')).strip()
                file_key = image_item.get('image_file_key', '')
                uploaded_file = files.get(file_key) if files and file_key else None
                if uploaded_file is not None:
                    has_image = True
                    break
                if image_id and image_id in existing_images and existing_images[image_id].image:
                    has_image = True
                    break
            if not has_image:
                missing_colors.append(color.name_fr)

        if missing_colors:
            raise serializers.ValidationError({
                'color_images_data': [
                    f"Ajoutez au moins une image pour: {', '.join(missing_colors)}."
                ]
            })

        return attrs

    def create(self, validated_data):
        colors = validated_data.pop('colors', [])
        variants_data = validated_data.pop('variants_data', [])
        color_images_data = validated_data.pop('color_images_data', [])
        self._resolve_sale_price(validated_data)
        product = Product.objects.create(**validated_data)
        product.colors.set(colors)
        self._save_variants(product, variants_data)
        self._save_color_images(product, color_images_data)
        return product

    def update(self, instance, validated_data):
        colors = validated_data.pop('colors', None)
        variants_data = validated_data.pop('variants_data', None)
        color_images_data = validated_data.pop('color_images_data', None)
        self._resolve_sale_price(validated_data)
        for attr, value in validated_data.items():
            setattr(instance, attr, value)
        instance.save()
        if colors is not None:
            instance.colors.set(colors)
        if variants_data is not None:
            instance.variants.all().delete()
            self._save_variants(instance, variants_data)
        if color_images_data is not None:
            self._save_color_images(instance, color_images_data, replace=True)
        return instance

    def _save_variants(self, product, variants_data):
        for v in variants_data:
            ProductVariant.objects.create(
                product=product,
                color_id=v['color_id'],
                size_id=v['size_id'],
                sku=v.get('sku', ''),
                stock_qty=v.get('stock_qty', 0),
                is_active=v.get('is_active', True),
                price=v.get('price', product.sell_price),
                compare_at_price=v.get('compare_at_price'),
            )

    def _save_color_images(self, product, images_data, replace=False):
        request = self.context.get('request')
        files = getattr(request, 'FILES', None)
        existing_images = {
            str(image.id): image
            for image in product.color_images.all()
        }
        kept_ids = []

        for index, img in enumerate(images_data):
            image_id = str(img.get('id', '')).strip()
            file_key = img.get('image_file_key', '')
            uploaded_file = files.get(file_key) if files and file_key else None

            if image_id and image_id in existing_images:
                color_image = existing_images[image_id]
                color_image.color_id = img['color_id']
                color_image.order = img.get('order', index)
                color_image.is_primary = img.get('is_primary', False)
                if uploaded_file is not None:
                    color_image.image = uploaded_file
                color_image.save()
                kept_ids.append(color_image.id)
                continue

            if uploaded_file is None:
                continue

            color_image = ProductColorImage.objects.create(
                product=product,
                color_id=img['color_id'],
                image=uploaded_file,
                order=img.get('order', index),
                is_primary=img.get('is_primary', False),
            )
            kept_ids.append(color_image.id)

        if replace:
            product.color_images.exclude(id__in=kept_ids).delete()

        if product.color_images.exists() and not product.color_images.filter(is_primary=True).exists():
            first_image = product.color_images.order_by('order', 'id').first()
            if first_image:
                first_image.is_primary = True
                first_image.save(update_fields=['is_primary'])


class StorefrontProductListSerializer(serializers.ModelSerializer):
    category = serializers.CharField(source='category.name_fr')
    category_slug = serializers.CharField(source='category.slug')
    primary_image = serializers.SerializerMethodField()
    color_images = serializers.SerializerMethodField()
    variants = serializers.SerializerMethodField()
    promotion_label_fr = serializers.SerializerMethodField()
    promotion_label_ar = serializers.SerializerMethodField()

    class Meta:
        model = Product
        fields = ['id', 'slug', 'name_fr', 'name_ar', 'category', 'category_slug',
                  'short_description_fr', 'short_description_ar',
                  'sell_price', 'sale_price', 'sale_percent',
                  'is_new', 'is_featured', 'rating', 'review_count',
                  'promotion_label_fr', 'promotion_label_ar',
                  'primary_image', 'color_images', 'variants', 'artworks']

    def get_primary_image(self, obj):
        img = obj.color_images.order_by('-is_primary', 'order').first()
        if img and img.image:
            request = self.context.get('request')
            return build_safe_absolute_uri(request, img.image.url)
        return ''

    def _get_active_promotion(self, obj):
        return get_primary_active_promotion(obj)

    def get_promotion_label_fr(self, obj):
        promotion = self._get_active_promotion(obj)
        if promotion:
            return f"-{int(round(float(promotion.percentage)))}%"
        return obj.promotion_label_fr

    def get_promotion_label_ar(self, obj):
        promotion = self._get_active_promotion(obj)
        if promotion:
            return f"خصم {int(round(float(promotion.percentage)))}%"
        return obj.promotion_label_ar

    def get_color_images(self, obj):
        request = self.context.get('request')
        color_images = obj.color_images.select_related('color').order_by('-is_primary', 'order')
        result = {}
        for ci in color_images:
            color_name = ci.color.name_fr
            if color_name not in result:
                result[color_name] = []
            if not ci.image:
                continue
            url = ci.image.url
            url = build_safe_absolute_uri(request, url)
            result[color_name].append(url)
        return result

    def get_variants(self, obj):
        variants = obj.variants.filter(is_active=True).select_related('color', 'size')
        return [
            {
                'id': v.id,
                'color_fr': v.color.name_fr,
                'color_ar': v.color.name_ar,
                'size': v.size.label,
                'price': pricing[0],
                'compareAtPrice': pricing[1],
                'stockQuantity': v.stock_qty,
                'available': v.stock_qty > 0,
            }
            for v in variants
            for pricing in [resolve_storefront_variant_pricing(obj, v)]
        ]


class StorefrontProductDetailSerializer(StorefrontProductListSerializer):
    images = serializers.SerializerMethodField()
    reviews = ReviewSerializer(many=True, read_only=True)

    class Meta(StorefrontProductListSerializer.Meta):
        fields = StorefrontProductListSerializer.Meta.fields + [
            'description_fr', 'description_ar',
            'material_fr', 'material_ar',
            'care_fr', 'care_ar',
            'fit_notes_fr', 'fit_notes_ar',
            'story_fr', 'story_ar',
            'tags_fr', 'tags_ar',
            'images', 'reviews',
        ]

    def get_images(self, obj):
        request = self.context.get('request')
        color_images = obj.color_images.select_related('color').order_by('-is_primary', 'order')
        result = {}
        for ci in color_images:
            color_name = ci.color.name_fr
            if color_name not in result:
                result[color_name] = []
            url = ci.image.url if ci.image else ''
            if url:
                url = build_safe_absolute_uri(request, url)
            result[color_name].append(url)
        return result


class ProductStatsSerializer(serializers.Serializer):
    total = serializers.IntegerField()
    published = serializers.IntegerField()
    draft = serializers.IntegerField()
    archived = serializers.IntegerField()
    featured = serializers.IntegerField()
    out_of_stock = serializers.IntegerField()
