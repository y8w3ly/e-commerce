from django.contrib import admin
from .models import ProductPromotion, Coupon, FeaturedHomepageProduct, TopBarSettings

admin.site.register(ProductPromotion)
admin.site.register(Coupon)
admin.site.register(FeaturedHomepageProduct)
admin.site.register(TopBarSettings)
