import type { CartLine, Locale, OrderStatus } from "@/lib/types";
import { isVariantSellable } from "@/lib/variant-utils";

export function getVariantState(
  variant: { stockQuantity: number; available: boolean; status?: string },
  locale: Locale,
) {
  if (!isVariantSellable(variant)) {
    return locale === "ar" ? "غير متوفر" : "Indisponible";
  }
  return locale === "ar" ? "متوفر" : "En stock";
}

export function calculateSubtotal(lines: CartLine[]) {
  return lines.reduce(
    (sum, line) => sum + line.variant.price * line.quantity,
    0,
  );
}

// Coupon resolution is handled server-side at checkout
export function resolveCoupon(_code?: string) {
  return undefined;
}

export function applyCouponDiscount(_subtotal: number, _code?: string) {
  return 0;
}

// Shipping quote is resolved server-side at checkout
export function quoteShipping(_wilayaCode: string, _serviceType: string) {
  return undefined;
}

export function calculateOrderTotals(
  lines: CartLine[],
  _wilayaCode: string,
  _serviceType: string,
  _couponCode?: string,
) {
  const subtotal = calculateSubtotal(lines);
  return {
    subtotal,
    shippingFee: 0,
    discount: 0,
    total: subtotal,
  };
}

export function statusFinanceCopy(status: OrderStatus) {
  switch (status) {
    case "Pending":
      return "Reserve stock only";
    case "Confirmed":
      return "Keep reservation active";
    case "Delivered":
      return "Stock deducted, revenue still pending";
    case "Completed":
      return "Recognize revenue, COGS, margin";
    case "Returned":
      return "Restore stock and reverse performance";
    case "Cancelled":
      return "Release reservation, no revenue";
  }
}
