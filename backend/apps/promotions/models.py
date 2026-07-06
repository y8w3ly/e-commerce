from django.db import models


class ProductPromotion(models.Model):
    name = models.CharField(max_length=200)
    percentage = models.DecimalField(max_digits=5, decimal_places=2)
    products = models.ManyToManyField('catalog.Product', blank=True, related_name='product_promotions')
    is_active = models.BooleanField(default=False)
    starts_at = models.DateField(null=True, blank=True)
    ends_at = models.DateField(null=True, blank=True)

    class Meta:
        ordering = ['-id']

    def __str__(self):
        return self.name


class Coupon(models.Model):
    TYPE_CHOICES = [('percentage', 'percentage'), ('fixed', 'fixed')]

    code = models.CharField(max_length=32, unique=True)
    type = models.CharField(max_length=20, choices=TYPE_CHOICES)
    value = models.DecimalField(max_digits=10, decimal_places=2)
    usage_limit = models.IntegerField(default=1)
    used_count = models.IntegerField(default=0)
    is_active = models.BooleanField(default=True)
    valid_from = models.DateField()
    valid_to = models.DateField()
    single_use = models.BooleanField(default=False)
    minimum_order_value = models.IntegerField(null=True, blank=True)

    def __str__(self):
        return self.code

    @property
    def effective_usage_limit(self):
        if self.single_use:
            return 1
        return self.usage_limit

    @property
    def is_usable(self):
        from django.utils import timezone
        now = timezone.now().date()
        if not self.is_active:
            return False
        limit = self.effective_usage_limit
        if limit > 0 and self.used_count >= limit:
            return False
        if self.valid_from and now < self.valid_from:
            return False
        if self.valid_to and now > self.valid_to:
            return False
        return True


class FeaturedHomepageProduct(models.Model):
    product = models.ForeignKey('catalog.Product', on_delete=models.CASCADE, related_name='featured_entries')
    order = models.IntegerField(default=0)
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ['order']

    def __str__(self):
        return f"Featured #{self.order}: {self.product.name_fr}"


class TopBarSettings(models.Model):
    is_visible = models.BooleanField(default=False)
    text_fr = models.CharField(max_length=500, blank=True, default='')
    text_ar = models.CharField(max_length=500, blank=True, default='')
    link_url = models.CharField(max_length=500, blank=True, default='')
    link_text_fr = models.CharField(max_length=100, blank=True, default='')
    link_text_ar = models.CharField(max_length=100, blank=True, default='')

    def save(self, *args, **kwargs):
        self.pk = 1
        super().save(*args, **kwargs)

    class Meta:
        verbose_name_plural = 'Top bar settings'

    def __str__(self):
        return 'Top Bar Settings'
