from django.contrib import admin
from .models import Category, CatalogColor, CatalogSize, Product, ProductColorImage, ProductVariant, Review


class ProductColorImageInline(admin.TabularInline):
    model = ProductColorImage
    extra = 0


class ProductVariantInline(admin.TabularInline):
    model = ProductVariant
    extra = 0


@admin.register(Category)
class CategoryAdmin(admin.ModelAdmin):
    list_display = ['name_fr', 'slug', 'featured', 'visible']
    prepopulated_fields = {'slug': ('name_fr',)}


@admin.register(CatalogColor)
class CatalogColorAdmin(admin.ModelAdmin):
    list_display = ['name_fr', 'hex', 'active', 'sort_order']


@admin.register(CatalogSize)
class CatalogSizeAdmin(admin.ModelAdmin):
    list_display = ['label', 'group', 'active', 'sort_order']


@admin.register(Product)
class ProductAdmin(admin.ModelAdmin):
    list_display = ['name_fr', 'category', 'sell_price', 'status']
    list_filter = ['status', 'category']
    inlines = [ProductColorImageInline, ProductVariantInline]


@admin.register(Review)
class ReviewAdmin(admin.ModelAdmin):
    list_display = ['author', 'product', 'rating', 'date']
