import { api_get, api_post, api_patch, api_delete } from "@/lib/api-client";
import type { LocalizedLabel } from "@/lib/types";

export type OrderSource = "online" | "in_store";
export type PaymentMethod = "cod" | "cash_in_store";
export type PaymentStatus = "unpaid" | "paid";
export type FulfillmentStatus =
  | "pending"
  | "confirmed"
  | "preparing"
  | "shipped"
  | "delivered"
  | "completed"
  | "returned"
  | "cancelled";

export type AdminOrderItem = {
  id: string;
  productId: string;
  productSlug: string;
  variantId: string;
  productNameFr: string;
  image: string;
  color: string;
  size: string;
  quantity: number;
  unitBuyPrice: number;
  unitSellPrice: number;
  finalUnitSoldPrice: number;
  lineTotal: number;
};

export type OrderCustomer = {
  fullName: string;
  phone: string;
  wilaya?: LocalizedLabel;
  commune?: LocalizedLabel;
  address?: string;
  stopdesk?: LocalizedLabel;
};

export type AdminOrder = {
  id: string;
  orderNumber: string;
  source: OrderSource;
  createdAt: string;
  customer: OrderCustomer;
  items: AdminOrderItem[];
  itemsCount: number;
  subtotal: number;
  shippingFee: number;
  discount: number;
  total: number;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  fulfillmentStatus: FulfillmentStatus;
  notes?: string;
  stockApplied: boolean;
  revenueRecognized: boolean;
};

export type InStoreSaleInput = {
  productId: string;
  variantId: string;
  quantity: number;
  customSoldPrice?: number;
  paymentMethod: PaymentMethod;
  note?: string;
};

export type AddOrderItemInput = {
  variantId: string;
  quantity: number;
  customSoldPrice?: number;
};

export type OrderStats = {
  totalOrders: number;
  pendingOrders: number;
  deliveredOrders: number;
  cancelledOrders: number;
  todaySalesCount: number;
  todayRevenue: number;
};

export type OrderFilters = {
  orderNumber: string;
  customerName: string;
  phone: string;
  fulfillmentStatus: "all" | FulfillmentStatus;
  paymentStatus: "all" | PaymentStatus;
  source: "all" | OrderSource;
  dateFrom: string;
  dateTo: string;
};

export type OrderAccountingSummary = {
  stockApplied: boolean;
  revenueRecognized: boolean;
  grossSales: number;
  costOfGoodsSold: number;
  grossProfit: number;
};

export type InStoreSaleVariantOption = {
  variantId: string;
  color: string;
  size: string;
  image: string;
  availableQty: number;
  unitSellPrice: number;
  unitBuyPrice: number;
};

export type InStoreSaleProductOption = {
  productId: string;
  slug: string;
  nameFr: string;
  variants: InStoreSaleVariantOption[];
};

export type AdminOrdersSnapshot = {
  version: number;
  orders: AdminOrder[];
  inventory: InStoreSaleProductOption[];
};

export const emptyOrderFilters: OrderFilters = {
  orderNumber: "",
  customerName: "",
  phone: "",
  fulfillmentStatus: "all",
  paymentStatus: "all",
  source: "all",
  dateFrom: "",
  dateTo: "",
};

// ─── API types ───────────────────────────────────────────────────────────────

type ApiOrderItem = {
  id: number;
  product_id: number | null;
  product_slug: string;
  variant_id: number | null;
  product_name_fr: string;
  image: string;
  color: string;
  size: string;
  quantity: number;
  unit_buy_price: number;
  unit_sell_price: number;
  final_unit_sold_price: number;
  line_total: number;
};

type ApiOrderCustomer = {
  fullName?: string;
  phone?: string;
  wilaya?: LocalizedLabel;
  commune?: LocalizedLabel;
  address?: string;
  stopdesk?: LocalizedLabel;
};

type ApiOrder = {
  id: number;
  order_number: string;
  source: OrderSource;
  created_at: string;
  customer?: ApiOrderCustomer;
  customer_name?: string;
  customer_phone?: string;
  wilaya_code?: string;
  wilaya_name_fr?: string;
  wilaya_name_ar?: string;
  commune_code?: string;
  commune_name_fr?: string;
  commune_name_ar?: string;
  address?: string;
  stopdesk_name_fr?: string;
  stopdesk_name_ar?: string;
  subtotal: number;
  shipping_fee: number;
  discount: number;
  total: number;
  payment_method: PaymentMethod;
  payment_status: PaymentStatus;
  fulfillment_status: FulfillmentStatus;
  notes: string;
  stock_applied: boolean;
  revenue_recognized: boolean;
  items: ApiOrderItem[];
  items_count?: number;
};

type ApiProductForInventory = {
  id: number;
  slug: string;
  name_fr: string;
  sell_price: number;
  buy_price: number;
  color_images: Array<{
    color_id: number;
    image: string;
    is_primary: boolean;
    order: number;
    color_name_fr: string;
  }>;
  variants: Array<{
    id: number;
    color_id: number;
    color_name_fr: string;
    size_label: string;
    stock_qty: number;
    is_active: boolean;
    price: number;
  }>;
};

type ApiListResponse<T> = {
  results: T[];
  count?: number;
};

const API_ORIGIN = (() => {
  try {
    return new URL(
      process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api/v1",
    ).origin;
  } catch {
    return "http://localhost:8000";
  }
})();

function resolveMediaUrl(value: string): string {
  if (!value) return "";
  if (/^https?:\/\//i.test(value)) return value;
  return `${API_ORIGIN}${value.startsWith("/") ? value : `/${value}`}`;
}

function getListResults<T>(data: ApiListResponse<T> | T[]) {
  return Array.isArray(data)
    ? data
    : Array.isArray(data.results)
      ? data.results
      : [];
}

// ─── Mapping ─────────────────────────────────────────────────────────────────

function mapOrderItem(item: ApiOrderItem): AdminOrderItem {
  return {
    id: String(item.id),
    productId: item.product_id ? String(item.product_id) : "",
    productSlug: item.product_slug || "",
    variantId: item.variant_id ? String(item.variant_id) : "",
    productNameFr: item.product_name_fr,
    image: resolveMediaUrl(item.image),
    color: item.color,
    size: item.size,
    quantity: item.quantity,
    unitBuyPrice: item.unit_buy_price,
    unitSellPrice: item.unit_sell_price,
    finalUnitSoldPrice: item.final_unit_sold_price,
    lineTotal: item.line_total,
  };
}

function makeLabel(nameFr: string, nameAr: string): LocalizedLabel | undefined {
  if (!nameFr && !nameAr) return undefined;
  return { fr: nameFr, ar: nameAr };
}

function mapCustomer(o: ApiOrder): OrderCustomer {
  const customer = o.customer;
  if (customer) {
    return {
      fullName: customer.fullName ?? o.customer_name ?? "",
      phone: customer.phone ?? o.customer_phone ?? "",
      wilaya: customer.wilaya ?? makeLabel(o.wilaya_name_fr ?? "", o.wilaya_name_ar ?? ""),
      commune: customer.commune ?? makeLabel(o.commune_name_fr ?? "", o.commune_name_ar ?? ""),
      address: customer.address ?? o.address ?? undefined,
      stopdesk: customer.stopdesk ?? makeLabel(o.stopdesk_name_fr ?? "", o.stopdesk_name_ar ?? ""),
    };
  }

  return {
    fullName: o.customer_name ?? "",
    phone: o.customer_phone ?? "",
    wilaya: makeLabel(o.wilaya_name_fr ?? "", o.wilaya_name_ar ?? ""),
    commune: makeLabel(o.commune_name_fr ?? "", o.commune_name_ar ?? ""),
    address: o.address || undefined,
    stopdesk: makeLabel(o.stopdesk_name_fr ?? "", o.stopdesk_name_ar ?? ""),
  };
}

function mapOrder(o: ApiOrder): AdminOrder {
  return {
    id: String(o.id),
    orderNumber: o.order_number,
    source: o.source,
    createdAt: o.created_at,
    customer: mapCustomer(o),
    items: (o.items || []).map(mapOrderItem),
    itemsCount: o.items_count ?? (o.items || []).reduce((sum, item) => sum + item.quantity, 0),
    subtotal: o.subtotal,
    shippingFee: o.shipping_fee,
    discount: o.discount,
    total: o.total,
    paymentMethod: o.payment_method,
    paymentStatus: o.payment_status,
    fulfillmentStatus: o.fulfillment_status,
    notes: o.notes || undefined,
    stockApplied: o.stock_applied,
    revenueRecognized: o.revenue_recognized,
  };
}

function mapInventory(
  products: ApiProductForInventory[],
): InStoreSaleProductOption[] {
  return products
    .filter((p) => p.variants.some((v) => v.is_active && v.stock_qty > 0))
    .map((p) => {
      const imageByColor = new Map<number, string>();
      for (const ci of p.color_images || []) {
        if (!imageByColor.has(ci.color_id)) {
          imageByColor.set(ci.color_id, ci.image);
        }
      }
      return {
        productId: String(p.id),
        slug: p.slug,
        nameFr: p.name_fr,
        variants: p.variants
          .filter((v) => v.is_active)
          .map((v) => ({
            variantId: String(v.id),
            color: v.color_name_fr,
            size: v.size_label,
            image: resolveMediaUrl(imageByColor.get(v.color_id) || ""),
            availableQty: v.stock_qty,
            unitSellPrice: v.price || p.sell_price,
            unitBuyPrice: p.buy_price,
          })),
      };
    });
}

// ─── Snapshot / subscribe ────────────────────────────────────────────────────

let snapshotCache: AdminOrdersSnapshot = {
  version: 0,
  orders: [],
  inventory: [],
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
    const [ordersData, productsData] = await Promise.all([
      api_get<ApiListResponse<ApiOrder> | ApiOrder[]>(
        "/admin/orders/?page_size=500",
      ),
      api_get<ApiListResponse<ApiProductForInventory> | ApiProductForInventory[]>(
        "/admin/products/?page_size=200",
      ),
    ]);
    snapshotCache = {
      version: snapshotCache.version + 1,
      orders: getListResults(ordersData).map(mapOrder),
      inventory: mapInventory(getListResults(productsData)),
    };
    initialized = true;
    emit();
  } catch {
    initialized = true;
  } finally {
    loading = false;
  }
}

export function refreshAdminOrdersSnapshot() {
  return refresh();
}

export function subscribeAdminOrders(listener: () => void) {
  listeners.add(listener);
  void refresh();
  return () => listeners.delete(listener);
}

export function getAdminOrdersSnapshot(): AdminOrdersSnapshot {
  if (!initialized) refresh();
  return snapshotCache;
}

export async function getAdminOrderById(id: string): Promise<AdminOrder | undefined> {
  try {
    const data = await api_get<ApiOrder>(`/admin/orders/${id}/`);
    return mapOrder(data);
  } catch {
    return undefined;
  }
}

export function resetAdminOrdersMockState() {
  initialized = false;
  loading = false;
  snapshotCache = { version: 0, orders: [], inventory: [] };
  emit();
}

// ─── Pure helpers ─────────────────────────────────────────────────────────────

function normalizeSearch(value: string) {
  return value.trim().toLowerCase();
}

function getDateKey(value: string) {
  return value.slice(0, 10);
}

export function filterOrders(
  orders: AdminOrder[],
  filters: OrderFilters,
): AdminOrder[] {
  const q = normalizeSearch(filters.orderNumber);
  const name = normalizeSearch(filters.customerName);
  const phone = normalizeSearch(filters.phone);
  return orders.filter((o) => {
    if (q && !o.orderNumber.toLowerCase().includes(q)) return false;
    if (name && !o.customer.fullName.toLowerCase().includes(name)) return false;
    if (phone && !o.customer.phone.includes(phone)) return false;
    if (
      filters.fulfillmentStatus !== "all" &&
      o.fulfillmentStatus !== filters.fulfillmentStatus
    )
      return false;
    if (
      filters.paymentStatus !== "all" &&
      o.paymentStatus !== filters.paymentStatus
    )
      return false;
    if (filters.source !== "all" && o.source !== filters.source) return false;
    if (filters.dateFrom && getDateKey(o.createdAt) < filters.dateFrom)
      return false;
    if (filters.dateTo && getDateKey(o.createdAt) > filters.dateTo)
      return false;
    return true;
  });
}

export function calculateOrderStats(orders: AdminOrder[]): OrderStats {
  const todayKey = new Date().toISOString().slice(0, 10);
  const todayOrders = orders.filter(
    (o) => getDateKey(o.createdAt) === todayKey,
  );
  return {
    totalOrders: orders.length,
    pendingOrders: orders.filter((o) => o.fulfillmentStatus === "pending")
      .length,
    deliveredOrders: orders.filter(
      (o) =>
        o.fulfillmentStatus === "delivered" ||
        o.fulfillmentStatus === "completed",
    ).length,
    cancelledOrders: orders.filter((o) => o.fulfillmentStatus === "cancelled")
      .length,
    todaySalesCount: todayOrders.length,
    todayRevenue: todayOrders
      .filter((o) => o.revenueRecognized)
      .reduce((sum, o) => sum + o.total, 0),
  };
}

export function getOrderAccountingSummary(
  order: AdminOrder,
): OrderAccountingSummary {
  const grossSales = order.items.reduce(
    (sum, item) => sum + item.finalUnitSoldPrice * item.quantity,
    0,
  );
  const costOfGoodsSold = order.items.reduce(
    (sum, item) => sum + item.unitBuyPrice * item.quantity,
    0,
  );
  return {
    stockApplied: order.stockApplied,
    revenueRecognized: order.revenueRecognized,
    grossSales,
    costOfGoodsSold,
    grossProfit: grossSales - costOfGoodsSold,
  };
}

// ─── Mutations ────────────────────────────────────────────────────────────────

export async function updateOrderFulfillmentStatus(
  id: string,
  status: FulfillmentStatus,
): Promise<AdminOrder> {
  const data = await api_patch<ApiOrder>(`/admin/orders/${id}/status/`, {
    fulfillment_status: status,
  });
  await refresh();
  return mapOrder(data);
}

export async function updateOrderPaymentStatus(
  id: string,
  status: PaymentStatus,
): Promise<AdminOrder> {
  const data = await api_patch<ApiOrder>(
    `/admin/orders/${id}/payment-status/`,
    { payment_status: status },
  );
  await refresh();
  return mapOrder(data);
}

export async function updateOrderNotes(
  id: string,
  notes: string,
): Promise<AdminOrder> {
  const data = await api_patch<ApiOrder>(`/admin/orders/${id}/notes/`, {
    notes,
  });
  await refresh();
  return mapOrder(data);
}

export async function deleteOrder(id: string): Promise<void> {
  await api_delete(`/admin/orders/${id}/`);
  await refresh();
}

export async function addOrderItem(
  orderId: string,
  variantId: string,
  quantity: number,
  customSoldPrice?: number,
): Promise<AdminOrder> {
  const body: Record<string, unknown> = {
    variant_id: Number(variantId),
    quantity,
  };
  if (customSoldPrice !== undefined) body.custom_sold_price = customSoldPrice;
  const data = await api_post<ApiOrder>(
    `/admin/orders/${orderId}/items/`,
    body,
  );
  await refresh();
  return mapOrder(data);
}

export async function removeOrderItem(
  orderId: string,
  itemId: string,
): Promise<AdminOrder> {
  const data = await api_delete<ApiOrder>(
    `/admin/orders/${orderId}/items/${itemId}/`,
  );
  await refresh();
  return mapOrder(data);
}

export async function createInStoreSale(
  input: InStoreSaleInput,
): Promise<AdminOrder> {
  const data = await api_post<ApiOrder>("/admin/orders/in-store-sale/", {
    product_id: Number(input.productId),
    variant_id: Number(input.variantId),
    quantity: input.quantity,
    custom_sold_price: input.customSoldPrice,
    payment_method: input.paymentMethod,
    note: input.note,
  });
  await refresh();
  return mapOrder(data);
}

// ─── Export aliases ──────────────────────────────────────────────────────────

export const registerInStoreSale = createInStoreSale;
export const updateOrderNote = updateOrderNotes;
export const updateOrderStatus = updateOrderFulfillmentStatus;
export const updatePaymentStatus = updateOrderPaymentStatus;
