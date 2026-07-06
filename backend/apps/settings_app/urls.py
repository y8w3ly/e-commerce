from django.urls import path
from . import views

urlpatterns = [
    path('admin/settings/', views.get_settings),
    path('admin/settings/store-info/', views.update_store_info),
    path('admin/settings/social-media/', views.update_social_media),
    path('storefront/contact/', views.storefront_contact),
    path('storefront/footer/', views.storefront_footer),
]
