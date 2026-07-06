from django.db import models


class StoreSettings(models.Model):
    address_fr = models.TextField(default='')
    address_ar = models.TextField(default='')
    map_embed_url = models.URLField(blank=True, default='', max_length=500)
    phone = models.CharField(max_length=30, blank=True, default='')
    email = models.EmailField(blank=True, default='')

    facebook_handle = models.CharField(max_length=100, blank=True, default='')
    facebook_url = models.URLField(blank=True, default='')
    instagram_handle = models.CharField(max_length=100, blank=True, default='')
    instagram_url = models.URLField(blank=True, default='')
    tiktok_handle = models.CharField(max_length=100, blank=True, default='')
    tiktok_url = models.URLField(blank=True, default='')

    def save(self, *args, **kwargs):
        self.pk = 1
        super().save(*args, **kwargs)

    class Meta:
        verbose_name_plural = 'Store settings'

    def __str__(self):
        return 'Store Settings'
