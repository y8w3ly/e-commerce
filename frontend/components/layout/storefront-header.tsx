import { StorefrontHeaderShell } from '@/components/layout/storefront-header-shell';
import { getStorefrontCategories, getStorefrontPromotion } from '@/lib/api';

export async function StorefrontHeader() {
  const [categories, promotion] = await Promise.all([
    getStorefrontCategories(),
    getStorefrontPromotion()
  ]);

  return <StorefrontHeaderShell categories={categories} promotion={promotion} />;
}
