from django.db import models


class Order(models.Model):
    SOURCE_CHOICES = [('online', 'online'), ('in_store', 'in_store')]
    PAYMENT_METHOD_CHOICES = [('cod', 'cod'), ('cash_in_store', 'cash_in_store')]
    PAYMENT_STATUS_CHOICES = [('unpaid', 'unpaid'), ('paid', 'paid')]
    FULFILLMENT_STATUS_CHOICES = [
        ('pending', 'pending'), ('confirmed', 'confirmed'), ('preparing', 'preparing'),
        ('shipped', 'shipped'), ('delivered', 'delivered'), ('completed', 'completed'),
        ('returned', 'returned'), ('cancelled', 'cancelled'),
    ]

    order_number = models.CharField(max_length=20, unique=True)
    source = models.CharField(max_length=20, choices=SOURCE_CHOICES, default='online')
    created_at = models.DateTimeField()

    customer_name = models.CharField(max_length=200)
    phone = models.CharField(max_length=30)
    wilaya_code = models.CharField(max_length=5, blank=True, default='')
    wilaya_name_fr = models.CharField(max_length=100, blank=True, default='')
    wilaya_name_ar = models.CharField(max_length=100, blank=True, default='')
    commune_name_fr = models.CharField(max_length=100, blank=True, default='')
    commune_name_ar = models.CharField(max_length=100, blank=True, default='')
    address_line = models.TextField(blank=True, default='')
    stopdesk_name_fr = models.CharField(max_length=200, blank=True, default='')
    stopdesk_name_ar = models.CharField(max_length=200, blank=True, default='')
    service_type = models.CharField(max_length=20, blank=True, default='')

    subtotal = models.IntegerField(default=0)
    shipping_fee = models.IntegerField(default=0)
    discount = models.IntegerField(default=0)
    total = models.IntegerField(default=0)

    payment_method = models.CharField(max_length=20, choices=PAYMENT_METHOD_CHOICES, default='cod')
    payment_status = models.CharField(max_length=10, choices=PAYMENT_STATUS_CHOICES, default='unpaid')
    fulfillment_status = models.CharField(max_length=20, choices=FULFILLMENT_STATUS_CHOICES, default='pending')

    notes = models.TextField(blank=True, default='')
    stock_applied = models.BooleanField(default=False)
    revenue_recognized = models.BooleanField(default=False)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return self.order_number


class OrderItem(models.Model):
    order = models.ForeignKey(Order, on_delete=models.CASCADE, related_name='items')
    product = models.ForeignKey('catalog.Product', on_delete=models.SET_NULL, null=True, blank=True)
    variant = models.ForeignKey('catalog.ProductVariant', on_delete=models.SET_NULL, null=True, blank=True)

    product_slug = models.CharField(max_length=200)
    product_name_fr = models.CharField(max_length=300)
    image = models.CharField(max_length=500, blank=True, default='')
    color = models.CharField(max_length=100)
    size = models.CharField(max_length=20)
    quantity = models.IntegerField(default=1)
    unit_buy_price = models.IntegerField(default=0)
    unit_sell_price = models.IntegerField(default=0)
    final_unit_sold_price = models.IntegerField(default=0)
    line_total = models.IntegerField(default=0)

    def __str__(self):
        return f"{self.product_name_fr} x{self.quantity}"
