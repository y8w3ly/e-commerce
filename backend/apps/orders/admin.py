from django.contrib import admin
from .models import Order, OrderItem


class OrderItemInline(admin.TabularInline):
    model = OrderItem
    extra = 0


@admin.register(Order)
class OrderAdmin(admin.ModelAdmin):
    list_display = ['order_number', 'customer_name', 'total', 'fulfillment_status', 'created_at']
    list_filter = ['fulfillment_status', 'payment_status', 'source']
    inlines = [OrderItemInline]
