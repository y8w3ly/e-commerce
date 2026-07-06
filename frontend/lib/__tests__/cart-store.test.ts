import { products } from '@/lib/mock-data';
import { useCartStore } from '@/lib/stores/cart-store';

describe('cart store', () => {
  beforeEach(() => {
    useCartStore.setState({
      items: [],
      couponCode: undefined,
      isDrawerOpen: false
    });
  });

  it('clamps quantity changes to the variant stock ceiling', () => {
    const product = products[0];
    const limitedVariant = product.variants.find((variant) => variant.available && variant.stockQuantity === 3)!;
    const { addItem, updateQuantity } = useCartStore.getState();

    addItem({ productId: product.id, variantId: limitedVariant.id, quantity: 2 });
    addItem({ productId: product.id, variantId: limitedVariant.id, quantity: 5 });

    expect(useCartStore.getState().items[0]?.quantity).toBe(3);

    updateQuantity(limitedVariant.id, 10);
    expect(useCartStore.getState().items[0]?.quantity).toBe(3);
  });

  it('refuses unsellable variants at the store layer', () => {
    const product = products[0];
    const soldOutVariant = product.variants.find((variant) => !variant.available || variant.stockQuantity === 0)!;

    useCartStore.getState().addItem({
      productId: product.id,
      variantId: soldOutVariant.id,
      quantity: 1
    });

    expect(useCartStore.getState().items).toHaveLength(0);
    expect(useCartStore.getState().isDrawerOpen).toBe(true);
  });
});
