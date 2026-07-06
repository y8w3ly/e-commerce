type ProductImageGallery = Record<string, string[]>;

type ProductImageSource = {
  imageGalleryByColor?: ProductImageGallery;
  color_images?: Array<{ color_name_fr: string; image: string }>;
};

function normalizeGallery(gallery: ProductImageGallery): ProductImageGallery {
  const normalized: ProductImageGallery = {};

  for (const [colorName, images] of Object.entries(gallery)) {
    const cleanImages = images.filter((image): image is string => Boolean(image));
    if (cleanImages.length > 0) {
      normalized[colorName] = cleanImages;
    }
  }

  return normalized;
}

export function getProductImageSet(gallery: ProductImageGallery = {}): string[] {
  const firstGallery = Object.values(normalizeGallery(gallery)).find((images) => images.length > 0);
  return firstGallery ?? ["/logo.svg"];
}

export function getProductImageGalleryByColor(product: ProductImageSource): ProductImageGallery {
  if (product.imageGalleryByColor && Object.keys(product.imageGalleryByColor).length > 0) {
    return normalizeGallery(product.imageGalleryByColor);
  }

  if (product.color_images && product.color_images.length > 0) {
    const byColor: ProductImageGallery = {};
    for (const ci of product.color_images) {
      if (!byColor[ci.color_name_fr]) byColor[ci.color_name_fr] = [];
      if (ci.image) byColor[ci.color_name_fr].push(ci.image);
    }
    return normalizeGallery(byColor);
  }

  return {};
}

export function getProductVariantImageSrc(product: ProductImageSource, colorFr?: string): string {
  const gallery = getProductImageGalleryByColor(product);
  if (colorFr && gallery[colorFr]?.[0]) return gallery[colorFr][0];
  return getProductImageSet(gallery)[0] ?? "/logo.svg";
}
