import { api_get } from "@/lib/api-client";
import type { LocalizedLabel } from "@/lib/types";

export type DashboardRange = "today" | "7d" | "30d";
export type DashboardMetric = "revenue" | "orders";
export type DashboardOrderStatus =
  | "pending"
  | "confirmed"
  | "preparing"
  | "shipped"
  | "delivered"
  | "cancelled";
export type DashboardValueFormat = "currency" | "count";

export type DashboardKpi = {
  id: string;
  label: LocalizedLabel;
  value: number;
  format: DashboardValueFormat;
  delta?: LocalizedLabel;
  note?: LocalizedLabel;
};

export type SalesPoint = {
  date: string;
  revenue: number;
  orders: number;
};

export type OrderStatusStat = {
  status: DashboardOrderStatus;
  count: number;
};

export type StorefrontStatus = {
  topBarActive: boolean;
  featuredProductsConfigured: number;
  featuredProductsTarget: number;
  contactInfoCompleted: boolean;
  socialLinksCompleted: boolean;
  deliveryPricingConfigured: boolean;
  publishedProducts: number;
  draftProducts: number;
};

export type PromotionSnapshot = {
  productsOnSale: number;
  topBarActive: boolean;
  featuredHomepageProducts: Array<{
    id: string;
    nameFr: string;
    image: string;
  }>;
};

export type DashboardResponse = {
  kpis: DashboardKpi[];
  sales: SalesPoint[];
  orderStatus: OrderStatusStat[];
  storefrontStatus: StorefrontStatus;
  promotions: PromotionSnapshot;
};

export async function getDashboardData(
  range: DashboardRange,
): Promise<DashboardResponse> {
  return api_get<DashboardResponse>(`/admin/dashboard/?range=${range}`);
}

export async function getDashboardKpis(
  range: DashboardRange,
): Promise<DashboardKpi[]> {
  const data = await getDashboardData(range);
  return data.kpis;
}

export async function getStorefrontStatus(): Promise<StorefrontStatus> {
  const data = await getDashboardData("7d");
  return data.storefrontStatus;
}

export async function getPromotionSnapshot(): Promise<PromotionSnapshot> {
  const data = await getDashboardData("7d");
  return data.promotions;
}
