import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { CheckoutForm } from '@/components/store/checkout-form';
import { checkoutConfig } from '@/lib/checkout';
import { useCartStore } from '@/lib/stores/cart-store';
import { products } from '@/lib/mock-data';

const push = vi.fn();

vi.mock('next/navigation', async () => {
  const actual = await vi.importActual<object>('next/navigation');
  return {
    ...actual,
    useRouter: () => ({ push })
  };
});

describe('CheckoutForm', () => {
  beforeEach(() => {
    const product = products[0];
    useCartStore.setState({
      items: [{ productId: product.id, variantId: product.variants[0].id, quantity: 1 }],
      couponCode: undefined,
      isDrawerOpen: false
    });
  });

  it('keeps submit disabled until the form is valid and shows localized phone validation', async () => {
    const user = userEvent.setup();
    render(<CheckoutForm checkoutConfig={checkoutConfig} />);

    const submitButton = screen.getByRole('button', { name: /confirmer la commande/i });
    const nameInput = screen.getByLabelText(/nom complet/i);
    const phoneInput = screen.getByLabelText(/telephone/i);

    expect(submitButton).toBeDisabled();

    await user.type(nameInput, 'Cliente Test');
    await user.type(phoneInput, '123');

    expect(await screen.findByText('Numéro de téléphone invalide.')).toBeInTheDocument();
    expect(submitButton).toBeDisabled();
  });
});
