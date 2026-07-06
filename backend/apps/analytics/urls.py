from django.urls import path
from . import views

urlpatterns = [
    path('admin/analytics/', views.analytics_overview),
]
