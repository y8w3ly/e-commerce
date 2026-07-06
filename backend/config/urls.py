from django.contrib import admin
from django.urls import path, include
from django.conf import settings
from django.conf.urls.static import static
from rest_framework.authtoken.models import Token
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from django.contrib.auth import authenticate


@api_view(['POST'])
@permission_classes([AllowAny])
def auth_login(request):
    email = request.data.get('email', '')
    password = request.data.get('password', '')
    user = authenticate(username=email, password=password)
    if not user:
        # Try email lookup
        from django.contrib.auth.models import User
        try:
            u = User.objects.get(email=email)
            user = authenticate(username=u.username, password=password)
        except User.DoesNotExist:
            pass
    if not user:
        return Response({'detail': 'invalid-credentials'}, status=401)
    token, _ = Token.objects.get_or_create(user=user)
    return Response({
        'token': token.key,
        'user': {'id': user.id, 'email': user.email, 'username': user.username},
    })


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def auth_me(request):
    return Response({
        'id': request.user.id,
        'email': request.user.email,
        'username': request.user.username,
    })


urlpatterns = [
    path('admin/', admin.site.urls),

    # Auth
    path('api/v1/auth/login/', auth_login),
    path('api/v1/auth/me/', auth_me),

    # App URLs
    path('api/v1/', include('apps.catalog.urls')),
    path('api/v1/', include('apps.shipping.urls')),
    path('api/v1/', include('apps.orders.urls')),
    path('api/v1/', include('apps.promotions.urls')),
    path('api/v1/', include('apps.accounting.urls')),
    path('api/v1/', include('apps.analytics.urls')),
    path('api/v1/', include('apps.dashboard.urls')),
    path('api/v1/', include('apps.settings_app.urls')),
]

if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
