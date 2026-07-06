from django.urls import path
from . import views

urlpatterns = [
    path('admin/orders/', views.order_list),
    path('admin/orders/stats/', views.order_stats),
    path('admin/orders/in-store-sale/', views.in_store_sale),
    path('admin/orders/<int:pk>/', views.order_detail),
    path('admin/orders/<int:pk>/delete/', views.order_delete),
    path('admin/orders/<int:pk>/status/', views.update_order_status),
    path('admin/orders/<int:pk>/payment-status/', views.update_payment_status),
    path('admin/orders/<int:pk>/notes/', views.update_order_notes),
    path('admin/orders/<int:pk>/items/', views.add_order_item),
    path('admin/orders/<int:pk>/items/<int:item_id>/', views.remove_order_item),
    path('storefront/checkout/submit/', views.checkout_submit),
]
