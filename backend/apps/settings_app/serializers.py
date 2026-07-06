import re

from rest_framework import serializers
from .models import StoreSettings


class StoreInfoSerializer(serializers.ModelSerializer):
    map_embed_url = serializers.CharField(required=False, allow_blank=True, trim_whitespace=True)

    class Meta:
        model = StoreSettings
        fields = ['address_fr', 'address_ar', 'map_embed_url', 'phone', 'email']

    def validate_map_embed_url(self, value):
        raw = (value or '').strip()
        if not raw:
            return ''

        if '<iframe' in raw.lower():
            match = re.search(r'src=[\'"]([^\'"]+)[\'"]', raw, flags=re.IGNORECASE)
            if not match:
                raise serializers.ValidationError('Embed Google Maps invalide.')
            raw = match.group(1).strip()

        validator = serializers.URLField(allow_blank=True)
        return validator.run_validation(raw)


class SocialMediaSerializer(serializers.ModelSerializer):
    class Meta:
        model = StoreSettings
        fields = ['facebook_handle', 'facebook_url', 'instagram_handle',
                  'instagram_url', 'tiktok_handle', 'tiktok_url']


class SettingsResponseSerializer(serializers.ModelSerializer):
    class Meta:
        model = StoreSettings
        fields = ['address_fr', 'address_ar', 'map_embed_url', 'phone', 'email',
                  'facebook_handle', 'facebook_url', 'instagram_handle',
                  'instagram_url', 'tiktok_handle', 'tiktok_url']
