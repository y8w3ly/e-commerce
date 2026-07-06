'use client';

import Link from 'next/link';
import { Badge } from '@/components/ui/badge';
import { buttonStyles } from '@/components/ui/button';
import { EditorialArtwork } from '@/components/media/editorial-artwork';
import { useLocaleStore } from '@/lib/stores/locale-store';
import { getVariantState } from '@/lib/calculations';
import { getPreferredVariant, getVariantCompareAtPrice, isVariantSellable } from '@/lib/variant-utils';
import { cn, formatCurrency } from '@/lib/utils';
import type { Product } from '@/lib/types';

export function ProductCard({ product }: { product: Product }) {
  const locale = useLocaleStore((state) => state.locale);
  const primaryVariant = getPreferredVariant(product.variants) ?? product.variants[0];
  const compareAtPrice = getVariantCompareAtPrice(primaryVariant);
  const name = locale === 'ar' ? product.name_ar : product.name_fr;
  const description = locale === 'ar' ? product.short_description_ar : product.short_description_fr;

  return (
    <article className="group space-y-3 sm:space-y-4">
      <div className="relative">
        <Link href={`/product/${product.slug}`}>
          <EditorialArtwork artwork={product.images[0]} label={name} className="aspect-[0.78] w-full transition-transform duration-300 group-hover:-translate-y-1" />
        </Link>
        <div className="absolute left-2 top-2 flex gap-1.5 sm:left-4 sm:top-4">
          {product.isNew ? <Badge tone="dark">New</Badge> : null}
          {product.promotionLabel_fr ? <Badge tone="accent">{locale === 'ar' ? product.promotionLabel_ar : product.promotionLabel_fr}</Badge> : null}
        </div>
      </div>
      <div className="space-y-2.5 sm:space-y-3">
        <div>
          <div className="flex items-start justify-between gap-2 sm:gap-4">
            <div className="min-w-0">
              <Link href={`/product/${product.slug}`} className="text-[13px] font-medium leading-5 text-charcoal hover:text-charcoal/70 sm:text-base">
                {name}
              </Link>
              <p className="mt-0.5 line-clamp-2 text-xs leading-5 text-charcoal/60 sm:mt-1 sm:text-sm sm:leading-6">{description}</p>
            </div>
            <div className="shrink-0 text-right text-sm">
              <p className="font-medium text-charcoal">{formatCurrency(primaryVariant.price, locale)}</p>
              {compareAtPrice ? (
                <p className="text-charcoal/40 line-through">{formatCurrency(compareAtPrice, locale)}</p>
              ) : null}
            </div>
          </div>
          <p className="mt-1.5 text-[10px] uppercase tracking-[0.18em] text-charcoal/45 sm:mt-2">{getVariantState(primaryVariant, locale)}</p>
        </div>
        <Link
          href={`/product/${product.slug}`}
          className={cn(
            buttonStyles({ variant: 'secondary', fullWidth: true }),
            !isVariantSellable(primaryVariant) && 'pointer-events-none opacity-50'
          )}
        >
          {locale === 'ar' ? 'اشتري الآن' : 'Acheter maintenant'}
        </Link>
      </div>
    </article>
  );
}
