'use client';

import Image from 'next/image';
import Link from 'next/link';
import { buttonStyles } from '@/components/ui/button';
import { calculateOrderTotals } from '@/lib/calculations';
import { getProductVariantImageSrc } from '@/lib/product-images';
import { useCartStore } from '@/lib/stores/cart-store';
import { useLocaleStore } from '@/lib/stores/locale-store';
import { t } from '@/lib/i18n';
import { isVariantSellable } from '@/lib/variant-utils';
import { useResolvedCartLines } from '@/lib/use-resolved-cart-lines';
import { formatCurrency } from '@/lib/utils';

export function CartPageView() {
  const locale = useLocaleStore((state) => state.locale);
  const { items, couponCode, updateQuantity, removeItem, setCouponCode } = useCartStore((state) => state);
  const { lines, isHydrating } = useResolvedCartLines(items);
  const totals = calculateOrderTotals(lines, '16', 'home_delivery', couponCode);
  const isLoadingCart = isHydrating && items.length > 0 && lines.length < items.length;

  return (
    <div className="grid gap-8 lg:grid-cols-[1.2fr_0.8fr]">
      <section className="space-y-4">
        {isLoadingCart ? (
          <div className="rounded-panel border border-charcoal/10 bg-white/75 p-10 text-center shadow-card">
            <p className="text-lg text-charcoal/70">
              {locale === 'ar' ? 'جاري تحميل السلة...' : 'Chargement du panier...'}
            </p>
          </div>
        ) : lines.length === 0 ? (
          <div className="rounded-panel border border-charcoal/10 bg-white/75 p-10 text-center shadow-card">
            <p className="text-lg text-charcoal/70">Your cart is currently empty.</p>
            <div className="mt-6">
              <Link href="/shop" className={buttonStyles({})}>{t(locale, 'nav.shop')}</Link>
            </div>
          </div>
        ) : (
          lines.map((line) => {
            const imageSrc = getProductVariantImageSrc(line.product, line.variant.color_fr);

            return (
              <div key={line.variantId} className="grid gap-5 rounded-panel border border-charcoal/10 bg-white/75 p-5 shadow-card sm:grid-cols-[160px_1fr]">
                <div className="relative aspect-[0.8] w-full overflow-hidden bg-[#f3ece3]">
                  <Image
                    src={imageSrc}
                    alt={locale === 'ar' ? line.product.name_ar : line.product.name_fr}
                    fill
                    sizes="(min-width: 640px) 160px, 100vw"
                    className="object-cover object-center"
                  />
                </div>
                <div className="flex flex-col gap-4 sm:flex-row sm:justify-between">
                  <div className="space-y-2">
                    <h2 className="text-xl font-medium text-charcoal">{locale === 'ar' ? line.product.name_ar : line.product.name_fr}</h2>
                    <p className="text-sm text-charcoal/60">{locale === 'ar' ? line.variant.color_ar : line.variant.color_fr} • {line.variant.size}</p>
                    <p className="text-sm text-charcoal/60">{formatCurrency(line.variant.price, locale)}</p>
                  </div>
                  <div className="space-y-4">
                    <div className="inline-flex items-center rounded-pill border border-charcoal/10 bg-cream p-1">
                      <button type="button" className="px-3 py-2" onClick={() => updateQuantity(line.variantId, line.quantity - 1)}>-</button>
                      <span className="min-w-10 text-center text-sm">{line.quantity}</span>
                      <button
                        type="button"
                        disabled={!isVariantSellable(line.variant) || line.quantity >= line.variant.stockQuantity}
                        className="px-3 py-2 disabled:cursor-not-allowed disabled:text-charcoal/30"
                        onClick={() => updateQuantity(line.variantId, line.quantity + 1)}
                      >
                        +
                      </button>
                    </div>
                    <button type="button" className="block text-sm text-charcoal/50" onClick={() => removeItem(line.variantId)}>
                      Remove
                    </button>
                    <p className="text-sm font-medium text-charcoal">{formatCurrency(line.variant.price * line.quantity, locale)}</p>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </section>
      <aside className="space-y-5 lg:sticky lg:top-28 lg:self-start">
        <div className="rounded-panel border border-charcoal/10 bg-white/85 p-6 shadow-card">
          <h2 className="text-lg font-medium text-charcoal">{t(locale, 'common.orderSummary')}</h2>
          <div className="mt-4 space-y-3 text-sm text-charcoal/70">
            <div className="flex items-center justify-between"><span>{t(locale, 'common.subtotal')}</span><span>{formatCurrency(totals.subtotal, locale)}</span></div>
            <div className="flex items-center justify-between"><span>{t(locale, 'common.shipping')}</span><span>{formatCurrency(totals.shippingFee, locale)}</span></div>
            <div className="flex items-center justify-between"><span>{t(locale, 'common.discount')}</span><span>- {formatCurrency(totals.discount, locale)}</span></div>
            <div className="flex items-center justify-between"><span>{t(locale, 'common.noTaxes')}</span><span>0</span></div>
          </div>
          <div className="mt-4 rounded-[22px] bg-cream p-4">
            <label className="block text-xs uppercase tracking-[0.2em] text-charcoal/50">Promo code</label>
            <input
              className="mt-3 w-full rounded-[18px] border border-charcoal/10 bg-white px-4 py-3"
              placeholder="RAMADAN10"
              value={couponCode ?? ''}
              onChange={(event) => setCouponCode(event.target.value || undefined)}
            />
          </div>
          <div className="mt-6 flex items-center justify-between border-t border-charcoal/10 pt-4 text-base font-medium text-charcoal">
            <span>{t(locale, 'common.total')}</span>
            <span>{formatCurrency(totals.total, locale)}</span>
          </div>
          <div className="mt-6">
            <Link href="/checkout" className={buttonStyles({ fullWidth: true })}>{t(locale, 'nav.checkout')}</Link>
          </div>
        </div>
      </aside>
    </div>
  );
}
