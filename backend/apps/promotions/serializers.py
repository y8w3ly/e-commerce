from rest_framework import serializers
from .models import ProductPromotion, Coupon, FeaturedHomepageProduct, TopBarSettings
from apps.catalog.serializers import build_safe_absolute_uri


class ProductPromotionSerializer(serializers.ModelSerializer):
    product_ids = serializers.PrimaryKeyRelatedField(
        many=True, source='products', queryset=__import__('apps.catalog.models', fromlist=['Product']).Product.objects.all(),
        required=False
    )

    class Meta:
        model = ProductPromotion
        fields = ['id', 'name', 'percentage', 'product_ids', 'is_active', 'starts_at', 'ends_at']

    def create(self, validated_data):
        products = validated_data.pop('products', [])
        promo = ProductPromotion.objects.create(**validated_data)
        promo.products.set(products)
        return promo

    def update(self, instance, validated_data):
        products = validated_data.pop('products', None)
        for attr, value in validated_data.items():
            setattr(instance, attr, value)
        instance.save()
        if products is not None:
            instance.products.set(products)
        return instance


class CouponSerializer(serializers.ModelSerializer):
    is_usable = serializers.BooleanField(read_only=True)

    class Meta:
        model = Coupon
        fields = ['id', 'code', 'type', 'value', 'usage_limit', 'used_count',
                  'is_active', 'valid_from', 'valid_to', 'single_use',
                  'minimum_order_value', 'is_usable']


class CouponWriteSerializer(serializers.ModelSerializer):
    class Meta:
        model = Coupon
        fields = ['code', 'type', 'value', 'usage_limit',
                  'is_active', 'valid_from', 'valid_to', 'single_use',
                  'minimum_order_value']

    def validate(self, attrs):
        coupon_type = attrs.get('type', getattr(self.instance, 'type', None))
        value = attrs.get('value', getattr(self.instance, 'value', None))
        usage_limit = attrs.get('usage_limit', getattr(self.instance, 'usage_limit', None))
        valid_from = attrs.get('valid_from', getattr(self.instance, 'valid_from', None))
        valid_to = attrs.get('valid_to', getattr(self.instance, 'valid_to', None))
        minimum_order_value = attrs.get(
            'minimum_order_value',
            getattr(self.instance, 'minimum_order_value', None),
        )
        single_use = attrs.get('single_use', getattr(self.instance, 'single_use', False))

        if value is not None and value <= 0:
            raise serializers.ValidationError({'value': 'Value must be positive.'})
        if coupon_type == 'percentage' and value is not None and value > 100:
            raise serializers.ValidationError({'value': 'Percentage coupons must be 100 or less.'})
        if usage_limit is not None and usage_limit < 0:
            raise serializers.ValidationError({'usage_limit': 'Usage limit cannot be negative.'})
        if minimum_order_value is not None and minimum_order_value < 0:
            raise serializers.ValidationError({
                'minimum_order_value': 'Minimum order value cannot be negative.'
            })
        if valid_from and valid_to and valid_to < valid_from:
            raise serializers.ValidationError({
                'valid_to': 'Valid to must be on or after valid from.'
            })

        if single_use:
            attrs['usage_limit'] = 1

        return attrs


class FeaturedHomepageProductSerializer(serializers.ModelSerializer):
    product_id = serializers.PrimaryKeyRelatedField(source='product', queryset=__import__('apps.catalog.models', fromlist=['Product']).Product.objects.all())
    product_name_fr = serializers.CharField(source='product.name_fr', read_only=True)
    image = serializers.SerializerMethodField()
    category = serializers.CharField(source='product.category.name_fr', read_only=True)
    sell_price = serializers.IntegerField(source='product.sell_price', read_only=True)

    class Meta:
        model = FeaturedHomepageProduct
        fields = ['id', 'product_id', 'order', 'is_active',
                  'product_name_fr', 'image', 'category', 'sell_price']

    def get_image(self, obj):
        img = obj.product.color_images.order_by('-is_primary', 'order').first()
        if img and img.image:
            request = self.context.get('request')
            return build_safe_absolute_uri(request, img.image.url)
        return ''


class TopBarSettingsSerializer(serializers.ModelSerializer):
    class Meta:
        model = TopBarSettings
        fields = ['is_visible', 'text_fr', 'text_ar', 'link_url',
                  'link_text_fr', 'link_text_ar']


class PromotionPreviewRequestSerializer(serializers.Serializer):
    product_ids = serializers.ListField(child=serializers.IntegerField())
    percentage = serializers.FloatField()


class CouponValidateSerializer(serializers.Serializer):
    code = serializers.CharField()
    subtotal = serializers.IntegerField(required=False, default=0, min_value=0)
