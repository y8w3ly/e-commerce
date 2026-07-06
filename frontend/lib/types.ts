export type Locale = 'fr' | 'ar';
export type Direction = 'ltr' | 'rtl';
export type ServiceType = 'ain_temouchent' | 'stop_desk' | 'home_delivery';
export type OrderStatus = 'Pending' | 'Confirmed' | 'Delivered' | 'Completed' | 'Returned' | 'Cancelled';
export type CouponType = 'percentage' | 'fixed';
export type PromotionType = 'product' | 'bulk';
export type AdjustmentReason = 'damage' | 'correction' | 'audit' | 'return' | 'in_store_reconciliation';
export type SalesChannel = 'online' | 'store' | 'admin_manual';

export interface LocalizedLabel {
  fr: string;
  ar: string;
}

export interface Category {
  id: string;
  slug: string;
  name_fr: string;
  name_ar: string;
  description_fr: string;
  description_ar: string;
  bannerTone: string;
  silhouette: ArtworkSilhouette;
  featured: boolean;
  visible: boolean;
}

export interface CatalogColor {
  id: string;
  name_fr: string;
  name_ar: string;
  hex: string;
  active: boolean;
  sortOrder: number;
}

export interface CatalogSize {
  id: string;
  label_fr: string;
  label_ar: string;
  group: 'alpha' | 'numeric' | 'intimates';
  active: boolean;
  sortOrder: number;
}

export type StorefrontSocialPlatform = 'facebook' | 'instagram' | 'tiktok';

export interface StorefrontSocialLink {
  platform: StorefrontSocialPlatform;
  href: string;
  handle: string;
}

export interface StorefrontContactContent {
  address: LocalizedLabel;
  phone: string;
  mapEmbedUrl: string;
  socialLinks: StorefrontSocialLink[];
}

export interface StorefrontFooterContent {
  agencyName: string;
  socialLinks: StorefrontSocialLink[];
}

export interface StorefrontPromotion {
  active: boolean;
  textFr: string;
  textAr: string;
  linkHref?: string;
  linkTextFr?: string;
  linkTextAr?: string;
}

export interface ProductArtwork {
  tone: string;
  accent: string;
  silhouette: ArtworkSilhouette;
}

export type ArtworkSilhouette =
  | 'blazer'
  | 'tee'
  | 'dress'
  | 'trouser'
  | 'skirt'
  | 'coat'
  | 'active'
  | 'intimates';

export interface ProductVariant {
  id: string;
  sku: string;
  color_fr: string;
  color_ar: string;
  size: string;
  price: number;
  compareAtPrice?: number;
  stockQuantity: number;
  // Merchandising/ops flag: a variant can exist in stock but still be intentionally unsellable.
  available: boolean;
}

export interface Review {
  id: string;
  author: string;
  rating: number;
  title_fr: string;
  title_ar: string;
  comment_fr: string;
  comment_ar: string;
  date: string;
}

export interface Product {
  id: string;
  slug: string;
  categoryId: string;
  name_fr: string;
  name_ar: string;
  short_description_fr: string;
  short_description_ar: string;
  description_fr: string;
  description_ar: string;
  material_fr: string;
  material_ar: string;
  care_fr: string;
  care_ar: string;
  fitNotes_fr: string;
  fitNotes_ar: string;
  story_fr: string;
  story_ar: string;
  tags_fr: string[];
  tags_ar: string[];
  images: ProductArtwork[];
  imageGalleryByColor?: Record<string, string[]>;
  variants: ProductVariant[];
  rating: number;
  reviewCount: number;
  featured: boolean;
  isNew: boolean;
  promotionLabel_fr?: string;
  promotionLabel_ar?: string;
}

export interface HomePageFeaturedProduct {
  product: Product;
  imageSrc: string;
}

export interface CartItem {
  productId: string;
  variantId: string;
  quantity: number;
}

export interface CartLine extends CartItem {
  product: Product;
  variant: ProductVariant;
}

export interface DeliveryService {
  id: string;
  name: LocalizedLabel;
  supportedTypes: ServiceType[];
  active: boolean;
}

export interface AinTemouchentCommuneRate {
  communeCode: string;
  communeName: LocalizedLabel;
  deliveryServiceId: string;
  price: number;
  active: boolean;
}

export interface StopdeskLocationRate {
  wilayaCode: string;
  wilayaName: LocalizedLabel;
  deliveryServiceId: string;
  stopdeskId: string;
  stopdeskName: LocalizedLabel;
  price: number;
  active: boolean;
}

export interface HomeDeliveryRate {
  wilayaCode: string;
  wilayaName: LocalizedLabel;
  deliveryServiceId: string;
  price: number;
  active: boolean;
}

export interface CheckoutConfig {
  deliveryServices: DeliveryService[];
  ainTemouchentCommunes: AinTemouchentCommuneRate[];
  stopdeskLocations: StopdeskLocationRate[];
  homeDeliveryRates: HomeDeliveryRate[];
}

export interface CheckoutCartItem {
  id: string;
  productId: string;
  nameFr: string;
  image: string;
  color: string;
  size: string;
  quantity: number;
  unitPrice: number;
}

export interface CheckoutSummary {
  subtotal: number;
  deliveryFee: number;
  discount: number;
  total: number;
}

export interface ShippingRate {
  wilayaCode: string;
  wilayaName_fr: string;
  wilayaName_ar: string;
  serviceType: ServiceType;
  customerPrice: number;
  operationalCost?: number;
  active: boolean;
}

export interface InventoryReceipt {
  id: string;
  productId: string;
  variantId: string;
  quantity: number;
  unitCost: number;
  receivedDate: string;
  supplierNote?: string;
}

export interface StockLedgerEntry {
  id: string;
  productId: string;
  variantId: string;
  movement: 'receipt' | 'reserve' | 'release' | 'deliver' | 'return' | 'adjustment';
  quantity: number;
  reason?: AdjustmentReason;
  date: string;
  note?: string;
}

export interface Coupon {
  id: string;
  code: string;
  type: CouponType;
  value: number;
  validFrom: string;
  validTo: string;
  usageLimit: number;
  active: boolean;
  singleUse: boolean;
  minimumOrderValue?: number;
}

export interface Promotion {
  id: string;
  name_fr: string;
  name_ar: string;
  type: PromotionType;
  discountPercentage?: number;
  discountValue?: number;
  active: boolean;
  startsAt: string;
  endsAt: string;
  productIds: string[];
}

export interface OrderItem {
  id: string;
  productId: string;
  variantId: string;
  quantity: number;
  sellingPrice: number;
  discountAllocation: number;
  costSnapshot: number;
}

export interface Order {
  id: string;
  reference: string;
  customerName: string;
  phone: string;
  wilayaCode: string;
  serviceType: ServiceType;
  addressLine?: string;
  stopDeskOffice?: string;
  notes?: string;
  status: OrderStatus;
  channel: SalesChannel;
  createdAt: string;
  subtotal: number;
  shippingFee: number;
  discount: number;
  total: number;
  items: OrderItem[];
}

export interface AnalyticsKPI {
  label: LocalizedLabel;
  value: string;
  helper: LocalizedLabel;
}

export interface AnalyticsSeriesPoint {
  label: string;
  value: number;
}

export interface AnalyticsOverview {
  kpis: AnalyticsKPI[];
  salesTrend: AnalyticsSeriesPoint[];
  topCategories: AnalyticsSeriesPoint[];
  orderMix: AnalyticsSeriesPoint[];
  topProducts: AnalyticsSeriesPoint[];
}

export interface ProductQuery {
  categorySlug?: string;
  query?: string;
  sizes?: string[];
  colors?: string[];
  materials?: string[];
  sort?: 'featured' | 'price-asc' | 'price-desc' | 'newest';
  minPrice?: number;
  maxPrice?: number;
}

export interface CheckoutPayload {
  customerName: string;
  phone: string;
  wilayaCode: string;
  serviceType: ServiceType;
  deliveryServiceId: string;
  communeCode?: string;
  stopDeskId?: string;
  addressLine?: string;
  stopDeskOffice?: string;
  notes?: string;
  items: Array<{ productId: string; variantId: string; quantity: number }>;
  couponCode?: string;
}
