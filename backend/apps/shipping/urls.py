from django.urls import path
from . import views

urlpatterns = [
    path('storefront/checkout-config/', views.checkout_config),
    path('storefront/shipping/quote/', views.shipping_quote),
    path('admin/shipping/', views.admin_shipping_overview),
    path('admin/shipping/services/', views.admin_delivery_service_create),
    path('admin/shipping/services/<int:pk>/', views.admin_delivery_service_detail),
    path('admin/shipping/wilayas/', views.admin_wilaya_create),
    path('admin/shipping/wilayas/<int:pk>/', views.admin_wilaya_detail),
    path('admin/shipping/ain-temouchent-communes/', views.admin_ain_temouchent_commune_create),
    path('admin/shipping/ain-temouchent-communes/<int:pk>/', views.admin_ain_temouchent_commune_detail),
    path('admin/shipping/stopdesks/', views.admin_stopdesk_location_create),
    path('admin/shipping/stopdesks/<int:pk>/', views.admin_stopdesk_location_detail),
    path('admin/shipping/home-delivery-rates/upsert/', views.admin_home_delivery_rate_upsert),
]
