from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated, AllowAny
from rest_framework.response import Response
from .models import StoreSettings
from .serializers import StoreInfoSerializer, SocialMediaSerializer, SettingsResponseSerializer


def _get_settings():
    obj, _ = StoreSettings.objects.get_or_create(pk=1)
    return obj


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def get_settings(request):
    settings = _get_settings()
    from apps.catalog.models import CatalogColor
    from apps.promotions.models import TopBarSettings
    from apps.catalog.serializers import CatalogColorSerializer

    top_bar, _ = TopBarSettings.objects.get_or_create(pk=1)
    colors = CatalogColor.objects.all()

    data = SettingsResponseSerializer(settings).data
    data['productColors'] = CatalogColorSerializer(colors, many=True).data
    data['topBar'] = {
        'isVisible': top_bar.is_visible,
        'textFr': top_bar.text_fr,
        'textAr': top_bar.text_ar,
        'linkUrl': top_bar.link_url,
        'linkTextFr': top_bar.link_text_fr,
        'linkTextAr': top_bar.link_text_ar,
    }
    return Response(data)


@api_view(['PUT'])
@permission_classes([IsAuthenticated])
def update_store_info(request):
    settings = _get_settings()
    serializer = StoreInfoSerializer(settings, data=request.data, partial=True)
    serializer.is_valid(raise_exception=True)
    serializer.save()
    return Response(serializer.data)


@api_view(['PUT'])
@permission_classes([IsAuthenticated])
def update_social_media(request):
    settings = _get_settings()
    serializer = SocialMediaSerializer(settings, data=request.data, partial=True)
    serializer.is_valid(raise_exception=True)
    serializer.save()
    return Response(serializer.data)


@api_view(['GET'])
@permission_classes([AllowAny])
def storefront_contact(request):
    settings = _get_settings()
    data = {
        'address': {'fr': settings.address_fr, 'ar': settings.address_ar},
        'phone': settings.phone,
        'mapEmbedUrl': settings.map_embed_url,
        'socialLinks': [
            {'platform': 'facebook', 'handle': settings.facebook_handle, 'href': settings.facebook_url},
            {'platform': 'instagram', 'handle': settings.instagram_handle, 'href': settings.instagram_url},
            {'platform': 'tiktok', 'handle': settings.tiktok_handle, 'href': settings.tiktok_url},
        ],
    }
    return Response(data)


@api_view(['GET'])
@permission_classes([AllowAny])
def storefront_footer(request):
    settings = _get_settings()
    data = {
        'agencyName': '',
        'socialLinks': [
            {'platform': 'facebook', 'handle': settings.facebook_handle, 'href': settings.facebook_url},
            {'platform': 'instagram', 'handle': settings.instagram_handle, 'href': settings.instagram_url},
            {'platform': 'tiktok', 'handle': settings.tiktok_handle, 'href': settings.tiktok_url},
        ],
    }
    return Response(data)
