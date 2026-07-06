import type {
  AnalyticsOverview,
  CatalogColor,
  CatalogSize,
  Category,
  Coupon,
  InventoryReceipt,
  Order,
  Product,
  Promotion,
  Review,
  ShippingRate,
  StockLedgerEntry,
} from "@/lib/types";

// Intentionally empty: demo datasets were removed so content can be
// populated only from real backend data.
export const catalogColors: CatalogColor[] = [];
export const catalogSizes: CatalogSize[] = [];
export const categories: Category[] = [];
export const products: Product[] = [];
export const reviewsByProduct: Record<string, Review[]> = {};
export const wilayas: Array<[string, string, string]> = [];
export const shippingRates: ShippingRate[] = [];
export const coupons: Coupon[] = [];
export const promotions: Promotion[] = [];
export const orders: Order[] = [];
export const inventoryReceipts: InventoryReceipt[] = [];
export const stockLedger: StockLedgerEntry[] = [];
export const analyticsOverview: AnalyticsOverview = {
  kpis: [],
  salesTrend: [],
  topCategories: [],
  orderMix: [],
  topProducts: [],
};
