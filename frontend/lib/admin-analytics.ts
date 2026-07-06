import { api_get } from "@/lib/api-client";
import type { ProductCategory } from "@/lib/admin-products";
import type { OrderSource } from "@/lib/admin-orders";

export type AnalyticsRange = "today" | "7d" | "30d" | "month" | "custom";
export type AnalyticsMetric = "revenue" | "orders" | "gross_profit";
export type AnalyticsPromotionFilter = "all" | "promoted" | "regular";

export type AnalyticsFilters = {
  category: "all" | ProductCategory;
  productId: string;
  source: "all" | OrderSource;
  promotion: AnalyticsPromotionFilter;
  dateFrom: string;
  dateTo: string;
};

export type AnalyticsKpi = {
  id: string;
  labelFr: string;
  labelAr: string;
  value: number;
  formattedValue: string;
  delta?: number;
};

export type RevenuePoint = {
  date: string;
  revenue: number;
  orders: number;
  grossProfit: number;
};

export type TopProductAnalytics = {
  productId: string;
  productNameFr: string;
  image: string;
  category: ProductCategory;
  unitsSold: number;
  revenue: number;
  grossProfit: number;
  averageSoldPrice: number;
};

export type CategoryAnalytics = {
  category: ProductCategory;
  unitsSold: number;
  revenue: number;
  grossProfit: number;
  salesShare: number;
};

export type OrderStatusAnalytics = {
  pending: number;
  confirmed: number;
  preparing: number;
  shipped: number;
  delivered: number;
  completed: number;
  returned: number;
  cancelled: number;
};

export type OrderAnalytics = {
  totalOrders: number;
  deliveredOrders: number;
  completedOrders: number;
  returnedOrders: number;
  cancelledOrders: number;
  pendingOrders: number;
  averageOrderValue: number;
  averageItemsPerOrder: number;
  onlineOrders: number;
  inStoreOrders: number;
  cancellationRate: number;
  deliveredRate: number;
  paidOrders: number;
  unpaidOrders: number;
  statusBreakdown: OrderStatusAnalytics;
};

export type RevenueAccountingAnalytics = {
  grossSales: number;
  costOfGoodsSold: number;
  grossProfit: number;
  discountsGiven: number;
  shippingRevenue: number;
  realizedRevenue: number;
  unpaidAmount: number;
  netRevenueProxy: number;
  customSoldPriceImpact: number;
};

export type PromotionAnalytics = {
  activePromotions: number;
  promotedProductsRevenue: number;
  promotedProductsProfit: number;
  couponUsageCount: number;
  couponDiscountTotal: number;
  marginImpactPercent: number;
  topPromotedProducts: TopProductAnalytics[];
};

export type InventorySignalType =
  | "low_stock_bestseller"
  | "out_of_stock"
  | "fast_moving"
  | "slow_moving";

export type InventorySignal = {
  productId: string;
  productNameFr: string;
  variantLabel: string;
  stockQty: number;
  unitsSold: number;
  signalType: InventorySignalType;
};

export type AnalyticsInsight = {
  id: string;
  messageFr: string;
  messageAr: string;
};

export type AnalyticsResponse = {
  kpis: AnalyticsKpi[];
  revenuePoints: RevenuePoint[];
  topProducts: TopProductAnalytics[];
  categories: CategoryAnalytics[];
  orderAnalytics: OrderAnalytics;
  revenueAccounting: RevenueAccountingAnalytics;
  promotionAnalytics: PromotionAnalytics;
  inventorySignals: InventorySignal[];
  insights: AnalyticsInsight[];
};

// Kept as AnalyticsOverviewResponse alias for backward compat
export type AnalyticsOverviewResponse = AnalyticsResponse;

export const emptyAnalyticsFilters: AnalyticsFilters = {
  category: "all",
  productId: "all",
  source: "all",
  promotion: "all",
  dateFrom: "",
  dateTo: "",
};

const TODAY = new Date().toISOString().slice(0, 10);

export function getAnalyticsRangeBounds(
  range: AnalyticsRange,
  filters: AnalyticsFilters,
): { start: string; end: string } {
  const today = TODAY;
  if (range === "today") return { start: today, end: today };
  if (range === "7d") {
    const d = new Date(`${today}T00:00:00Z`);
    d.setUTCDate(d.getUTCDate() - 6);
    return { start: d.toISOString().slice(0, 10), end: today };
  }
  if (range === "30d") {
    const d = new Date(`${today}T00:00:00Z`);
    d.setUTCDate(d.getUTCDate() - 29);
    return { start: d.toISOString().slice(0, 10), end: today };
  }
  if (range === "month") {
    return { start: `${today.slice(0, 7)}-01`, end: today };
  }
  return {
    start: filters.dateFrom || `${today.slice(0, 7)}-01`,
    end: filters.dateTo || today,
  };
}

function buildQuery(range: AnalyticsRange, filters: AnalyticsFilters): string {
  const params = new URLSearchParams({ range });
  if (filters.category !== "all") params.set("category", filters.category);
  if (filters.productId !== "all") params.set("productId", filters.productId);
  if (filters.source !== "all") params.set("source", filters.source);
  if (filters.promotion !== "all") params.set("promotion", filters.promotion);
  if (filters.dateFrom) params.set("dateFrom", filters.dateFrom);
  if (filters.dateTo) params.set("dateTo", filters.dateTo);
  return `/admin/analytics/?${params.toString()}`;
}

function normalizeResponse(raw: AnalyticsResponse): AnalyticsResponse {
  return {
    ...raw,
    topProducts: raw.topProducts.map((p) => ({
      ...p,
      productId: String(p.productId),
    })),
    promotionAnalytics: {
      ...raw.promotionAnalytics,
      topPromotedProducts: raw.promotionAnalytics.topPromotedProducts.map(
        (p) => ({ ...p, productId: String(p.productId) }),
      ),
    },
    inventorySignals: raw.inventorySignals.map((s) => ({
      ...s,
      productId: String(s.productId),
    })),
    orderAnalytics: {
      ...raw.orderAnalytics,
      statusBreakdown: {
        pending: 0,
        confirmed: 0,
        preparing: 0,
        shipped: 0,
        delivered: 0,
        completed: 0,
        returned: 0,
        cancelled: 0,
        ...(raw.orderAnalytics.statusBreakdown as unknown as Record<
          string,
          number
        >),
      },
    },
  };
}

export async function getAnalyticsOverview(
  range: AnalyticsRange = "30d",
  filters: AnalyticsFilters = emptyAnalyticsFilters,
): Promise<AnalyticsResponse> {
  const raw = await api_get<AnalyticsResponse>(buildQuery(range, filters));
  return normalizeResponse(raw);
}

// createAnalyticsResponse is called from the analytics view component.
// The snapshots params are accepted for backward compat but ignored.
export async function createAnalyticsResponse(
  _ordersSnapshot: unknown,
  _productsSnapshot: unknown,
  _promotionsSnapshot: unknown,
  filters: AnalyticsFilters,
  range: AnalyticsRange = "30d",
): Promise<AnalyticsResponse> {
  return getAnalyticsOverview(range, filters);
}
