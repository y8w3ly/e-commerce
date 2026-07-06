import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ProductCard } from '@/components/store/product-card';
import { products } from '@/lib/mock-data';
import { useCartStore } from '@/lib/stores/cart-store';

vi.mock('next/link', () => ({
  default: ({ children, href }: { children: React.ReactNode; href: string }) => <a href={href}>{children}</a>
}));

describe('ProductCard', () => {
  beforeEach(() => {
    useCartStore.setState({ items: [], couponCode: undefined, isDrawerOpen: false });
  });

  it('adds the first available variant to cart', async () => {
    const user = userEvent.setup();
    render(<ProductCard product={products[0]} />);

    await user.click(screen.getByRole('button', { name: /ajout rapide/i }));

    expect(useCartStore.getState().items).toHaveLength(1);
    expect(useCartStore.getState().items[0]?.productId).toBe(products[0].id);
    expect(useCartStore.getState().isDrawerOpen).toBe(true);
  });
});
