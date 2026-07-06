import type { ProductVariant } from '@/lib/types';
import {
  getPreferredVariant,
  getPromotionLabelsFromVariants,
  getVariantCompareAtPrice,
  getVariantDiscountPercent,
  isVariantSellable
} from '@/lib/variant-utils';

function makeVariant(overrides: Partial<ProductVariant> = {}): ProductVariant {
  return {
    id: overrides.id ?? 'variant-a',
    sku: overrides.sku ?? 'ZM-TST-1',
    color_fr: overrides.color_fr ?? 'Noir',
    color_ar: overrides.color_ar ?? 'أسود',
    size: overrides.size ?? 'M',
    price: overrides.price ?? 9000,
    compareAtPrice: overrides.compareAtPrice,
    stockQuantity: overrides.stockQuantity ?? 10,
    available: overrides.available ?? true
  };
}

describe('variant utils', () => {
  it('treats available=false as unsellable even when stock exists', () => {
    expect(isVariantSellable(makeVariant({ available: false, stockQuantity: 5 }))).toBe(false);
  });

  it('prefers a sellable discounted variant for listing decisions', () => {
    const preferred = getPreferredVariant([
      makeVariant({ id: 'regular', price: 8600 }),
      makeVariant({ id: 'discounted', price: 7900, compareAtPrice: 9400 })
    ]);

    expect(preferred?.id).toBe('discounted');
    expect(getVariantCompareAtPrice(preferred)).toBe(9400);
  });

  it('builds promotion labels from the real discount percent', () => {
    const variants = [
      makeVariant({ id: 'v1', price: 6900, compareAtPrice: 8500 }),
      makeVariant({ id: 'v2', price: 7200 })
    ];

    expect(getVariantDiscountPercent(variants[0])).toBe(19);
    expect(getPromotionLabelsFromVariants(variants)).toEqual({
      fr: '-19%',
      ar: 'خصم 19%'
    });
  });
});
