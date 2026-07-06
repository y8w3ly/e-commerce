import { CheckoutForm } from '@/components/store/checkout-form';
import { getCheckoutConfig } from '@/lib/api';

export default async function CheckoutPage() {
  const checkoutConfig = await getCheckoutConfig();

  return <CheckoutForm checkoutConfig={checkoutConfig} />;
}
