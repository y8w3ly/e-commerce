import { api_get, api_post } from "@/lib/api-client";
import { loadCheckoutConfig } from "@/lib/checkout";
import { getShopCollection as getShopCollectionData } from "@/lib/shop-collection";
import {
  storefrontContactContent,
  storefrontFooterContent,
  storefrontPromotion,
} from "@/lib/storefront-content";
import type {
  CatalogColor,
  CatalogSize,
  Category,
  CheckoutConfig,
  CheckoutPayload,
  HomePageFeaturedProduct,
  Order,
  OrderStatus,
  Product,
  ProductArtwork,
  ProductQuery,
  ProductVariant,
  Review,
  StorefrontContactContent,
  StorefrontFooterContent,
  StorefrontPromotion,
} from "@/lib/types";
import type {
  PaginatedShopCollectionResponse,
  ShopCollectionQuery,
  ShopCollectionContext,
} from "@/lib/shop-collection";

// ─── API types ─────────────────────────────────────────────────────────────────

type ApiVariant = {
  id: string | number;
  color_fr: string;
  color_ar: string;
  size: string;
  price: number;
  compareAtPrice?: number;
  stockQuantity: number;
  available: boolean;
};

type ApiProduct = {
  id: string | number;
  slug: string;
  name_fr: string;
  name_ar: string;
  category: string;
  category_slug: string;
  short_description_fr?: string;
  short_description_ar?: string;
  description_fr?: string;
  description_ar?: string;
  material_fr?: string;
  material_ar?: string;
  care_fr?: string;
  care_ar?: string;
  fit_notes_fr?: string;
  fit_notes_ar?: string;
  story_fr?: string;
  story_ar?: string;
  tags_fr?: string[];
  tags_ar?: string[];
  artworks?: ProductArtwork[];
  rating?: number;
  review_count?: number;
  is_featured?: boolean;
  is_new?: boolean;
  promotion_label_fr?: string;
  promotion_label_ar?: string;
  primary_image?: string;
  images?: Record<string, string[]>;
  variants: ApiVariant[];
};

type ApiCategory = {
  id: number;
  slug: string;
  name_fr: string;
  name_ar: string;
  description_fr: string;
  description_ar: string;
  banner_tone: string;
  silhouette: string;
  featured: boolean;
  visible: boolean;
  sort_order: number;
};

// ─── Mapping ──────────────────────────────────────────────────────────────────

function mapVariant(v: ApiVariant): ProductVariant {
  return {
    id: String(v.id),
    sku: "",
    color_fr: v.color_fr,
    color_ar: v.color_ar,
    size: v.size,
    price: v.price,
    compareAtPrice: v.compareAtPrice,
    stockQuantity: v.stockQuantity,
    available: v.available,
  };
}

function mapProduct(p: ApiProduct): Product {
  return {
    id: String(p.id),
    slug: p.slug,
    categoryId: p.category_slug,
    name_fr: p.name_fr,
    name_ar: p.name_ar,
    short_description_fr: p.short_description_fr ?? "",
    short_description_ar: p.short_description_ar ?? "",
    description_fr: p.description_fr ?? "",
    description_ar: p.description_ar ?? "",
    material_fr: p.material_fr ?? "",
    material_ar: p.material_ar ?? "",
    care_fr: p.care_fr ?? "",
    care_ar: p.care_ar ?? "",
    fitNotes_fr: p.fit_notes_fr ?? "",
    fitNotes_ar: p.fit_notes_ar ?? "",
    story_fr: p.story_fr ?? "",
    story_ar: p.story_ar ?? "",
    tags_fr: p.tags_fr ?? [],
    tags_ar: p.tags_ar ?? [],
    images: p.artworks ?? [],
    imageGalleryByColor: p.images ?? {},
    variants: p.variants.map(mapVariant),
    rating: p.rating ?? 0,
    reviewCount: p.review_count ?? 0,
    featured: p.is_featured ?? false,
    isNew: p.is_new ?? false,
    promotionLabel_fr: p.promotion_label_fr,
    promotionLabel_ar: p.promotion_label_ar,
  };
}

function mapCategory(c: ApiCategory): Category {
  return {
    id: c.slug,
    slug: c.slug,
    name_fr: c.name_fr,
    name_ar: c.name_ar,
    description_fr: c.description_fr,
    description_ar: c.description_ar,
    bannerTone: (c.banner_tone || "muted") as Category["bannerTone"],
    silhouette: (c.silhouette || "blazer") as Category["silhouette"],
    featured: c.featured,
    visible: c.visible,
  };
}

// ─── Exports ──────────────────────────────────────────────────────────────────

export async function getCategories(): Promise<Category[]> {
  const data = await api_get<ApiCategory[]>("/storefront/categories/");
  return data.map(mapCategory);
}

export async function getCatalogColors(): Promise<CatalogColor[]> {
  const data = await api_get<
    Array<{
      id: number;
      slug: string;
      name_fr: string;
      name_ar: string;
      hex: string;
      active: boolean;
      sort_order: number;
    }>
  >("/storefront/catalog-colors/");
  return data.map((c, i) => ({
    id: String(c.id),
    name_fr: c.name_fr,
    name_ar: c.name_ar,
    hex: c.hex,
    active: c.active,
    sortOrder: c.sort_order ?? i + 1,
  }));
}

export async function getCatalogSizes(): Promise<CatalogSize[]> {
  const data = await api_get<
    Array<{
      id: number;
      label: string;
      label_fr: string;
      label_ar: string;
      group: string;
      active: boolean;
      sort_order: number;
    }>
  >("/storefront/catalog-sizes/");
  return data
    .filter((s) => s.active)
    .map((s) => ({
      id: s.label,
      label_fr: s.label_fr,
      label_ar: s.label_ar,
      group: (s.group || "alpha") as CatalogSize["group"],
      active: s.active,
      sortOrder: s.sort_order,
    }));
}

export async function getStorefrontCategories(): Promise<Category[]> {
  try {
    const cats = await getCategories();
    return cats.filter((c) => c.visible !== false);
  } catch {
    return [];
  }
}

export async function getHomePageFeaturedProducts(): Promise<
  HomePageFeaturedProduct[]
> {
  try {
    const data = await api_get<
      Array<ApiProduct & { primary_image?: string }>
    >("/storefront/featured-products/");
    return data
      .filter((p) => p && p.variants?.length)
      .map((p) => ({
        product: mapProduct(p),
        imageSrc: p.primary_image || "/logo.svg",
      }));
  } catch {
    return [];
  }
}

export async function getStorefrontContactContent(): Promise<StorefrontContactContent> {
  try {
    const data = await api_get<{
      address: { fr: string; ar: string };
      phone: string;
      mapEmbedUrl: string;
      socialLinks: Array<{
        platform: "facebook" | "instagram" | "tiktok";
        handle: string;
        href: string;
      }>;
    }>("/storefront/contact/");
    return {
      address: data.address ?? { fr: "", ar: "" },
      phone: data.phone ?? "",
      mapEmbedUrl: data.mapEmbedUrl ?? "",
      socialLinks: (data.socialLinks ?? []).filter((s) => s.href),
    };
  } catch {
    return {
      address: { ...storefrontContactContent.address },
      phone: storefrontContactContent.phone,
      mapEmbedUrl: storefrontContactContent.mapEmbedUrl,
      socialLinks: [...storefrontContactContent.socialLinks],
    };
  }
}

export async function getStorefrontFooterContent(): Promise<StorefrontFooterContent> {
  try {
    const data = await api_get<{
      agencyName: string;
      socialLinks: Array<{
        platform: "facebook" | "instagram" | "tiktok";
        handle: string;
        href: string;
      }>;
    }>("/storefront/footer/");
    return {
      agencyName: data.agencyName ?? "",
      socialLinks: (data.socialLinks ?? []).filter((s) => s.href),
    };
  } catch {
    return {
      agencyName: storefrontFooterContent.agencyName,
      socialLinks: [...storefrontFooterContent.socialLinks],
    };
  }
}

export async function getStorefrontPromotion(): Promise<StorefrontPromotion | null> {
  try {
    const data = await api_get<{
      active: boolean;
      textFr: string;
      textAr: string;
      linkHref?: string;
      linkTextFr?: string;
      linkTextAr?: string;
    } | null>("/storefront/promotion-bar/");
    if (!data || !data.active) return null;
    return {
      active: true,
      textFr: data.textFr,
      textAr: data.textAr,
      linkHref: data.linkHref,
      linkTextFr: data.linkTextFr,
      linkTextAr: data.linkTextAr,
    };
  } catch {
    return storefrontPromotion;
  }
}

export async function getCheckoutConfig(): Promise<CheckoutConfig> {
  return loadCheckoutConfig();
}

export async function getProducts(
  query: ProductQuery = {},
): Promise<Product[]> {
  const params = new URLSearchParams();
  if (query.query) params.set("q", query.query);
  if (query.categorySlug) params.set("category", query.categorySlug);
  if (query.sizes?.length) params.set("sizes", query.sizes.join(","));
  if (query.colors?.length) params.set("colors", query.colors.join(","));
  const data = await api_get<{ count: number; results: ApiProduct[] }>(
    `/storefront/products/?${params.toString()}`,
  );
  return data.results.map(mapProduct);
}

export async function getShopCollection(
  query: ShopCollectionQuery,
  context?: ShopCollectionContext,
): Promise<PaginatedShopCollectionResponse> {
  return getShopCollectionData(query, context);
}

export async function getProductBySlug(
  slug: string,
): Promise<Product | undefined> {
  try {
    const data = await api_get<ApiProduct>(`/storefront/products/${slug}/`);
    return mapProduct(data);
  } catch {
    return undefined;
  }
}

export async function getProductById(
  productId: string,
): Promise<Product | undefined> {
  try {
    const data = await api_get<ApiProduct>(
      `/storefront/products/id/${productId}/`,
    );
    return mapProduct(data);
  } catch {
    return undefined;
  }
}

export async function getRelatedProducts(
  categorySlug: string,
  excludeProductId: string,
): Promise<Product[]> {
  try {
    const data = await api_get<{ count: number; results: ApiProduct[] }>(
      `/storefront/products/?category=${categorySlug}&page_size=8`,
    );
    return data.results
      .filter((p) => String(p.id) !== excludeProductId)
      .slice(0, 4)
      .map(mapProduct);
  } catch {
    return [];
  }
}

export async function searchProducts(
  query: string,
  filters: ProductQuery = {},
): Promise<Product[]> {
  return getProducts({ ...filters, query });
}

export async function getProductReviews(
  productSlug: string,
): Promise<Review[]> {
  try {
    const data = await api_get<Review[]>(
      `/storefront/products/${productSlug}/reviews/`,
    );
    return data;
  } catch {
    return [];
  }
}

export async function applyCoupon(
  code: string,
  subtotal: number,
): Promise<{ discount: number }> {
  try {
    const data = await api_post<{ discount: number; valid: boolean }>(
      "/storefront/coupons/validate/",
      { code, subtotal },
    );
    return { discount: data.discount ?? 0 };
  } catch {
    return { discount: 0 };
  }
}

export async function submitOrder(payload: CheckoutPayload) {
  const body = {
    service_type: payload.serviceType,
    delivery_service_id: payload.deliveryServiceId,
    customer_name: payload.customerName,
    phone: payload.phone,
    commune_code: payload.communeCode,
    wilaya_code: payload.wilayaCode,
    address: payload.addressLine,
    stopdesk_id: payload.stopDeskId,
    coupon_code: payload.couponCode,
    items: payload.items.map((item) => ({
      variantId: item.variantId,
      quantity: item.quantity,
    })),
  };
  const data = await api_post<{
    order_number: string;
    subtotal: number;
    discount: number;
    shipping_fee: number;
    total: number;
  }>("/storefront/checkout/submit/", body);
  return {
    reference: data.order_number,
    status: "pending" as OrderStatus,
    subtotal: data.subtotal,
    discount: data.discount,
    shipping: data.shipping_fee,
    total: data.total,
    payload,
  };
}

// ─── Legacy / unused stubs ────────────────────────────────────────────────────

export async function getShippingRates() {
  return [];
}

export async function quoteShippingRate() {
  return undefined;
}

export async function getAdminOverview() {
  return null;
}

export async function getAdminOrders(): Promise<Order[]> {
  return [];
}

export async function updateOrderStatus(
  orderId: string,
  status: OrderStatus,
): Promise<Order | undefined> {
  return undefined;
}

export async function getAdminInventory() {
  return { receipts: [], ledger: [] };
}

export async function getCoupons() {
  return [];
}

export async function getPromotions() {
  return [];
}
