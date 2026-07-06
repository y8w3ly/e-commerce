'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useRef } from 'react';
import { Button, buttonStyles } from '@/components/ui/button';
import { t } from '@/lib/i18n';
import { getProductVariantImageSrc } from '@/lib/product-images';
import { useCartStore } from '@/lib/stores/cart-store';
import { useLocaleStore } from '@/lib/stores/locale-store';
import { getVariantCompareAtPrice, isVariantSellable } from '@/lib/variant-utils';
import { useResolvedCartLines } from '@/lib/use-resolved-cart-lines';
import { cn, formatCurrency, getDirection } from '@/lib/utils';

function CloseIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round">
      <path d="M6 6l12 12" />
      <path d="M18 6L6 18" />
    </svg>
  );
}

function MinusIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="h-[13px] w-[13px]" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round">
      <path d="M6 12h12" />
    </svg>
  );
}

function PlusIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="h-[13px] w-[13px]" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round">
      <path d="M12 6v12" />
      <path d="M6 12h12" />
    </svg>
  );
}

export function StorefrontCartDrawer() {
  const locale = useLocaleStore((state) => state.locale);
  const items = useCartStore((state) => state.items);
  const isDrawerOpen = useCartStore((state) => state.isDrawerOpen);
  const closeDrawer = useCartStore((state) => state.closeDrawer);
  const clearCart = useCartStore((state) => state.clearCart);
  const openDrawer = useCartStore((state) => state.openDrawer);
  const updateQuantity = useCartStore((state) => state.updateQuantity);
  const removeItem = useCartStore((state) => state.removeItem);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const direction = getDirection(locale);
  const { lines, isHydrating } = useResolvedCartLines(items);
  const subtotal = lines.reduce((sum, line) => sum + line.variant.price * line.quantity, 0);
  const isLoadingCart = isHydrating && items.length > 0 && lines.length < items.length;
  const checkoutButtonClass =
    '!rounded-none border-charcoal/12 bg-[#efe4d8] px-4 py-3.5 text-[12px] uppercase tracking-[0.18em] text-charcoal hover:translate-y-0 hover:bg-[#e8dccf]';

  useEffect(() => {
    if (isDrawerOpen) {
      closeButtonRef.current?.focus();
    }
  }, [isDrawerOpen]);

  return (
    <div
      inert={!isDrawerOpen}
      aria-hidden={!isDrawerOpen}
      className={cn(
        'fixed inset-0 z-[60] transition-opacity duration-300',
        isDrawerOpen ? 'pointer-events-auto opacity-100' : 'pointer-events-none opacity-0'
      )}
    >
      <button
        type="button"
        aria-label={t(locale, 'cartDrawer.close')}
        onClick={closeDrawer}
        className="absolute inset-0 bg-charcoal/22"
      />

      <aside
        id="storefront-cart-drawer"
        role="dialog"
        aria-modal="true"
        aria-labelledby="storefront-cart-drawer-title"
        dir={direction}
        className={cn(
          'absolute right-0 top-0 flex h-full w-full max-w-[100vw] flex-col bg-[#fbf8f3] text-charcoal transition-transform duration-300 sm:max-w-[28rem]',
          isDrawerOpen ? 'translate-x-0' : 'translate-x-full'
        )}
      >
        <div className="flex h-full flex-col">
          <div className="flex items-center justify-between border-b border-charcoal/8 px-5 py-4 sm:px-6">
            <h2 id="storefront-cart-drawer-title" className="text-[19px] font-medium tracking-[-0.01em] text-charcoal">
              {t(locale, 'cartDrawer.title')}
            </h2>
            <button
              ref={closeButtonRef}
              type="button"
              aria-label={t(locale, 'cartDrawer.close')}
              onClick={closeDrawer}
              className="inline-flex h-9 w-9 items-center justify-center text-charcoal/74 transition-opacity hover:opacity-65"
            >
              <CloseIcon />
            </button>
          </div>

          {isLoadingCart ? (
            <div className="flex flex-1 flex-col justify-center px-5 py-12 sm:px-6">
              <h3 className="text-[18px] font-medium tracking-[-0.01em] text-charcoal">
                {locale === 'ar' ? 'جاري تحميل السلة' : 'Chargement du panier'}
              </h3>
              <p className="mt-2 max-w-[24ch] text-sm leading-6 text-charcoal/58">
                {locale === 'ar'
                  ? 'نسترجع تفاصيل المنتجات المحفوظة بعد التحديث.'
                  : 'Nous rechargeons les produits du panier apres le rafraichissement.'}
              </p>
            </div>
          ) : lines.length === 0 ? (
            <>
              <div className={cn('flex flex-1 flex-col justify-center px-5 py-12 sm:px-6', locale === 'ar' ? 'text-right' : 'text-left')}>
                <h3 className="text-[18px] font-medium tracking-[-0.01em] text-charcoal">{t(locale, 'cartDrawer.empty')}</h3>
                <p className="mt-2 max-w-[24ch] text-sm leading-6 text-charcoal/58">{t(locale, 'cartDrawer.emptyBody')}</p>
              </div>
              <div className="border-t border-charcoal/8 px-5 py-5 sm:px-6">
                <Link
                  href="/checkout"
                  onClick={closeDrawer}
                  className={buttonStyles({
                    variant: 'secondary',
                    fullWidth: true,
                    className: checkoutButtonClass
                  })}
                >
                  {t(locale, 'cartDrawer.checkout')}
                </Link>
              </div>
            </>
          ) : (
            <>
              <div className="flex-1 overflow-y-auto px-5 py-5 sm:px-6">
                <div className="space-y-5">
                  {lines.map((line) => {
                    const productName = locale === 'ar' ? line.product.name_ar : line.product.name_fr;
                    const color = locale === 'ar' ? line.variant.color_ar : line.variant.color_fr;
                    const lineTotal = line.variant.price * line.quantity;
                    const hasPromotion = Boolean(line.variant.compareAtPrice && line.variant.compareAtPrice > line.variant.price);
                    const imageSrc = getProductVariantImageSrc(line.product, line.variant.color_fr);

                    return (
                      <article key={line.variantId} className="border-b border-charcoal/8 pb-5 last:border-b-0 last:pb-0">
                        <div className={cn('flex gap-4', locale === 'ar' && 'flex-row-reverse')}>
                          <Link href={`/product/${line.product.slug}`} onClick={closeDrawer} className="shrink-0">
                            <div className="relative h-28 w-20 overflow-hidden bg-[#f3ece3]">
                              <Image
                                src={imageSrc}
                                alt={productName}
                                fill
                                sizes="80px"
                                className="object-cover object-center"
                              />
                            </div>
                          </Link>

                          <div className={cn('min-w-0 flex-1', locale === 'ar' ? 'text-right' : 'text-left')}>
                            <div className="space-y-1.5">
                              <Link
                                href={`/product/${line.product.slug}`}
                                onClick={closeDrawer}
                                className="block text-[13px] font-medium leading-5 text-charcoal transition-colors hover:text-charcoal/68"
                              >
                                {productName}
                              </Link>
                              <p className="text-[11px] uppercase tracking-[0.16em] text-charcoal/42">
                                {color} {t(locale, 'cartDrawer.detailsSeparator')} {line.variant.size}
                              </p>
                              <div className={cn('flex flex-wrap items-center gap-2 text-[12px]', locale === 'ar' && 'justify-end')}>
                                <span className="font-medium text-charcoal">{formatCurrency(line.variant.price, locale)}</span>
                                {hasPromotion ? (
                                  <span className="text-charcoal/34 line-through">{formatCurrency(getVariantCompareAtPrice(line.variant) ?? 0, locale)}</span>
                                ) : null}
                              </div>
                            </div>

                            <div className={cn('mt-4 flex items-end justify-between gap-4', locale === 'ar' && 'flex-row-reverse')}>
                              <div className="inline-flex items-center border border-charcoal/12 bg-white">
                                <button
                                  type="button"
                                  aria-label={t(locale, 'cartDrawer.decreaseQuantity')}
                                  disabled={line.quantity <= 1}
                                  onClick={() => updateQuantity(line.variantId, line.quantity - 1)}
                                  className="inline-flex h-8 w-8 items-center justify-center text-charcoal transition-colors hover:bg-charcoal/4 disabled:cursor-not-allowed disabled:text-charcoal/24"
                                >
                                  <MinusIcon />
                                </button>
                                <span className="min-w-[2.25rem] px-2 text-center text-[12px] font-medium text-charcoal">{line.quantity}</span>
                                <button
                                  type="button"
                                  aria-label={t(locale, 'cartDrawer.increaseQuantity')}
                                  disabled={!isVariantSellable(line.variant) || line.quantity >= line.variant.stockQuantity}
                                  onClick={() => updateQuantity(line.variantId, line.quantity + 1)}
                                  className="inline-flex h-8 w-8 items-center justify-center text-charcoal transition-colors hover:bg-charcoal/4 disabled:cursor-not-allowed disabled:text-charcoal/24"
                                >
                                  <PlusIcon />
                                </button>
                              </div>

                              <div className={cn('flex flex-col gap-2', locale === 'ar' ? 'items-start text-left' : 'items-end text-right')}>
                                <button
                                  type="button"
                                  onClick={() => removeItem(line.variantId)}
                                  className="text-[11px] uppercase tracking-[0.16em] text-charcoal/44 transition-colors hover:text-charcoal"
                                >
                                  {t(locale, 'cartDrawer.remove')}
                                </button>
                                <p className="text-[12px] font-medium text-charcoal">{formatCurrency(lineTotal, locale)}</p>
                              </div>
                            </div>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              </div>

              <div className="border-t border-charcoal/8 px-5 py-5 sm:px-6">
                <div className="flex items-center justify-between gap-3 text-[12px] text-charcoal/62">
                  <span>{t(locale, 'common.subtotal')}</span>
                  <span className="text-[15px] font-medium text-charcoal">{formatCurrency(subtotal, locale)}</span>
                </div>
                <div className="mt-3 flex justify-end">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      clearCart();
                      openDrawer();
                    }}
                    className="!h-8 !rounded-none !border-charcoal/12 !bg-white !px-3 !text-[10px] !font-medium !uppercase !tracking-[0.18em] !text-charcoal hover:!bg-charcoal/5"
                  >
                    {t(locale, 'cartDrawer.emptyCart')}
                  </Button>
                </div>
                <Link
                  href="/checkout"
                  onClick={closeDrawer}
                  className={buttonStyles({
                    variant: 'secondary',
                    fullWidth: true,
                    className: `mt-4 ${checkoutButtonClass}`
                  })}
                >
                  {t(locale, 'cartDrawer.checkout')}
                </Link>
              </div>
            </>
          )}
        </div>
      </aside>
    </div>
  );
}
