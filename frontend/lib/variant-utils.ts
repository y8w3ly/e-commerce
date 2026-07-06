import type { Locale, ProductVariant } from '@/lib/types';

type VariantPricing = Pick<ProductVariant, 'price' | 'compareAtPrice'>;
type VariantStock = Pick<ProductVariant, 'available' | 'stockQuantity'>;

export function isVariantSellable(variant?: VariantStock | null): boolean {
  return Boolean(variant?.available && (variant.stockQuantity ?? 0) > 0);
}

export function getVariantCompareAtPrice(variant?: VariantPricing | null): number | undefined {
  if (!variant?.compareAtPrice || variant.compareAtPrice <= variant.price) {
    return undefined;
  }

  return variant.compareAtPrice;
}

export function isVariantDiscounted(variant?: VariantPricing | null): boolean {
  return Boolean(getVariantCompareAtPrice(variant));
}

export function getVariantDiscountPercent(variant?: VariantPricing | null): number {
  const compareAtPrice = getVariantCompareAtPrice(variant);

  if (!compareAtPrice) {
    return 0;
  }

  return Math.round(((compareAtPrice - variant!.price) / compareAtPrice) * 100);
}

export function getPromotionLabelByPercent(percent: number, locale: Locale): string | undefined {
  if (percent <= 0) {
    return undefined;
  }

  return locale === 'ar' ? `خصم ${percent}%` : `-${percent}%`;
}

export function getPromotionLabelsFromVariants(variants: readonly ProductVariant[]) {
  const pool = variants.filter((variant) => isVariantSellable(variant));
  const candidates = pool.length > 0 ? pool : variants;
  const bestDiscount = candidates.reduce((highest, variant) => Math.max(highest, getVariantDiscountPercent(variant)), 0);

  if (bestDiscount <= 0) {
    return undefined;
  }

  return {
    fr: getPromotionLabelByPercent(bestDiscount, 'fr')!,
    ar: getPromotionLabelByPercent(bestDiscount, 'ar')!
  };
}

export function getVariantStockLimit(variant?: VariantStock | null): number {
  return isVariantSellable(variant) ? variant!.stockQuantity : 0;
}

export function clampQuantityToVariantStock(quantity: number, variant?: VariantStock | null): number {
  const maxQuantity = getVariantStockLimit(variant);

  if (maxQuantity === 0) {
    return 0;
  }

  return Math.min(Math.max(quantity, 0), maxQuantity);
}

export function getPreferredVariant<T extends ProductVariant>(variants: readonly T[]): T | undefined {
  if (variants.length === 0) {
    return undefined;
  }

  const pool = variants.filter((variant) => isVariantSellable(variant));
  const candidates = pool.length > 0 ? pool : [...variants];

  return [...candidates].sort((left, right) => {
    const salePriority = Number(isVariantDiscounted(right)) - Number(isVariantDiscounted(left));

    if (salePriority !== 0) {
      return salePriority;
    }

    const pricePriority = left.price - right.price;

    if (pricePriority !== 0) {
      return pricePriority;
    }

    const stockPriority = getVariantStockLimit(right) - getVariantStockLimit(left);

    if (stockPriority !== 0) {
      return stockPriority;
    }

    return left.id.localeCompare(right.id);
  })[0];
}
