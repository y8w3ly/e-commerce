from rest_framework import serializers
from .models import Order, OrderItem


class OrderItemSerializer(serializers.ModelSerializer):
    class Meta:
        model = OrderItem
        fields = ['id', 'product_id', 'variant_id', 'product_slug', 'product_name_fr',
                  'image', 'color', 'size', 'quantity', 'unit_buy_price',
                  'unit_sell_price', 'final_unit_sold_price', 'line_total']


class AdminOrderSerializer(serializers.ModelSerializer):
    items = OrderItemSerializer(many=True, read_only=True)
    items_count = serializers.SerializerMethodField()
    customer = serializers.SerializerMethodField()

    class Meta:
        model = Order
        fields = ['id', 'order_number', 'source', 'created_at', 'customer', 'items',
                  'items_count', 'subtotal', 'shipping_fee', 'discount', 'total',
                  'payment_method', 'payment_status', 'fulfillment_status',
                  'notes', 'stock_applied', 'revenue_recognized']

    def get_items_count(self, obj):
        return sum(item.quantity for item in obj.items.all())

    def get_customer(self, obj):
        result = {
            'fullName': obj.customer_name,
            'phone': obj.phone,
        }
        if obj.wilaya_name_fr:
            result['wilaya'] = {'fr': obj.wilaya_name_fr, 'ar': obj.wilaya_name_ar}
        if obj.commune_name_fr:
            result['commune'] = {'fr': obj.commune_name_fr, 'ar': obj.commune_name_ar}
        if obj.address_line:
            result['address'] = obj.address_line
        if obj.stopdesk_name_fr:
            result['stopdesk'] = {'fr': obj.stopdesk_name_fr, 'ar': obj.stopdesk_name_ar}
        return result


class OrderStatsSerializer(serializers.Serializer):
    total_orders = serializers.IntegerField()
    pending_orders = serializers.IntegerField()
    delivered_orders = serializers.IntegerField()
    cancelled_orders = serializers.IntegerField()
    today_sales_count = serializers.IntegerField()
    today_revenue = serializers.IntegerField()


class CheckoutSubmitSerializer(serializers.Serializer):
    customer_name = serializers.CharField(max_length=200)
    phone = serializers.CharField(max_length=30)
    service_type = serializers.ChoiceField(choices=['ain_temouchent', 'stop_desk', 'home_delivery'])
    delivery_service_id = serializers.CharField(required=False, allow_blank=True)
    wilaya_code = serializers.CharField(required=False, allow_blank=True)
    commune_code = serializers.CharField(required=False, allow_blank=True)
    stopdesk_id = serializers.CharField(required=False, allow_blank=True)
    address = serializers.CharField(required=False, allow_blank=True)
    coupon_code = serializers.CharField(required=False, allow_blank=True)
    notes = serializers.CharField(required=False, allow_blank=True)
    items = serializers.ListField(child=serializers.DictField())

    def validate_items(self, value):
        if not value:
            raise serializers.ValidationError('At least one item is required.')
        for item in value:
            if 'variantId' not in item or 'quantity' not in item:
                raise serializers.ValidationError('Each item must have variantId and quantity.')
            if int(item['quantity']) < 1:
                raise serializers.ValidationError('Quantity must be at least 1.')
        return value


class InStoreSaleSerializer(serializers.Serializer):
    product_id = serializers.CharField()
    variant_id = serializers.CharField()
    quantity = serializers.IntegerField(min_value=1)
    custom_sold_price = serializers.IntegerField(required=False)
    payment_method = serializers.ChoiceField(choices=['cash_in_store'])
    note = serializers.CharField(required=False, allow_blank=True)
