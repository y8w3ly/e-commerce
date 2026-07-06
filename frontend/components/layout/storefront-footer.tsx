import { StorefrontFooterShell } from '@/components/layout/storefront-footer-shell';
import { getStorefrontCategories, getStorefrontFooterContent } from '@/lib/api';

export async function StorefrontFooter() {
  const [categories, content] = await Promise.all([
    getStorefrontCategories(),
    getStorefrontFooterContent()
  ]);

  return <StorefrontFooterShell categories={categories} content={content} />;
}
