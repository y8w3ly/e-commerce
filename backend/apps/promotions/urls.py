from django.urls import path
from . import views

urlpatterns = [
    # Promotions
    path('admin/promotions/', views.promotion_list),
    path('admin/promotions/stats/', views.promotions_stats),
    path('admin/promotions/preview/', views.promotion_preview),
    path('admin/promotions/catalog-products/', views.promotion_catalog_products),
    path('admin/promotions/<int:pk>/', views.promotion_detail),
    path('admin/promotions/<int:pk>/toggle/', views.promotion_toggle),
    # Coupons
    path('admin/coupons/', views.coupon_list),
    path('admin/coupons/<int:pk>/', views.coupon_detail),
    path('admin/coupons/<int:pk>/toggle/', views.coupon_toggle),
    path('storefront/coupons/validate/', views.coupon_validate),
    # Featured
    path('admin/featured-homepage/', views.featured_homepage_list),
    path('admin/featured-homepage/add/', views.featured_homepage_add),
    path('admin/featured-homepage/reorder/', views.featured_homepage_reorder),
    path('admin/featured-homepage/<int:pk>/', views.featured_homepage_detail),
    # Top Bar
    path('admin/top-bar/', views.top_bar_settings),
    path('storefront/promotion-bar/', views.storefront_promotion_bar),
]
