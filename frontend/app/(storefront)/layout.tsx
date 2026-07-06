import { StorefrontFooter } from '@/components/layout/storefront-footer';
import { StorefrontHeader } from '@/components/layout/storefront-header';

export default function StorefrontLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen">
      <StorefrontHeader />
      <main className="mx-auto max-w-7xl px-4 py-6 sm:py-8 lg:px-8">{children}</main>
      <StorefrontFooter />
    </div>
  );
}
