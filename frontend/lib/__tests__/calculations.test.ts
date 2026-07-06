import { applyCouponDiscount, calculateOrderTotals, quoteShipping, statusFinanceCopy } from '@/lib/calculations';
import type { CartLine } from '@/lib/types';
import { products } from '@/lib/mock-data';

describe('calculations', () => {
  const product = products[0];
  const variant = product.variants[0];
  const lines: CartLine[] = [
    {
      productId: product.id,
      variantId: variant.id,
      quantity: 2,
      product,
      variant
    }
  ];

  it('quotes wilaya shipping by service type', () => {
    expect(quoteShipping('16', 'home_delivery')?.customerPrice).toBeGreaterThan(0);
    expect(quoteShipping('16', 'stop_desk')?.customerPrice).toBeLessThan(quoteShipping('16', 'home_delivery')?.customerPrice ?? 0);
  });

  it('applies coupon math and keeps taxes at zero', () => {
    const totals = calculateOrderTotals(lines, '16', 'home_delivery', 'RAMADAN10');
    expect(totals.subtotal).toBe(variant.price * 2);
    expect(totals.discount).toBeGreaterThan(0);
    expect(totals.total).toBe(totals.subtotal + totals.shippingFee - totals.discount);
  });

  it('returns finance-aware copy for statuses', () => {
    expect(statusFinanceCopy('Delivered')).toContain('pending');
    expect(statusFinanceCopy('Completed')).toContain('Recognize');
  });

  it('ignores coupons below their threshold', () => {
    expect(applyCouponDiscount(3000, 'VIP1500')).toBe(0);
  });
});
