import {
  ApiError,
  api_get,
  api_post,
  api_put,
  api_patch,
  api_delete,
} from "@/lib/api-client";

const FEATURED_LIMIT = 4;

export type ProductPromotion = {
  id: string;
  name: string;
  percentage: number;
  productIds: string[];
  isActive: boolean;
  startsAt?: string;
  endsAt?: string;
};

export type PromotionPreviewItem = {
  productId: string;
  productNameFr: string;
  image: string;
  buyPrice: number;
  sellPrice: number;
  discountedPrice: number;
  profitBefore: number;
  profitAfter: number;
  marginBefore?: number;
  marginAfter?: number;
};

export type CouponType = "percentage" | "fixed";

export type Coupon = {
  id: string;
  code: string;
  type: CouponType;
  value: number;
  usageLimit: number;
  usedCount: number;
  isActive: boolean;
  validFrom: string;
  validTo: string;
  singleUse: boolean;
  minimumOrderValue?: number;
};

export type TopBarSettings = {
  isVisible: boolean;
  textFr: string;
  textAr: string;
  linkUrl?: string;
  linkTextFr?: string;
  linkTextAr?: string;
};

export type FeaturedHomepageProduct = {
  id: string;
  productId: string;
  order: number;
  isActive: boolean;
};

export type FeaturedHomepageProductItem = FeaturedHomepageProduct & {
  productNameFr: string;
  image: string;
  category: string;
  sellPrice: number;
};

export type PromotionsStats = {
  activePromotions: number;
  promotedProducts: number;
  activeCoupons: number;
  topBarActive: boolean;
  featuredProducts: number;
};

export type PromotionCatalogProduct = {
  id: string;
  nameFr: string;
  slug: string;
  category: string;
  image: string;
  buyPrice: number;
  sellPrice: number;
  isFeatured: boolean;
  status: "draft" | "published" | "archived";
};

export type ProductPromotionInput = Omit<ProductPromotion, "id">;
export type CouponInput = Omit<Coupon, "id" | "usedCount"> & {
  usedCount?: number;
};
export type TopBarSettingsInput = TopBarSettings;

export type FeaturedLimitError = {
  code: "featured-limit-reached";
  limit: number;
  featuredIds: string[];
};

export type AdminPromotionsSnapshot = {
  version: number;
  catalogProducts: PromotionCatalogProduct[];
  promotions: ProductPromotion[];
  coupons: Coupon[];
  topBar: TopBarSettings;
  featured: FeaturedHomepageProductItem[];
};

// ─── API types ────────────────────────────────────────────────────────────────

type ApiPromotion = {
  id: number;
  name: string;
  percentage: number;
  product_ids: number[];
  is_active: boolean;
  starts_at: string | null;
  ends_at: string | null;
};

type ApiCoupon = {
  id: number;
  code: string;
  type: CouponType;
  value: number;
  usage_limit: number;
  used_count: number;
  is_active: boolean;
  valid_from: string;
  valid_to: string;
  single_use: boolean;
  minimum_order_value: number | null;
};

type ApiTopBar = {
  is_visible: boolean;
  text_fr: string;
  text_ar: string;
  link_url: string | null;
  link_text_fr: string | null;
  link_text_ar: string | null;
};

type ApiFeatured = {
  id: number;
  product_id: number;
  product_name_fr: string;
  image: string;
  category: string;
  sell_price: number;
  order: number;
  is_active: boolean;
};

type ApiCatalogProduct = {
  id: number;
  name_fr: string;
  slug: string;
  category_name: string;
  primary_image: string;
  buy_price: number;
  sell_price: number;
  is_featured: boolean;
  status: "draft" | "published" | "archived";
};

// ─── Mapping ─────────────────────────────────────────────────────────────────

function mapPromotion(p: ApiPromotion): ProductPromotion {
  return {
    id: String(p.id),
    name: p.name,
    percentage: p.percentage,
    productIds: p.product_ids.map(String),
    isActive: p.is_active,
    startsAt: p.starts_at || undefined,
    endsAt: p.ends_at || undefined,
  };
}

function mapCoupon(c: ApiCoupon): Coupon {
  return {
    id: String(c.id),
    code: c.code,
    type: c.type,
    value: c.value,
    usageLimit: c.usage_limit,
    usedCount: c.used_count,
    isActive: c.is_active,
    validFrom: c.valid_from,
    validTo: c.valid_to,
    singleUse: c.single_use,
    minimumOrderValue: c.minimum_order_value ?? undefined,
  };
}

function mapTopBar(t: ApiTopBar): TopBarSettings {
  return {
    isVisible: t.is_visible,
    textFr: t.text_fr,
    textAr: t.text_ar,
    linkUrl: t.link_url || undefined,
    linkTextFr: t.link_text_fr || undefined,
    linkTextAr: t.link_text_ar || undefined,
  };
}

function mapFeatured(f: ApiFeatured): FeaturedHomepageProductItem {
  return {
    id: String(f.id),
    productId: String(f.product_id),
    order: f.order,
    isActive: f.is_active,
    productNameFr: f.product_name_fr,
    image: f.image,
    category: f.category,
    sellPrice: f.sell_price,
  };
}

function mapCatalogProduct(p: ApiCatalogProduct): PromotionCatalogProduct {
  return {
    id: String(p.id),
    nameFr: p.name_fr,
    slug: p.slug,
    category: p.category_name,
    image: p.primary_image || "/logo.svg",
    buyPrice: p.buy_price,
    sellPrice: p.sell_price,
    isFeatured: p.is_featured,
    status: p.status,
  };
}

// ─── Snapshot / subscribe ─────────────────────────────────────────────────────

const defaultTopBar: TopBarSettings = {
  isVisible: false,
  textFr: "",
  textAr: "",
};

let snapshotCache: AdminPromotionsSnapshot = {
  version: 0,
  catalogProducts: [],
  promotions: [],
  coupons: [],
  topBar: defaultTopBar,
  featured: [],
};

const listeners = new Set<() => void>();
let initialized = false;
let loading = false;

function emit() {
  listeners.forEach((l) => l());
}

async function refresh() {
  if (loading) return;
  loading = true;
  try {
    const [promotionsData, couponsData, topBarData, featuredData, catalogData] =
      await Promise.allSettled([
        api_get<ApiPromotion[]>("/admin/promotions/"),
        api_get<ApiCoupon[]>("/admin/coupons/"),
        api_get<ApiTopBar>("/admin/top-bar/"),
        api_get<ApiFeatured[]>("/admin/featured-homepage/"),
        api_get<ApiCatalogProduct[]>("/admin/promotions/catalog-products/"),
      ]);
    snapshotCache = {
      version: snapshotCache.version + 1,
      promotions:
        promotionsData.status === "fulfilled"
          ? promotionsData.value.map(mapPromotion)
          : snapshotCache.promotions,
      coupons:
        couponsData.status === "fulfilled"
          ? couponsData.value.map(mapCoupon)
          : snapshotCache.coupons,
      topBar:
        topBarData.status === "fulfilled"
          ? mapTopBar(topBarData.value)
          : snapshotCache.topBar,
      featured:
        featuredData.status === "fulfilled"
          ? featuredData.value.map(mapFeatured)
          : snapshotCache.featured,
      catalogProducts:
        catalogData.status === "fulfilled"
          ? catalogData.value.map(mapCatalogProduct)
          : snapshotCache.catalogProducts,
    };
    initialized = true;
    emit();
  } catch {
    initialized = true;
  } finally {
    loading = false;
  }
}

export function subscribeAdminPromotions(listener: () => void) {
  listeners.add(listener);
  if (!initialized) refresh();
  return () => listeners.delete(listener);
}

export function refreshAdminPromotionsSnapshot() {
  return refresh();
}

export function getAdminPromotionsSnapshot(): AdminPromotionsSnapshot {
  if (!initialized) refresh();
  return snapshotCache;
}

export function resetAdminPromotionsMockState() {
  initialized = false;
  loading = false;
  snapshotCache = {
    version: 0,
    catalogProducts: [],
    promotions: [],
    coupons: [],
    topBar: defaultTopBar,
    featured: [],
  };
  emit();
}

// ─── Pure helpers ─────────────────────────────────────────────────────────────

export function calculatePromotionsStats(
  snapshot: AdminPromotionsSnapshot,
): PromotionsStats {
  const promotedProductIds = new Set(
    snapshot.promotions.filter((p) => p.isActive).flatMap((p) => p.productIds),
  );
  return {
    activePromotions: snapshot.promotions.filter((p) => p.isActive).length,
    promotedProducts: promotedProductIds.size,
    activeCoupons: snapshot.coupons.filter((c) => c.isActive).length,
    topBarActive: snapshot.topBar.isVisible,
    featuredProducts: snapshot.featured.filter((f) => f.isActive).length,
  };
}

// ─── Promotion CRUD ───────────────────────────────────────────────────────────

export async function createPromotion(
  input: ProductPromotionInput,
): Promise<ProductPromotion> {
  const data = await api_post<ApiPromotion>("/admin/promotions/", {
    name: input.name,
    percentage: input.percentage,
    product_ids: input.productIds.map(Number),
    is_active: input.isActive,
    starts_at: input.startsAt || null,
    ends_at: input.endsAt || null,
  });
  await refresh();
  return mapPromotion(data);
}

export async function updatePromotion(
  id: string,
  input: ProductPromotionInput,
): Promise<ProductPromotion> {
  const data = await api_put<ApiPromotion>(`/admin/promotions/${id}/`, {
    name: input.name,
    percentage: input.percentage,
    product_ids: input.productIds.map(Number),
    is_active: input.isActive,
    starts_at: input.startsAt || null,
    ends_at: input.endsAt || null,
  });
  await refresh();
  return mapPromotion(data);
}

export async function deletePromotion(id: string): Promise<void> {
  await api_delete(`/admin/promotions/${id}/`);
  await refresh();
}

export async function togglePromotion(id: string): Promise<ProductPromotion> {
  const data = await api_post<ApiPromotion>(`/admin/promotions/${id}/toggle/`);
  await refresh();
  return mapPromotion(data);
}

export async function previewPromotion(
  productIds: string[],
  percentage: number,
): Promise<PromotionPreviewItem[]> {
  const data = await api_post<PromotionPreviewItem[]>(
    "/admin/promotions/preview/",
    {
      product_ids: productIds.map(Number),
      percentage,
    },
  );
  return data;
}

// ─── Coupon CRUD ───────────────────────────────────────────────────────────────

export async function createCoupon(input: CouponInput): Promise<Coupon> {
  const data = await api_post<ApiCoupon>("/admin/coupons/", {
    code: input.code,
    type: input.type,
    value: input.value,
    usage_limit: input.usageLimit,
    is_active: input.isActive,
    valid_from: input.validFrom,
    valid_to: input.validTo,
    single_use: input.singleUse,
    minimum_order_value: input.minimumOrderValue ?? null,
  });
  await refresh();
  return mapCoupon(data);
}

export async function updateCoupon(
  id: string,
  input: CouponInput,
): Promise<Coupon> {
  const data = await api_put<ApiCoupon>(`/admin/coupons/${id}/`, {
    code: input.code,
    type: input.type,
    value: input.value,
    usage_limit: input.usageLimit,
    is_active: input.isActive,
    valid_from: input.validFrom,
    valid_to: input.validTo,
    single_use: input.singleUse,
    minimum_order_value: input.minimumOrderValue ?? null,
  });
  await refresh();
  return mapCoupon(data);
}

export async function deleteCoupon(id: string): Promise<void> {
  await api_delete(`/admin/coupons/${id}/`);
  await refresh();
}

export async function toggleCoupon(id: string): Promise<Coupon> {
  const data = await api_post<ApiCoupon>(`/admin/coupons/${id}/toggle/`);
  await refresh();
  return mapCoupon(data);
}

// ─── Top Bar ──────────────────────────────────────────────────────────────────

export async function updateTopBar(
  input: TopBarSettingsInput,
): Promise<TopBarSettings> {
  const data = await api_put<ApiTopBar>("/admin/top-bar/", {
    is_visible: input.isVisible,
    text_fr: input.textFr,
    text_ar: input.textAr,
    link_url: input.linkUrl || "",
    link_text_fr: input.linkTextFr || "",
    link_text_ar: input.linkTextAr || "",
  });
  await refresh();
  return mapTopBar(data);
}

// ─── Featured Homepage ────────────────────────────────────────────────────────

export async function addFeaturedProduct(
  productId: string,
): Promise<FeaturedHomepageProductItem | FeaturedLimitError> {
  try {
    await api_post<ApiFeatured[]>("/admin/featured-homepage/add/", {
      product_id: Number(productId),
    });
  } catch (error) {
    if (error instanceof ApiError && typeof error.body === "object" && error.body !== null) {
      const detail =
        "detail" in error.body && typeof error.body.detail === "string"
          ? error.body.detail
          : "";
      const limit =
        "limit" in error.body && typeof error.body.limit === "number"
          ? error.body.limit
          : FEATURED_LIMIT;
      if (detail === "featured-limit-reached") {
        return {
          code: "featured-limit-reached",
          limit,
          featuredIds: snapshotCache.featured.map((f) => f.productId),
        };
      }
    }
    throw error;
  }
  await refresh();
  const item = snapshotCache.featured.find((entry) => entry.productId === productId);
  if (!item) {
    throw new Error("featured-sync-failed");
  }
  return item;
}

export async function updateFeaturedProduct(
  id: string,
  fields: Partial<Pick<FeaturedHomepageProduct, "order" | "isActive">>,
): Promise<FeaturedHomepageProductItem> {
  const body: Record<string, unknown> = {};
  if (fields.order !== undefined) body.order = fields.order;
  if (fields.isActive !== undefined) body.is_active = fields.isActive;
  await api_patch<ApiFeatured[]>(
    `/admin/featured-homepage/${id}/`,
    body,
  );
  await refresh();
  const item = snapshotCache.featured.find((entry) => entry.id === id);
  if (!item) {
    throw new Error("featured-sync-failed");
  }
  return item;
}

export async function removeFeaturedProduct(id: string): Promise<void> {
  await api_delete(`/admin/featured-homepage/${id}/`);
  await refresh();
}

export async function reorderFeaturedProducts(
  orderedIds: string[],
): Promise<void> {
  await api_post("/admin/featured-homepage/reorder/", {
    ordered_ids: orderedIds.map(Number),
  });
  await refresh();
}

// ─── Export aliases ──────────────────────────────────────────────────────────

export const createProductPromotion = createPromotion;
export const updateProductPromotion = updatePromotion;
export const deleteProductPromotion = deletePromotion;
export const toggleProductPromotion = togglePromotion;
export const removeHomepageFeaturedProduct = removeFeaturedProduct;
export const updateHomepageFeaturedProduct = updateFeaturedProduct;
export const updateTopBarSettings = updateTopBar;
export const getPromotionPreview = previewPromotion;

// ─── Wrapper functions ───────────────────────────────────────────────────────

export function addHomepageFeaturedProduct(
  productId: string,
  options?: { isActive?: boolean },
): Promise<FeaturedHomepageProductItem | FeaturedLimitError> {
  // Component calls with {isActive: true} but we ignore it since addFeaturedProduct
  // doesn't accept options - products are always added as active by default
  return addFeaturedProduct(productId);
}

export function reorderHomepageFeaturedProducts(
  items: Array<{ id: string; order: number }>,
): Promise<void> {
  // Component sends {id, order}[] but reorderFeaturedProducts expects string[]
  const orderedIds = items
    .sort((a, b) => a.order - b.order)
    .map((item) => item.id);
  return reorderFeaturedProducts(orderedIds);
}

export function getPromotionsStatsFromState(
  promotions: ProductPromotion[],
  coupons: Coupon[],
  topBar: TopBarSettings,
  featured: FeaturedHomepageProduct[],
): PromotionsStats {
  // Component passes individual arrays, but calculatePromotionsStats expects a snapshot
  const syntheticSnapshot: AdminPromotionsSnapshot = {
    version: 0,
    catalogProducts: [],
    promotions,
    coupons,
    topBar,
    featured: featured as FeaturedHomepageProductItem[],
  };
  return calculatePromotionsStats(syntheticSnapshot);
}

// ─── Pure functions ──────────────────────────────────────────────────────────

export function calculateDiscountedPrice(
  sellPrice: number,
  percentage: number,
): number {
  if (percentage <= 0) return sellPrice;
  return Math.round(sellPrice * (1 - percentage / 100));
}

export function isCouponUsable(coupon: Coupon): boolean {
  if (!coupon.isActive) return false;
  const effectiveLimit = coupon.singleUse ? 1 : coupon.usageLimit;
  if (effectiveLimit > 0 && coupon.usedCount >= effectiveLimit) {
    return false;
  }
  const now = new Date();
  const [fromYear, fromMonth, fromDay] = coupon.validFrom.split("-").map(Number);
  const [toYear, toMonth, toDay] = coupon.validTo.split("-").map(Number);
  const validFrom = new Date(fromYear, fromMonth - 1, fromDay);
  validFrom.setHours(0, 0, 0, 0);
  const validTo = new Date(toYear, toMonth - 1, toDay);
  validTo.setHours(23, 59, 59, 999);
  return now >= validFrom && now <= validTo;
}

export function calculateProfitPreview(input: {
  buyPrice: number;
  sellPrice: number;
  percentage?: number;
  salePrice?: number;
}): {
  discountedPrice: number;
  profitBefore: number;
  profitAfter: number;
  marginBefore: number;
  marginAfter: number;
} {
  const { buyPrice, sellPrice, percentage, salePrice } = input;
  const profitBefore = sellPrice - buyPrice;
  const marginBefore = sellPrice > 0 ? Math.round((profitBefore / sellPrice) * 100) : 0;

  // Use salePrice if provided, otherwise calculate from percentage
  const discountedPrice = salePrice ?? (percentage ? calculateDiscountedPrice(sellPrice, percentage) : sellPrice);
  const profitAfter = discountedPrice - buyPrice;
  const marginAfter = discountedPrice > 0 ? Math.round((profitAfter / discountedPrice) * 100) : 0;

  return {
    discountedPrice,
    profitBefore,
    profitAfter,
    marginBefore,
    marginAfter,
  };
}
