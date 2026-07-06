from django.urls import path, include
from rest_framework.routers import DefaultRouter
from . import views

router = DefaultRouter()
router.register(r'admin/capital', views.CapitalEntryViewSet, basename='capital')
router.register(r'admin/expenses', views.ExpenseEntryViewSet, basename='expenses')
router.register(r'admin/workers', views.WorkerViewSet, basename='workers')
router.register(r'admin/worker-payments', views.WorkerPaymentViewSet, basename='worker-payments')

urlpatterns = [
    path('admin/accounting/', views.accounting_overview),
    path('', include(router.urls)),
]
