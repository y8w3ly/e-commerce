from django.db import models


class Category(models.Model):
    slug = models.SlugField(max_length=100, unique=True)
    name_fr = models.CharField(max_length=200)
    name_ar = models.CharField(max_length=200)
    description_fr = models.TextField(blank=True, default='')
    description_ar = models.TextField(blank=True, default='')
    banner_tone = models.CharField(max_length=20, default='#E5D2C2')
    silhouette = models.CharField(max_length=20, default='tee')
    featured = models.BooleanField(default=False)
    visible = models.BooleanField(default=True)
    sort_order = models.IntegerField(default=0)

    class Meta:
        ordering = ['sort_order', 'name_fr']
        verbose_name_plural = 'categories'

    def __str__(self):
        return self.name_fr


class CatalogColor(models.Model):
    slug = models.SlugField(max_length=50, unique=True)
    name_fr = models.CharField(max_length=100)
    name_ar = models.CharField(max_length=100)
    hex = models.CharField(max_length=7)
    active = models.BooleanField(default=True)
    sort_order = models.IntegerField(default=0)

    class Meta:
        ordering = ['sort_order']

    def __str__(self):
        return self.name_fr


class CatalogSize(models.Model):
    label = models.CharField(max_length=10, unique=True)
    label_fr = models.CharField(max_length=10)
    label_ar = models.CharField(max_length=10)
    group = models.CharField(max_length=20, choices=[('alpha', 'alpha'), ('numeric', 'numeric'), ('intimates', 'intimates')])
    active = models.BooleanField(default=True)
    sort_order = models.IntegerField(default=0)

    class Meta:
        ordering = ['sort_order']

    def __str__(self):
        return self.label


class Product(models.Model):
    STATUS_CHOICES = [('draft', 'draft'), ('published', 'published'), ('archived', 'archived')]

    slug = models.SlugField(max_length=200, unique=True)
    category = models.ForeignKey(Category, on_delete=models.PROTECT, related_name='products')
    name_fr = models.CharField(max_length=300)
    name_ar = models.CharField(max_length=300, blank=True, default='')
    short_description_fr = models.TextField(blank=True, default='')
    short_description_ar = models.TextField(blank=True, default='')
    description_fr = models.TextField(blank=True, default='')
    description_ar = models.TextField(blank=True, default='')
    material_fr = models.CharField(max_length=200, blank=True, default='')
    material_ar = models.CharField(max_length=200, blank=True, default='')
    care_fr = models.TextField(blank=True, default='')
    care_ar = models.TextField(blank=True, default='')
    fit_notes_fr = models.TextField(blank=True, default='')
    fit_notes_ar = models.TextField(blank=True, default='')
    story_fr = models.TextField(blank=True, default='')
    story_ar = models.TextField(blank=True, default='')
    tags_fr = models.JSONField(default=list, blank=True)
    tags_ar = models.JSONField(default=list, blank=True)

    buy_price = models.IntegerField(default=0)
    sell_price = models.IntegerField(default=0)
    sale_price = models.IntegerField(null=True, blank=True)
    sale_percent = models.IntegerField(null=True, blank=True)

    is_featured = models.BooleanField(default=False)
    is_new = models.BooleanField(default=False)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='draft')

    artworks = models.JSONField(default=list, blank=True)

    promotion_label_fr = models.CharField(max_length=100, blank=True, default='')
    promotion_label_ar = models.CharField(max_length=100, blank=True, default='')

    colors = models.ManyToManyField(CatalogColor, blank=True, related_name='products')

    rating = models.FloatField(default=0)
    review_count = models.IntegerField(default=0)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return self.name_fr

    @property
    def primary_image(self):
        img = self.color_images.order_by('-is_primary', 'order').first()
        return img.image.url if img and img.image else ''


class ProductColorImage(models.Model):
    product = models.ForeignKey(Product, on_delete=models.CASCADE, related_name='color_images')
    color = models.ForeignKey(CatalogColor, on_delete=models.CASCADE)
    image = models.ImageField(upload_to='products/colors/', blank=True)
    order = models.IntegerField(default=0)
    is_primary = models.BooleanField(default=False)

    class Meta:
        ordering = ['-is_primary', 'order']

    def __str__(self):
        return f"{self.product.name_fr} - {self.color.name_fr}"


class ProductVariant(models.Model):
    product = models.ForeignKey(Product, on_delete=models.CASCADE, related_name='variants')
    color = models.ForeignKey(CatalogColor, on_delete=models.PROTECT)
    size = models.ForeignKey(CatalogSize, on_delete=models.PROTECT)
    sku = models.CharField(max_length=50, blank=True, default='')
    stock_qty = models.IntegerField(default=0)
    is_active = models.BooleanField(default=True)
    price = models.IntegerField(default=0)
    compare_at_price = models.IntegerField(null=True, blank=True)

    class Meta:
        unique_together = [('product', 'color', 'size')]
        ordering = ['color__sort_order', 'size__sort_order']

    def __str__(self):
        return f"{self.product.name_fr} - {self.color.name_fr} / {self.size.label}"


class Review(models.Model):
    product = models.ForeignKey(Product, on_delete=models.CASCADE, related_name='reviews')
    author = models.CharField(max_length=100)
    rating = models.IntegerField()
    title_fr = models.CharField(max_length=300, blank=True, default='')
    title_ar = models.CharField(max_length=300, blank=True, default='')
    comment_fr = models.TextField(blank=True, default='')
    comment_ar = models.TextField(blank=True, default='')
    date = models.DateField()

    class Meta:
        ordering = ['-date']

    def __str__(self):
        return f"{self.author} on {self.product.name_fr}"
