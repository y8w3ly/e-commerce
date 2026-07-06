import { api_get, api_post, api_patch, api_delete } from "@/lib/api-client";
import { slugify } from "@/lib/utils";

const FEATURED_LIMIT = 4;
const LOW_STOCK_THRESHOLD = 3;

export type ProductStatus = "draft" | "published" | "archived";
export type ProductCategory =
  | "Hauts"
  | "Pantalons"
  | "Jupes"
  | "Robes et Combinaisons"
  | "Vestes et Manteaux"
  | "Ensembles";
export type ProductStockFilter =
  | "all"
  | "in_stock"
  | "low_stock"
  | "out_of_stock";
export type ProductFeaturedFilter = "all" | "featured" | "not_featured";
export type ProductSaleFilter = "all" | "on_sale" | "not_on_sale";

export type GlobalColor = {
  id: string;
  nameFr: string;
  nameAr: string;
  hex: string;
  isActive: boolean;
};

export type GlobalSize = {
  id: string;
  label: string;
  labelFr: string;
  labelAr: string;
  group: "alpha" | "numeric" | "intimates";
  isActive: boolean;
};

export type ProductColorImage = {
  id: string;
  colorId: string;
  image: string;
  order: number;
  isPrimary: boolean;
  file?: File;
};

export type ProductVariant = {
  id: string;
  productId: string;
  colorId: string;
  colorNameFr: string;
  size: string;
  sku?: string;
  stockQty: number;
  isActive: boolean;
};

export type Product = {
  id: string;
  nameFr: string;
  slug: string;
  category: ProductCategory;
  shortDescriptionFr?: string;
  longDescriptionFr?: string;
  buyPrice: number;
  sellPrice: number;
  salePrice?: number;
  salePercent?: number;
  isFeatured: boolean;
  status: ProductStatus;
  colorIds: string[];
  sizes: string[];
  colorImages: ProductColorImage[];
  variants: ProductVariant[];
  createdAt: string;
  updatedAt: string;
};

export type ProductStats = {
  totalProducts: number;
  publishedProducts: number;
  draftProducts: number;
  lowStockVariants: number;
  saleProducts: number;
  featuredProducts: number;
};

export type ProductStockSummary = {
  totalStock: number;
  activeVariants: number;
  lowStockVariants: number;
  outOfStockVariants: number;
  state: Exclude<ProductStockFilter, "all">;
};

export type ProductStockBreakdownGroup = {
  colorNameFr: string;
  variants: Array<Pick<ProductVariant, "size" | "stockQty" | "isActive">>;
};

export type ProfitPreview = {
  profitUnit: number;
  profitWithPromo: number;
  marginPercent: number;
  marginWithPromoPercent: number;
};

export type ProductDraftValidationError = {
  message: string;
};

export type ProductFilters = {
  query: string;
  category: "all" | ProductCategory;
  status: "all" | ProductStatus;
  featured: ProductFeaturedFilter;
  sale: ProductSaleFilter;
  stock: ProductStockFilter;
};

export type ProductDraftInput = {
  nameFr: string;
  slug: string;
  category: ProductCategory;
  shortDescriptionFr?: string;
  longDescriptionFr?: string;
  buyPrice: number;
  sellPrice: number;
  salePrice?: number;
  salePercent?: number;
  isFeatured: boolean;
  status: ProductStatus;
  colorIds: string[];
  sizes: string[];
  colorImages: ProductColorImage[];
  variants: ProductVariant[];
};

export type ProductUpsertInput = ProductDraftInput;
export type GlobalColorInput = Omit<GlobalColor, "id">;
export type GlobalSizeInput = Omit<GlobalSize, "id">;

export type FeaturedLimitError = {
  code: "featured-limit-reached";
  featuredIds: string[];
  limit: number;
};

type Snapshot = {
  version: number;
  colors: GlobalColor[];
  sizes: GlobalSize[];
  products: Product[];
};

export const emptyProductFilters: ProductFilters = {
  query: "",
  category: "all",
  status: "all",
  featured: "all",
  sale: "all",
  stock: "all",
};

export const productCategoryOptions: ProductCategory[] = [
  "Hauts",
  "Pantalons",
  "Jupes",
  "Robes et Combinaisons",
  "Vestes et Manteaux",
  "Ensembles",
];

// Module-level lookup caches
let categoryIdByName: Record<string, number> = {};
let sizeIdByLabel: Record<string, number> = {};

// ─── Snapshot / subscribe ────────────────────────────────────────────────────

let snapshotCache: Snapshot = { version: 0, colors: [], sizes: [], products: [] };
const listeners = new Set<() => void>();
let initialized = false;
let loading = false;

function emit() {
  listeners.forEach((l) => l());
}

type ApiProduct = {
  id?: number;
  slug: string;
  name_fr: string;
  category?: number;
  category_name?: string;
  short_description_fr?: string;
  buy_price: number;
  sell_price: number;
  sale_price?: number;
  sale_percent?: number;
  is_featured: boolean;
  status: string;
  color_ids?: number[];
  sizes?: string[];
  color_images?: Array<{ id: number; color_id: number; color_name_fr: string; image: string; order: number; is_primary: boolean }>;
  variants?: Array<{ id: number; color_id: number; color_name_fr: string; size_label: string; sku: string; stock_qty: number; is_active: boolean }>;
  created_at?: string;
  updated_at?: string;
};

function mapProduct(p: ApiProduct): Product {
  const colorImages = Array.isArray(p.color_images) ? p.color_images : [];
  const variants = Array.isArray(p.variants) ? p.variants : [];
  return {
    id: String(p.id ?? p.slug ?? ""),
    slug: p.slug,
    nameFr: p.name_fr,
    category: (p.category_name || "Hauts") as ProductCategory,
    shortDescriptionFr: p.short_description_fr || undefined,
    buyPrice: p.buy_price,
    sellPrice: p.sell_price,
    salePrice: p.sale_price || undefined,
    salePercent: p.sale_percent || undefined,
    isFeatured: p.is_featured,
    status: p.status as ProductStatus,
    colorIds: (p.color_ids ?? []).map(String),
    sizes: p.sizes ?? [],
    colorImages: colorImages.map((ci) => ({
      id: String(ci.id),
      colorId: String(ci.color_id),
      image: ci.image,
      order: ci.order,
      isPrimary: ci.is_primary,
      file: undefined,
    })),
    variants: variants.map((v) => ({
      id: String(v.id),
      productId: String(p.id ?? p.slug ?? ""),
      colorId: String(v.color_id),
      colorNameFr: v.color_name_fr,
      size: v.size_label,
      sku: v.sku || undefined,
      stockQty: v.stock_qty,
      isActive: v.is_active,
    })),
    createdAt: p.created_at ?? "",
    updatedAt: p.updated_at ?? "",
  };
}

function mapColor(c: { id: number; name_fr: string; name_ar: string; hex: string; active: boolean }): GlobalColor {
  return {
    id: String(c.id),
    nameFr: c.name_fr,
    nameAr: c.name_ar,
    hex: c.hex,
    isActive: c.active,
  };
}

function mapSize(s: {
  id: number;
  label: string;
  label_fr: string;
  label_ar: string;
  group: "alpha" | "numeric" | "intimates";
  active: boolean;
}): GlobalSize {
  return {
    id: String(s.id),
    label: s.label,
    labelFr: s.label_fr,
    labelAr: s.label_ar,
    group: s.group,
    isActive: s.active,
  };
}

async function loadLookups() {
  try {
    const [categories, sizes] = await Promise.all([
      api_get<Array<{ id: number; slug: string; name_fr: string }>>("/storefront/categories/"),
      api_get<Array<{ id: number; label: string; label_fr: string }>>("/admin/sizes/"),
    ]);
    categoryIdByName = {};
    for (const cat of categories) {
      categoryIdByName[cat.name_fr] = cat.id;
    }
    sizeIdByLabel = {};
    for (const size of sizes) {
      sizeIdByLabel[size.label] = size.id;
      if (size.label_fr) sizeIdByLabel[size.label_fr] = size.id;
    }
  } catch {
    // use empty lookups
  }
}

async function refresh() {
  if (loading) return;
  loading = true;
  try {
    await loadLookups();
    const [productsData, colorsData, sizesData] = await Promise.all([
      api_get<{ results: ApiProduct[]; count: number }>("/admin/products/?page_size=200"),
      api_get<Array<{ id: number; name_fr: string; name_ar: string; hex: string; active: boolean }>>("/admin/colors/"),
      api_get<
        Array<{
          id: number;
          label: string;
          label_fr: string;
          label_ar: string;
          group: "alpha" | "numeric" | "intimates";
          active: boolean;
        }>
      >("/admin/sizes/"),
    ]);
    snapshotCache = {
      version: snapshotCache.version + 1,
      colors: colorsData.map(mapColor),
      sizes: sizesData.map(mapSize),
      products: productsData.results.map(mapProduct),
    };
    initialized = true;
    emit();
  } catch {
    initialized = true;
  } finally {
    loading = false;
  }
}

export function subscribeAdminProducts(listener: () => void) {
  listeners.add(listener);
  if (!initialized) refresh();
  return () => listeners.delete(listener);
}

export function getAdminProductsSnapshot(): Snapshot {
  if (!initialized) refresh();
  return snapshotCache;
}

export function getGlobalColors() {
  return snapshotCache.colors;
}

export function getGlobalSizes() {
  return snapshotCache.sizes;
}

export function getActiveColors(colors: GlobalColor[]) {
  return colors.filter((c) => c.isActive);
}

export function resetAdminProductsMockState() {
  initialized = false;
  loading = false;
  snapshotCache = { version: 0, colors: [], sizes: [], products: [] };
  emit();
}

// ─── Pure helpers ────────────────────────────────────────────────────────────

export function calculateProductStats(products: Product[]): ProductStats {
  return {
    totalProducts: products.length,
    publishedProducts: products.filter((p) => p.status === "published").length,
    draftProducts: products.filter((p) => p.status === "draft").length,
    lowStockVariants: products.reduce(
      (sum, p) =>
        sum +
        p.variants.filter(
          (v) =>
            v.isActive && v.stockQty > 0 && v.stockQty <= LOW_STOCK_THRESHOLD,
        ).length,
      0,
    ),
    saleProducts: products.filter(
      (p) =>
        typeof p.salePrice === "number" &&
        p.salePrice > 0 &&
        p.salePrice < p.sellPrice,
    ).length,
    featuredProducts: products.filter((p) => p.isFeatured).length,
  };
}

export function getProductStockSummary(
  product: Product,
): ProductStockSummary {
  const activeVariants = product.variants.filter((v) => v.isActive);
  const totalStock = activeVariants.reduce((sum, v) => sum + v.stockQty, 0);
  const outOfStockVariants = activeVariants.filter(
    (v) => v.stockQty === 0,
  ).length;
  const lowStockVariants = activeVariants.filter(
    (v) => v.stockQty > 0 && v.stockQty <= LOW_STOCK_THRESHOLD,
  ).length;
  const inStockVariants = activeVariants.filter(
    (v) => v.stockQty > LOW_STOCK_THRESHOLD,
  ).length;

  let state: Exclude<ProductStockFilter, "all">;
  if (outOfStockVariants === activeVariants.length) {
    state = "out_of_stock";
  } else if (lowStockVariants > 0 && inStockVariants === 0) {
    state = "low_stock";
  } else {
    state = "in_stock";
  }

  return { totalStock, activeVariants: activeVariants.length, lowStockVariants, outOfStockVariants, state };
}

export function getProductStockBreakdown(
  product: Product,
): ProductStockBreakdownGroup[] {
  const groups = new Map<string, ProductStockBreakdownGroup>();

  for (const variant of product.variants) {
    const group = groups.get(variant.colorNameFr);
    const entry = {
      size: variant.size,
      stockQty: variant.stockQty,
      isActive: variant.isActive,
    };

    if (group) {
      group.variants.push(entry);
      continue;
    }

    groups.set(variant.colorNameFr, {
      colorNameFr: variant.colorNameFr,
      variants: [entry],
    });
  }

  return Array.from(groups.values());
}

export function calculateProfitPreview(
  buyPrice: number,
  sellPrice: number,
  salePrice?: number,
  salePercent?: number,
): ProfitPreview {
  const profitUnit = sellPrice - buyPrice;
  const promoPrice =
    typeof salePrice === "number" && salePrice > 0
      ? salePrice
      : salePercent && salePercent > 0
        ? Math.round(sellPrice * (1 - salePercent / 100))
        : sellPrice;
  const profitWithPromo = promoPrice - buyPrice;

  return {
    profitUnit,
    profitWithPromo,
    marginPercent: sellPrice > 0 ? Math.round((profitUnit / sellPrice) * 100) : 0,
    marginWithPromoPercent:
      promoPrice > 0 ? Math.round((profitWithPromo / promoPrice) * 100) : 0,
  };
}

export function filterProducts(
  products: Product[],
  filters: ProductFilters,
): Product[] {
  const q = filters.query.trim().toLowerCase();
  return products.filter((p) => {
    if (q && !p.nameFr.toLowerCase().includes(q) && !p.slug.includes(q)) {
      return false;
    }
    if (filters.category !== "all" && p.category !== filters.category) {
      return false;
    }
    if (filters.status !== "all" && p.status !== filters.status) {
      return false;
    }
    if (filters.featured === "featured" && !p.isFeatured) return false;
    if (filters.featured === "not_featured" && p.isFeatured) return false;
    if (
      filters.sale === "on_sale" &&
      !(
        typeof p.salePrice === "number" &&
        p.salePrice > 0 &&
        p.salePrice < p.sellPrice
      )
    ) {
      return false;
    }
    if (filters.sale === "not_on_sale") {
      const onSale =
        typeof p.salePrice === "number" &&
        p.salePrice > 0 &&
        p.salePrice < p.sellPrice;
      if (onSale) return false;
    }
    if (filters.stock !== "all") {
      const summary = getProductStockSummary(p);
      if (summary.state !== filters.stock) return false;
    }
    return true;
  });
}

export function createEmptyProductDraft(): ProductDraftInput {
  return {
    nameFr: "",
    slug: "",
    category: "Hauts",
    shortDescriptionFr: "",
    longDescriptionFr: "",
    buyPrice: 0,
    sellPrice: 0,
    salePrice: undefined,
    salePercent: undefined,
    isFeatured: false,
    status: "draft",
    colorIds: [],
    sizes: [],
    colorImages: [],
    variants: [],
  };
}

export function validateProductDraft(
  input: ProductDraftInput,
  colors: GlobalColor[] = [],
): ProductDraftValidationError[] {
  const errors: ProductDraftValidationError[] = [];

  if (!input.nameFr.trim()) {
    errors.push({ message: "Nom requis." });
  }
  if (!input.category) {
    errors.push({ message: "Catégorie requise." });
  }
  if (input.buyPrice <= 0 || input.sellPrice <= 0) {
    errors.push({ message: "Prix invalides." });
  }
  if (input.colorIds.length === 0) {
    errors.push({ message: "Sélectionnez au moins une couleur." });
  }

  const missingImageColors = input.colorIds.filter(
    (colorId) =>
      !input.colorImages.some(
        (ci) => ci.colorId === colorId && (ci.file || ci.image),
      ),
  );
  if (missingImageColors.length > 0) {
    const missingNames = missingImageColors.map(
      (colorId) =>
        colors.find((color) => color.id === colorId)?.nameFr ?? colorId,
    );
    errors.push({
      message: `Ajoutez au moins une image pour: ${missingNames.join(", ")}.`,
    });
  }

  return errors;
}

export function generateVariantsFromSelections(
  productId: string,
  colorIds: string[],
  sizeLabels: string[],
  colors: GlobalColor[],
  sellPrice: number,
  existingVariants: ProductVariant[] = [],
): ProductVariant[] {
  const result: ProductVariant[] = [];
  const existingMap = new Map(
    existingVariants.map((v) => [`${v.colorId}-${v.size}`, v]),
  );
  for (const colorId of colorIds) {
    const color = colors.find((c) => c.id === colorId);
    if (!color) continue;
    for (const size of sizeLabels) {
      const key = `${colorId}-${size}`;
      const existing = existingMap.get(key);
      result.push(
        existing ?? {
          id: `new-${colorId}-${size}`,
          productId,
          colorId,
          colorNameFr: color.nameFr,
          size,
          sku: "",
          stockQty: 0,
          isActive: true,
        },
      );
    }
  }
  return result;
}

// ─── Write helpers ────────────────────────────────────────────────────────────

function buildWriteBody(input: ProductDraftInput) {
  const catId = categoryIdByName[input.category] ?? 1;
  const body = new FormData();
  const colorImagesData: Array<{
    id?: number;
    color_id: number;
    order: number;
    is_primary: boolean;
    image_file_key?: string;
  }> = [];

  body.append("slug", input.slug || slugify(input.nameFr));
  body.append("category", String(catId));
  body.append("name_fr", input.nameFr);
  body.append("buy_price", String(input.buyPrice));
  body.append("sell_price", String(input.sellPrice));
  body.append(
    "sale_price",
    input.salePrice !== undefined ? String(input.salePrice) : "",
  );
  body.append(
    "sale_percent",
    input.salePercent !== undefined ? String(input.salePercent) : "",
  );
  body.append("is_featured", String(input.isFeatured));
  body.append("status", input.status);
  body.append("short_description_fr", input.shortDescriptionFr ?? "");
  body.append("color_ids", JSON.stringify(input.colorIds.map(Number)));
  body.append(
    "variants_data",
    JSON.stringify(
      input.variants.map((v) => ({
        color_id: Number(v.colorId),
        size_id: sizeIdByLabel[v.size] ?? 0,
        sku: v.sku ?? "",
        stock_qty: v.stockQty,
        is_active: v.isActive,
        price:
          input.salePrice && input.salePrice < input.sellPrice
            ? input.salePrice
            : input.sellPrice,
      })),
    ),
  );

  input.colorImages.forEach((ci, index) => {
    const hasPersistedImage =
      !ci.file && !ci.id.startsWith("new-") && Boolean(ci.image);
    if (!ci.file && !hasPersistedImage) {
      return;
    }

    const entry: {
      id?: number;
      color_id: number;
      order: number;
      is_primary: boolean;
      image_file_key?: string;
    } = {
      color_id: Number(ci.colorId),
      order: ci.order,
      is_primary: ci.isPrimary,
    };

    if (!ci.id.startsWith("new-")) {
      entry.id = Number(ci.id);
    }

    if (ci.file) {
      const fileKey = `color_image_file_${index}`;
      body.append(fileKey, ci.file);
      entry.image_file_key = fileKey;
    }

    colorImagesData.push(entry);
  });

  body.append("color_images_data", JSON.stringify(colorImagesData));
  return body;
}

// ─── CRUD ─────────────────────────────────────────────────────────────────────

export async function createProduct(input: ProductDraftInput): Promise<Product> {
  await loadLookups();
  const validationErrors = validateProductDraft(input, snapshotCache.colors);
  if (validationErrors.length > 0) {
    throw new Error(validationErrors[0].message);
  }
  await api_post("/admin/products/", buildWriteBody(input));
  await refresh();
  const savedSlug = input.slug || slugify(input.nameFr);
  const created = snapshotCache.products.find((product) => product.slug === savedSlug);
  if (created) return created;
  throw new Error("Le produit a ete cree mais n'a pas pu etre rechargé.");
}

export async function updateProduct(id: string, input: ProductDraftInput): Promise<Product> {
  await loadLookups();
  const validationErrors = validateProductDraft(input, snapshotCache.colors);
  if (validationErrors.length > 0) {
    throw new Error(validationErrors[0].message);
  }
  await api_patch(`/admin/products/${id}/`, buildWriteBody(input));
  await refresh();
  const updated = snapshotCache.products.find((product) => product.id === id)
    ?? snapshotCache.products.find((product) => product.slug === (input.slug || slugify(input.nameFr)));
  if (updated) return updated;
  throw new Error("Le produit a ete mis a jour mais n'a pas pu etre rechargé.");
}

export async function deleteProduct(id: string): Promise<void> {
  await api_delete(`/admin/products/${id}/`);
  await refresh();
}

export async function duplicateProduct(id: string): Promise<Product> {
  const data = await api_post<ApiProduct>(`/admin/products/${id}/duplicate/`);
  await refresh();
  return mapProduct(data);
}

export async function toggleProductPublished(id: string): Promise<Product> {
  const data = await api_post<ApiProduct>(`/admin/products/${id}/toggle-status/`);
  await refresh();
  return mapProduct(data);
}

export async function archiveProduct(id: string): Promise<Product> {
  const data = await api_patch<ApiProduct>(`/admin/products/${id}/`, { status: "archived" });
  await refresh();
  return mapProduct(data);
}

export async function toggleProductFeatured(id: string): Promise<Product | FeaturedLimitError> {
  const product = snapshotCache.products.find((p) => p.id === id);
  if (product && !product.isFeatured) {
    const featuredIds = snapshotCache.products
      .filter((p) => p.isFeatured)
      .map((p) => p.id);
    if (featuredIds.length >= FEATURED_LIMIT) {
      return { code: "featured-limit-reached", featuredIds, limit: FEATURED_LIMIT };
    }
  }
  const data = await api_post<ApiProduct>(`/admin/products/${id}/toggle-featured/`);
  await refresh();
  return mapProduct(data);
}

// ─── Color CRUD ───────────────────────────────────────────────────────────────

export async function createGlobalColor(input: GlobalColorInput): Promise<GlobalColor> {
  const data = await api_post<{ id: number; name_fr: string; name_ar: string; hex: string; active: boolean }>(
    "/admin/colors/",
    { name_fr: input.nameFr, name_ar: input.nameAr, hex: input.hex, active: input.isActive },
  );
  await refresh();
  return mapColor(data);
}

export async function updateGlobalColor(id: string, input: GlobalColorInput): Promise<GlobalColor> {
  const data = await api_patch<{ id: number; name_fr: string; name_ar: string; hex: string; active: boolean }>(
    `/admin/colors/${id}/`,
    { name_fr: input.nameFr, name_ar: input.nameAr, hex: input.hex, active: input.isActive },
  );
  await refresh();
  return mapColor(data);
}

export async function deleteGlobalColor(id: string): Promise<void> {
  await api_delete(`/admin/colors/${id}/`);
  await refresh();
}

export async function toggleGlobalColor(id: string): Promise<GlobalColor> {
  const data = await api_post<{ id: number; name_fr: string; name_ar: string; hex: string; active: boolean }>(
    `/admin/colors/${id}/toggle/`,
  );
  await refresh();
  return mapColor(data);
}

// ─── Size CRUD ────────────────────────────────────────────────────────────────

export async function createGlobalSize(input: GlobalSizeInput): Promise<GlobalSize> {
  const data = await api_post<{
    id: number;
    label: string;
    label_fr: string;
    label_ar: string;
    group: "alpha" | "numeric" | "intimates";
    active: boolean;
  }>("/admin/sizes/", {
    label: input.label,
    label_fr: input.labelFr,
    label_ar: input.labelAr,
    group: input.group,
    active: input.isActive,
  });
  await refresh();
  return mapSize(data);
}

export async function updateGlobalSize(id: string, input: GlobalSizeInput): Promise<GlobalSize> {
  const data = await api_patch<{
    id: number;
    label: string;
    label_fr: string;
    label_ar: string;
    group: "alpha" | "numeric" | "intimates";
    active: boolean;
  }>(`/admin/sizes/${id}/`, {
    label: input.label,
    label_fr: input.labelFr,
    label_ar: input.labelAr,
    group: input.group,
    active: input.isActive,
  });
  await refresh();
  return mapSize(data);
}

export async function deleteGlobalSize(id: string): Promise<void> {
  await api_delete(`/admin/sizes/${id}/`);
  await refresh();
}

export async function toggleGlobalSize(id: string): Promise<GlobalSize> {
  const data = await api_post<{
    id: number;
    label: string;
    label_fr: string;
    label_ar: string;
    group: "alpha" | "numeric" | "intimates";
    active: boolean;
  }>(`/admin/sizes/${id}/toggle/`);
  await refresh();
  return mapSize(data);
}
