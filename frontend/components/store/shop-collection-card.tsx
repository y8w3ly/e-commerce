'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useState } from 'react';
import { useLocaleStore } from '@/lib/stores/locale-store';
import { t } from '@/lib/i18n';
import type { ShopCollectionProduct } from '@/lib/shop-collection';
import { cn, formatCurrency } from '@/lib/utils';

function hasAvailableColor(product: ShopCollectionProduct, colorName: string) {
  return product.variants.some((variant) => variant.colorFr === colorName && variant.inStock);
}

function getInitialColor(product: ShopCollectionProduct) {
  if (product.defaultColorFr && hasAvailableColor(product, product.defaultColorFr)) {
    return product.defaultColorFr;
  }

  return product.colors.find((color) => hasAvailableColor(product, color.nameFr))?.nameFr ?? product.colors[0]?.nameFr ?? '';
}

export function ShopCollectionCard({ product }: { product: ShopCollectionProduct }) {
  const locale = useLocaleStore((state) => state.locale);
  const [selectedColor, setSelectedColor] = useState(() => getInitialColor(product));
  const currentColor = product.colors.find((color) => color.nameFr === selectedColor) ?? product.colors[0];
  const currentVariant =
    product.variants.find((variant) => variant.colorFr === selectedColor && variant.inStock) ??
    product.variants.find((variant) => variant.colorFr === selectedColor) ??
    product.variants.find((variant) => variant.inStock) ??
    product.variants[0];
  const currentImage = currentColor?.image ?? product.images[0];
  const currentPrice = currentVariant?.price ?? product.salePrice ?? product.basePrice;
  const compareAtPrice = currentVariant?.compareAtPrice && currentVariant.compareAtPrice > currentPrice ? currentVariant.compareAtPrice : undefined;
  const showSaleLabel = Boolean(compareAtPrice) && !product.fullyOutOfStock;

  return (
    <article className="group flex h-full flex-col">
      <Link href={`/product/${product.slug}`} className="relative block overflow-hidden bg-[#f2eadf]">
        <div className="relative aspect-[0.78] w-full">
          <Image
            src={currentImage}
            alt={product.nameFr}
            fill
            sizes="(min-width: 1280px) 24vw, (min-width: 768px) 32vw, 50vw"
            className="object-cover object-center transition-transform duration-500 group-hover:scale-[1.02]"
          />
          {/* Hover overlay */}
          <div className="absolute inset-0 flex items-center justify-center bg-charcoal/0 transition-colors duration-300 group-hover:bg-charcoal/12">
            <span className="flex h-10 w-10 items-center justify-center border border-white/80 bg-white/70 text-[10px] font-semibold uppercase tracking-[0.2em] text-charcoal opacity-0 backdrop-blur-sm transition-opacity duration-300 group-hover:opacity-100">
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.6">
                <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                <circle cx="12" cy="12" r="3" />
              </svg>
            </span>
          </div>
        </div>

        {showSaleLabel || product.fullyOutOfStock ? (
          <div className="absolute left-1.5 top-1 flex flex-col items-start gap-1">
            {showSaleLabel ? (
              <span className="border border-charcoal/10 bg-cream/95 px-1.5 py-0.5 text-[8px] font-medium uppercase tracking-[0.08em] text-charcoal/58">
                {t(locale, 'shopPage.sale')}
              </span>
            ) : null}
            {product.fullyOutOfStock ? (
              <span className="border border-charcoal/10 bg-cream/95 px-1.5 py-0.5 text-[8px] font-medium uppercase tracking-[0.08em] text-charcoal/62">
                {t(locale, 'shopPage.outOfStock')}
              </span>
            ) : null}
          </div>
        ) : null}
      </Link>

      <div className="flex flex-1 flex-col gap-2.5 px-0 pb-0 pt-2.5 sm:gap-3 sm:pt-3">
        <div className="space-y-1">
          <Link dir="ltr" href={`/product/${product.slug}`} className="block text-[13px] font-medium leading-5 text-charcoal transition-colors hover:text-charcoal/70">
            {product.nameFr}
          </Link>
          <div className="flex items-center gap-2 text-[12px] text-charcoal">
            <span className="font-medium">{formatCurrency(currentPrice, locale)}</span>
            {compareAtPrice ? <span className="text-charcoal/32 line-through">{formatCurrency(compareAtPrice, locale)}</span> : null}
          </div>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2">
          {product.colors.map((color) => {
            const colorHasStock = hasAvailableColor(product, color.nameFr);
            const active = selectedColor === color.nameFr;

            return (
              <button
                key={`${product.id}-${color.nameFr}`}
                type="button"
                disabled={!colorHasStock}
                aria-label={`${t(locale, 'shopPage.color')}: ${locale === 'ar' ? color.nameAr : color.nameFr}`}
                onClick={() => {
                  if (!colorHasStock) {
                    return;
                  }

                  setSelectedColor(color.nameFr);
                }}
                className={cn(
                  'relative h-[18px] w-[18px] border transition-all sm:h-4 sm:w-4',
                  active ? 'border-charcoal' : 'border-charcoal/18',
                  !colorHasStock && 'cursor-not-allowed opacity-35'
                )}
              >
                <span className="absolute inset-[2px]" style={{ backgroundColor: color.hex ?? '#d7cdc2' }} />
              </button>
            );
          })}
        </div>

        <Link
          href={`/product/${product.slug}`}
          className={cn(
            'mt-auto inline-flex items-center justify-center min-h-[2.75rem] border border-charcoal/12 px-4 py-2.5 text-[11px] font-medium uppercase tracking-[0.18em] text-charcoal transition-colors sm:py-3',
            product.fullyOutOfStock ? 'cursor-not-allowed text-charcoal/30 opacity-40 pointer-events-none' : 'hover:bg-charcoal hover:text-cream'
          )}
        >
          {product.fullyOutOfStock ? t(locale, 'shopPage.outOfStock') : (locale === 'ar' ? 'اشتري الآن' : 'Acheter maintenant')}
        </Link>
      </div>
    </article>
  );
}
