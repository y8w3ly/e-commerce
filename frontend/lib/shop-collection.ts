import { api_get } from "@/lib/api-client";

export const shopCollectionPageSize = 12;

export type ShopCollectionPriceFilter =
  | "under-8000"
  | "8000-12000"
  | "over-12000";

export interface ShopCollectionColor {
  nameFr: string;
  nameAr: string;
  hex?: string;
  image: string;
}

export interface ShopCollectionVariant {
  id: string;
  productId: string;
  colorFr: string;
  colorAr: string;
  colorHex?: string;
  size: string;
  inStock: boolean;
  stockQty: number;
  image: string;
  price: number;
  compareAtPrice?: number;
}

export interface ShopCollectionProduct {
  id: string;
  slug: string;
  nameFr: string;
  categorySlug: string;
  categoryNameFr: string;
  categoryNameAr: string;
  defaultColorFr: string;
  basePrice: number;
  salePrice?: number;
  isOnSale: boolean;
  images: string[];
  colors: ShopCollectionColor[];
  sizes: string[];
  variants: ShopCollectionVariant[];
  featured: boolean;
  fullyOutOfStock: boolean;
  saleLabelFr?: string;
  saleLabelAr?: string;
}

export interface ShopCollectionFilterOption {
  value: string;
  labelFr: string;
  labelAr: string;
  hex?: string;
}

export interface ShopCollectionFilters {
  categories: ShopCollectionFilterOption[];
  sizes: ShopCollectionFilterOption[];
  colors: ShopCollectionFilterOption[];
}

export interface ShopCollectionQuery {
  page: number;
  pageSize: number;
  categories: string[];
  sizes: string[];
  colors: string[];
  price?: ShopCollectionPriceFilter;
  onSale: boolean;
}

export interface ShopCollectionContext {
  lockedCategorySlug?: string;
  includeCategoryFilter?: boolean;
}

export interface PaginatedShopCollectionResponse {
  items: ShopCollectionProduct[];
  page: number;
  pageSize: number;
  totalItems: number;
  totalPages: number;
  filters: ShopCollectionFilters;
}

// ─── API types ────────────────────────────────────────────────────────────────

type ApiVariant = {
  id: string;
  color_fr: string;
  color_ar: string;
  size: string;
  price: number;
  compareAtPrice?: number;
  stockQuantity: number;
  available: boolean;
};

type ApiProduct = {
  id: string;
  slug: string;
  name_fr: string;
  name_ar: string;
  category: string;
  category_slug: string;
  sell_price: number;
  sale_price?: number;
  sale_percent?: number;
  is_new: boolean;
  is_featured: boolean;
  promotion_label_fr?: string;
  promotion_label_ar?: string;
  primary_image: string;
  color_images?: Record<string, string[]>;
  variants: ApiVariant[];
};

type ApiCategory = {
  id: number;
  slug: string;
  name_fr: string;
  name_ar: string;
};

type ApiSize = {
  id: number;
  label: string;
  label_fr: string;
  label_ar: string;
  sort_order: number;
};

type ApiColor = {
  id: number;
  slug: string;
  name_fr: string;
  name_ar: string;
  hex: string;
  sort_order: number;
};

// ─── Filter cache ─────────────────────────────────────────────────────────────

let cachedFilters: ShopCollectionFilters | null = null;
let hexByColorFr: Record<string, string> = {};
let filterLoadPromise: Promise<ShopCollectionFilters> | null = null;

async function loadFilters(): Promise<ShopCollectionFilters> {
  if (cachedFilters) return cachedFilters;
  if (filterLoadPromise) return filterLoadPromise;

  filterLoadPromise = (async () => {
    try {
      const [cats, sizes, colors] = await Promise.all([
        api_get<ApiCategory[]>("/storefront/categories/"),
        api_get<ApiSize[]>("/storefront/catalog-sizes/"),
        api_get<ApiColor[]>("/storefront/catalog-colors/"),
      ]);

      hexByColorFr = {};
      for (const c of colors) {
        hexByColorFr[c.name_fr] = c.hex;
      }

      cachedFilters = {
        categories: cats.map((c) => ({
          value: c.slug,
          labelFr: c.name_fr,
          labelAr: c.name_ar,
        })),
        sizes: sizes
          .slice()
          .sort((a, b) => a.sort_order - b.sort_order)
          .map((s) => ({
            value: s.label,
            labelFr: s.label_fr || s.label,
            labelAr: s.label_ar || s.label,
          })),
        colors: colors
          .slice()
          .sort((a, b) => a.sort_order - b.sort_order)
          .map((c) => ({
            value: c.slug,
            labelFr: c.name_fr,
            labelAr: c.name_ar,
            hex: c.hex,
          })),
      };
      return cachedFilters;
    } catch {
      cachedFilters = { categories: [], sizes: [], colors: [] };
      return cachedFilters;
    }
  })();

  return filterLoadPromise;
}

// ─── Mapping ──────────────────────────────────────────────────────────────────

function mapApiProduct(p: ApiProduct): ShopCollectionProduct {
  const colorMap = new Map<string, ShopCollectionColor>();
  for (const v of p.variants) {
    if (!colorMap.has(v.color_fr)) {
      const colorImage = p.color_images?.[v.color_fr]?.[0] || p.primary_image || "/logo.svg";
      colorMap.set(v.color_fr, {
        nameFr: v.color_fr,
        nameAr: v.color_ar,
        hex: hexByColorFr[v.color_fr],
        image: colorImage,
      });
    }
  }

  const colors = Array.from(colorMap.values());
  const variants: ShopCollectionVariant[] = p.variants.map((v) => ({
    id: v.id,
    productId: String(p.id),
    colorFr: v.color_fr,
    colorAr: v.color_ar,
    colorHex: hexByColorFr[v.color_fr],
    size: v.size,
    inStock: v.available,
    stockQty: v.stockQuantity,
    image: colorMap.get(v.color_fr)?.image ?? "/logo.svg",
    price: v.price,
    compareAtPrice: v.compareAtPrice,
  }));

  const firstVariant = variants.find((v) => v.inStock) ?? variants[0];
  const hasCompareAt =
    firstVariant?.compareAtPrice != null &&
    firstVariant.compareAtPrice > firstVariant.price;
  const basePrice = hasCompareAt
    ? (firstVariant?.compareAtPrice ?? firstVariant?.price ?? 0)
    : (firstVariant?.price ?? p.sell_price);
  const salePrice = hasCompareAt ? firstVariant?.price : undefined;
  const isOnSale = variants.some(
    (v) => v.compareAtPrice != null && v.compareAtPrice > v.price,
  );

  return {
    id: String(p.id),
    slug: p.slug,
    nameFr: p.name_fr,
    categorySlug: p.category_slug,
    categoryNameFr: p.category,
    categoryNameAr: p.category,
    defaultColorFr: colors[0]?.nameFr ?? "",
    basePrice,
    salePrice,
    isOnSale,
    images: colors.map((c) => c.image),
    colors,
    sizes: [...new Set(variants.map((v) => v.size))],
    variants,
    featured: p.is_featured,
    fullyOutOfStock: variants.every((v) => !v.inStock),
    saleLabelFr: isOnSale ? p.promotion_label_fr || undefined : undefined,
    saleLabelAr: isOnSale ? p.promotion_label_ar || undefined : undefined,
  };
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function toArray(value: string | string[] | undefined) {
  if (Array.isArray(value)) return value.filter(Boolean);
  if (!value) return [];
  return [value];
}

function parsePositiveInteger(
  value: string | string[] | undefined,
  fallback: number,
) {
  const candidate = Number.parseInt(
    Array.isArray(value) ? (value[0] ?? "") : (value ?? ""),
    10,
  );
  return Number.isFinite(candidate) && candidate > 0 ? candidate : fallback;
}

export function parseShopCollectionSearchParams(
  searchParams: Record<string, string | string[] | undefined>,
): ShopCollectionQuery {
  const priceValue = Array.isArray(searchParams.price)
    ? searchParams.price[0]
    : searchParams.price;
  const price =
    priceValue === "under-8000" ||
    priceValue === "8000-12000" ||
    priceValue === "over-12000"
      ? priceValue
      : undefined;
  return {
    page: parsePositiveInteger(searchParams.page, 1),
    pageSize: shopCollectionPageSize,
    categories: toArray(searchParams.category),
    sizes: toArray(searchParams.size),
    colors: toArray(searchParams.color),
    price,
    onSale: searchParams.sale === "1" || searchParams.sale === "true",
  };
}

export function parseShopCollectionURLSearchParams(
  searchParams: Pick<URLSearchParams, "get" | "getAll">,
): ShopCollectionQuery {
  const priceValue = searchParams.get("price");
  const price =
    priceValue === "under-8000" ||
    priceValue === "8000-12000" ||
    priceValue === "over-12000"
      ? priceValue
      : undefined;
  return {
    page: parsePositiveInteger(searchParams.get("page") ?? undefined, 1),
    pageSize: shopCollectionPageSize,
    categories: searchParams.getAll("category"),
    sizes: searchParams.getAll("size"),
    colors: searchParams.getAll("color"),
    price,
    onSale:
      searchParams.get("sale") === "1" || searchParams.get("sale") === "true",
  };
}

// ─── Main function ────────────────────────────────────────────────────────────

export async function getShopCollection(
  query: ShopCollectionQuery,
  context: ShopCollectionContext = {},
): Promise<PaginatedShopCollectionResponse> {
  const filters = await loadFilters();

  const params = new URLSearchParams();

  const categorySlug =
    context.lockedCategorySlug ?? query.categories[0] ?? null;
  if (categorySlug) params.set("category", categorySlug);

  if (query.sizes.length) params.set("sizes", query.sizes.join(","));
  if (query.colors.length) params.set("colors", query.colors.join(","));
  if (query.onSale) params.set("sale", "true");

  if (query.price === "under-8000") {
    params.set("maxPrice", "7999");
  } else if (query.price === "8000-12000") {
    params.set("minPrice", "8000");
    params.set("maxPrice", "12000");
  } else if (query.price === "over-12000") {
    params.set("minPrice", "12001");
  }

  params.set("page", String(query.page));
  params.set("page_size", String(query.pageSize));

  const data = await api_get<{ count: number; results: ApiProduct[] }>(
    `/storefront/products/?${params.toString()}`,
  );

  const totalItems = data.count;
  const totalPages = Math.max(1, Math.ceil(totalItems / query.pageSize));
  const items = data.results.map(mapApiProduct);

  const responseFilters: ShopCollectionFilters = {
    categories:
      context.includeCategoryFilter === false ? [] : filters.categories,
    sizes: filters.sizes,
    colors: filters.colors,
  };

  return {
    items,
    page: query.page,
    pageSize: query.pageSize,
    totalItems,
    totalPages,
    filters: responseFilters,
  };
}
