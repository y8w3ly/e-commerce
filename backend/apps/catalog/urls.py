from django.urls import path, include
from rest_framework.routers import DefaultRouter
from . import views

router = DefaultRouter()
router.register(r'admin/products', views.AdminProductViewSet, basename='admin-products')
router.register(r'admin/colors', views.AdminColorViewSet, basename='admin-colors')
router.register(r'admin/sizes', views.AdminSizeViewSet, basename='admin-sizes')

urlpatterns = [
    # Storefront
    path('storefront/categories/', views.StorefrontCategoryListView.as_view()),
    path('storefront/products/', views.StorefrontProductListView.as_view()),
    path('storefront/products/<slug:slug>/', views.StorefrontProductDetailView.as_view()),
    path('storefront/products/id/<int:pk>/', views.StorefrontProductByIdView.as_view()),
    path('storefront/products/<slug:slug>/reviews/', views.storefront_product_reviews),
    path('storefront/products/<slug:slug>/related/', views.storefront_related_products),
    path('storefront/featured-products/', views.storefront_featured_products),
    path('storefront/catalog-colors/', views.storefront_catalog_colors),
    path('storefront/catalog-sizes/', views.storefront_catalog_sizes),
    # Admin
    path('', include(router.urls)),
]
