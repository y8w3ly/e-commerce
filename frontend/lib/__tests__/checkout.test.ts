import { products } from '@/lib/mock-data';
import {
  calculateCheckoutSummary,
  checkoutConfig,
  getStopdeskLocations,
  mapCheckoutCartItems,
  resolveCheckoutDeliveryFee,
  resolveCheckoutLocationLabel
} from '@/lib/checkout';
import { resolveCartLines } from '@/lib/cart';

describe('checkout helpers', () => {
  it('resolves Ain Temouchent delivery fees by commune', () => {
    const fee = resolveCheckoutDeliveryFee(checkoutConfig, {
      serviceType: 'ain_temouchent',
      deliveryServiceId: 'boutique-local',
      communeCode: 'beni-saf'
    });

    expect(fee).toBe(450);
  });

  it('uses the selected stopdesk rate and exposes the localized location label', () => {
    const locations = getStopdeskLocations(checkoutConfig, 'yalidine', '16');

    expect(locations.length).toBeGreaterThan(1);

    const selected = locations[1]!;
    const fee = resolveCheckoutDeliveryFee(checkoutConfig, {
      serviceType: 'stop_desk',
      deliveryServiceId: 'yalidine',
      wilayaCode: '16',
      stopDeskId: selected.stopdeskId
    });
    const label = resolveCheckoutLocationLabel(checkoutConfig, 'fr', {
      serviceType: 'stop_desk',
      deliveryServiceId: 'yalidine',
      wilayaCode: '16',
      stopDeskId: selected.stopdeskId
    });

    expect(fee).toBe(selected.price);
    expect(label).toContain('Alger');
    expect(label).toContain('Agence');
  });

  it('calculates subtotal, delivery fee, and coupon discount from cart lines', () => {
    const product = products[0]!;
    const variant = product.variants[0]!;
    const lines = resolveCartLines([{ productId: product.id, variantId: variant.id, quantity: 2 }]);
    const couponDiscount = Math.round((variant.price * 2) * 0.1);
    const summary = calculateCheckoutSummary(
      checkoutConfig,
      lines,
      {
        serviceType: 'home_delivery',
        deliveryServiceId: 'yalidine',
        wilayaCode: '31'
      },
      'RAMADAN10',
      couponDiscount
    );

    expect(summary.subtotal).toBe(variant.price * 2);
    expect(summary.deliveryFee).toBeGreaterThan(0);
    expect(summary.discount).toBe(couponDiscount);
    expect(summary.total).toBe(summary.subtotal + summary.deliveryFee - summary.discount);

    const items = mapCheckoutCartItems(lines);

    expect(items[0]).toMatchObject({
      productId: product.id,
      nameFr: product.name_fr,
      color: variant.color_fr,
      size: variant.size,
      quantity: 2,
      unitPrice: variant.price
    });
  });
});
