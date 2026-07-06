'use client';

import Link from 'next/link';
import type { Category, Product } from '@/lib/types';
import { useLocaleStore } from '@/lib/stores/locale-store';
import { SectionHeading } from '@/components/ui/section-heading';
import { ProductCard } from '@/components/store/product-card';
import { EditorialArtwork } from '@/components/media/editorial-artwork';

export function ShopLandingView({ categories, products }: { categories: Category[]; products: Product[] }) {
  const locale = useLocaleStore((state) => state.locale);

  return (
    <div className="space-y-14">
      <section className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
        <div className="space-y-6">
          <SectionHeading eyebrow="Shop landing" title="Category-first shopping built for two languages" body="Move between campaign-led collections, active filters, and detailed product pages without losing cart or language state." />
          <div className="rounded-panel border border-charcoal/10 bg-white/80 p-5 shadow-card">
            <label className="block text-xs uppercase tracking-[0.22em] text-charcoal/45">Search-ready architecture</label>
            <input className="mt-3 w-full rounded-[20px] border border-charcoal/10 bg-cream px-4 py-4 text-sm" placeholder={locale === 'ar' ? 'ابحثي عن قماش أو قطعة...' : 'Rechercher une pièce, une matière, une couleur...'} />
          </div>
        </div>
        <EditorialArtwork artwork={{ tone: '#EFE0D2', accent: '#D0B39E', silhouette: 'coat' }} label="Shop" className="min-h-[360px]" framed />
      </section>
      <section className="grid gap-6 md:grid-cols-2 xl:grid-cols-4">
        {categories.map((category) => (
          <Link key={category.id} href={`/shop/${category.slug}`} className="rounded-panel border border-charcoal/10 bg-white/80 p-4 shadow-card transition-transform duration-300 hover:-translate-y-1">
            <EditorialArtwork artwork={{ tone: category.bannerTone, accent: '#fff5ee', silhouette: category.silhouette }} label={locale === 'ar' ? category.name_ar : category.name_fr} className="aspect-square" />
            <p className="mt-4 text-lg font-medium text-charcoal">{locale === 'ar' ? category.name_ar : category.name_fr}</p>
            <p className="mt-2 text-sm leading-6 text-charcoal/60">{locale === 'ar' ? category.description_ar : category.description_fr}</p>
          </Link>
        ))}
      </section>
      <section className="space-y-8">
        <SectionHeading eyebrow="Trending" title="Fresh edits" body="A mixed grid of hero pieces, bundles and premium essentials." />
        <div className="grid gap-8 sm:grid-cols-2 xl:grid-cols-4">
          {products.slice(8, 16).map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </section>
    </div>
  );
}
