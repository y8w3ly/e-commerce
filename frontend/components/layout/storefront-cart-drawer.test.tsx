import type { ReactNode } from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { StorefrontCartDrawer } from '@/components/layout/storefront-cart-drawer';
import { cacheProduct } from '@/lib/product-cache';
import { useCartStore } from '@/lib/stores/cart-store';
import { useLocaleStore } from '@/lib/stores/locale-store';
import type { Product } from '@/lib/types';

const product = {
  id: 'product-1',
  slug: 'product-1',
  categoryId: 'dresses',
  name_fr: 'Robe test',
  name_ar: 'فستان',
  short_description_fr: '',
  short_description_ar: '',
  description_fr: '',
  description_ar: '',
  material_fr: '',
  material_ar: '',
  care_fr: '',
  care_ar: '',
  fitNotes_fr: '',
  fitNotes_ar: '',
  story_fr: '',
  story_ar: '',
  tags_fr: [],
  tags_ar: [],
  images: [],
  imageGalleryByColor: {
    Noir: ['https://example.com/product-1.jpg'],
  },
  variants: [
    {
      id: 'variant-1',
      sku: '',
      color_fr: 'Noir',
      color_ar: 'أسود',
      size: 'M',
      price: 1200,
      stockQuantity: 5,
      available: true,
    },
  ],
  rating: 0,
  reviewCount: 0,
  featured: false,
  isNew: false,
} as Product;

vi.mock('next/link', () => ({
  default: ({ children, href, onClick, className }: { children: ReactNode; href: string; onClick?: () => void; className?: string }) => (
    <a href={href} onClick={onClick} className={className}>
      {children}
    </a>
  )
}));

describe('StorefrontCartDrawer', () => {
  beforeEach(() => {
    useLocaleStore.setState({ locale: 'fr' });
    cacheProduct(product);
    useCartStore.setState({
      items: [{ productId: product.id, variantId: product.variants[0].id, quantity: 1 }],
      couponCode: undefined,
      isDrawerOpen: true
    });
  });

  it('updates quantities and removes items inside the drawer', async () => {
    const user = userEvent.setup();
    render(<StorefrontCartDrawer />);

    expect(screen.getByRole('heading', { name: /panier/i })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /augmenter la quantité/i }));
    expect(useCartStore.getState().items[0]?.quantity).toBe(2);

    await user.click(screen.getByRole('button', { name: /supprimer/i }));
    expect(useCartStore.getState().items).toHaveLength(0);
    expect(screen.getByText('Votre panier est vide')).toBeInTheDocument();
  });

  it('can empty the entire cart from the drawer footer', async () => {
    const user = userEvent.setup();
    render(<StorefrontCartDrawer />);

    await user.click(screen.getByRole('button', { name: /vider/i }));

    expect(useCartStore.getState().items).toHaveLength(0);
    expect(screen.getByText('Votre panier est vide')).toBeInTheDocument();
  });
});
