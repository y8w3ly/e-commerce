'use client';

import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import { CheckoutForm } from '@/components/store/checkout-form';
import { getVariantState } from '@/lib/calculations';
import { t } from '@/lib/i18n';
import { getProductImageGalleryByColor, getProductImageSet } from '@/lib/product-images';
import { useLocaleStore } from '@/lib/stores/locale-store';
import { getPreferredVariant, getVariantCompareAtPrice, isVariantSellable } from '@/lib/variant-utils';
import { cn, formatCurrency } from '@/lib/utils';
import { cacheProduct } from '@/lib/product-cache';
import type { CartLine, CatalogColor, CheckoutConfig, Product } from '@/lib/types';

function getFirstAvailableColor(variants: Product['variants']) {
    return variants.find((variant) => isVariantSellable(variant))?.color_fr ?? variants[0]?.color_fr ?? '';
}

function getFirstAvailableSize(variants: Product['variants'], color: string) {
    return variants.find((variant) => variant.color_fr === color && isVariantSellable(variant))?.size ?? '';
}

function MinusIcon() {
    return (
        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
            <path d="M5 12h14" />
        </svg>
    );
}

function PlusIcon() {
    return (
        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
            <path d="M12 5v14M5 12h14" />
        </svg>
    );
}

interface UnitSpec {
    color: string;
    size: string;
}

export function ProductDetailView({
    product,
    colorDefinitions,
    checkoutConfig
}: {
    product: Product;
    colorDefinitions: CatalogColor[];
    checkoutConfig?: CheckoutConfig;
}) {
    const locale = useLocaleStore((state) => state.locale);
    const router = useRouter();
    const [activeImage, setActiveImage] = useState(0);
    const [selectedColor, setSelectedColor] = useState(() => getFirstAvailableColor(product.variants));
    const [selectedSize, setSelectedSize] = useState(() => getFirstAvailableSize(product.variants, getFirstAvailableColor(product.variants)));
    const [quantity, setQuantity] = useState(1);
    const [unitSpecs, setUnitSpecs] = useState<UnitSpec[]>([]);
    const [orderSubmitted, setOrderSubmitted] = useState(false);

    useEffect(() => {
        cacheProduct(product);
    }, [product]);

    const galleryByColor = useMemo(() => getProductImageGalleryByColor(product), [product]);
    const fallbackGallery = useMemo(() => getProductImageSet(galleryByColor), [galleryByColor]);

    const colorDefinitionMap = useMemo(
        () =>
            new Map(
                colorDefinitions.map((color) => [
                    color.name_fr,
                    {
                        hex: color.hex,
                        nameAr: color.name_ar
                    }
                ])
            ),
        [colorDefinitions]
    );

    const availableColors = useMemo(
        () =>
            Array.from(
                new Map(
                    product.variants.map((variant) => [
                        variant.color_fr,
                        {
                            colorFr: variant.color_fr,
                            colorAr: variant.color_ar,
                            hasStock: product.variants.some((candidate) => candidate.color_fr === variant.color_fr && isVariantSellable(candidate)),
                            hex: colorDefinitionMap.get(variant.color_fr)?.hex ?? '#d7cabd'
                        }
                    ])
                ).values()
            ),
        [colorDefinitionMap, product.variants]
    );

    const sizes = useMemo(() => Array.from(new Set(product.variants.map((variant) => variant.size))), [product.variants]);

    const selectedVariant = useMemo(
        () => product.variants.find((variant) => variant.color_fr === selectedColor && variant.size === selectedSize),
        [product.variants, selectedColor, selectedSize]
    );

    const displayVariant = useMemo(() => {
        const variantsForColor = product.variants.filter((variant) => variant.color_fr === selectedColor);

        return (
            selectedVariant ??
            getPreferredVariant(variantsForColor) ??
            variantsForColor[0] ??
            getPreferredVariant(product.variants) ??
            product.variants[0]
        );
    }, [product.variants, selectedColor, selectedVariant]);

    const activeGallery = galleryByColor[selectedColor] ?? fallbackGallery;
    const compareAtPrice = getVariantCompareAtPrice(displayVariant);
    const title = locale === 'ar' ? product.name_ar : product.name_fr;
    const shortDescription = locale === 'ar' ? product.short_description_ar : product.short_description_fr;

    // Sync unit specs when quantity changes
    useEffect(() => {
        if (quantity <= 1) {
            setUnitSpecs([]);
            return;
        }
        setUnitSpecs((prev) => {
            const next: UnitSpec[] = [];
            for (let i = 0; i < quantity; i++) {
                next.push(prev[i] ?? { color: selectedColor, size: selectedSize });
            }
            return next;
        });
    }, [quantity, selectedColor, selectedSize]);

    useEffect(() => {
        const initialColor = getFirstAvailableColor(product.variants);
        setSelectedColor(initialColor);
        setSelectedSize(getFirstAvailableSize(product.variants, initialColor));
        setActiveImage(0);
        setQuantity(1);
    }, [product.id, product.variants]);

    useEffect(() => {
        setActiveImage(0);
    }, [selectedColor]);

    useEffect(() => {
        const colorHasStock = availableColors.some((color) => color.colorFr === selectedColor && color.hasStock);

        if (!colorHasStock) {
            const fallbackColor = availableColors.find((color) => color.hasStock)?.colorFr ?? availableColors[0]?.colorFr ?? '';
            if (fallbackColor && fallbackColor !== selectedColor) {
                setSelectedColor(fallbackColor);
            }
            return;
        }

        const sizeIsSellable = product.variants.some(
            (variant) => variant.color_fr === selectedColor && variant.size === selectedSize && isVariantSellable(variant)
        );

        if (sizeIsSellable) return;

        const fallbackSize =
            getFirstAvailableSize(product.variants, selectedColor) ??
            product.variants.find((variant) => variant.color_fr === selectedColor)?.size ??
            '';

        if (fallbackSize && fallbackSize !== selectedSize) {
            setSelectedSize(fallbackSize);
        }
    }, [availableColors, product.variants, selectedColor, selectedSize]);

    useEffect(() => {
        if (activeImage < activeGallery.length) return;
        setActiveImage(0);
    }, [activeGallery.length, activeImage]);

    // Build CartLine[] for CheckoutForm from the selected product+variant+quantity
    const directLineItems = useMemo<CartLine[]>(() => {
        if (!checkoutConfig) return [];

        if (quantity <= 1) {
            if (!displayVariant) return [];
            return [
                {
                    productId: product.id,
                    variantId: displayVariant.id,
                    quantity: 1,
                    product,
                    variant: displayVariant
                }
            ];
        }

        // Group unit specs by variantId
        const grouped = new Map<string, { variantId: string; quantity: number; variant: Product['variants'][number] }>();
        for (const spec of unitSpecs) {
            const variant = product.variants.find((v) => v.color_fr === spec.color && v.size === spec.size);
            if (!variant) continue;
            const existing = grouped.get(variant.id);
            if (existing) {
                existing.quantity++;
            } else {
                grouped.set(variant.id, { variantId: variant.id, quantity: 1, variant });
            }
        }

        return Array.from(grouped.values()).map(({ variantId, quantity: qty, variant }) => ({
            productId: product.id,
            variantId,
            quantity: qty,
            product,
            variant
        }));
    }, [checkoutConfig, product, displayVariant, quantity, unitSpecs]);

    const handleOrderSubmitted = () => {
        setOrderSubmitted(true);
    };

    if (!displayVariant) return null;

    const canBuy = isVariantSellable(selectedVariant);

    return (
        <div className="space-y-3 md:space-y-4">
            <div className="flex">
                <button
                    type="button"
                    onClick={() => {
                        if (typeof window !== 'undefined' && window.history.length > 1) {
                            router.back();
                            return;
                        }
                        router.push('/shop');
                    }}
                    className="inline-flex items-center gap-2 border border-charcoal/12 bg-white px-3 py-2 text-[11px] uppercase tracking-[0.18em] text-charcoal transition-colors hover:border-charcoal/24"
                >
                    <span aria-hidden="true">{locale === 'ar' ? '→' : '←'}</span>
                    <span>{t(locale, 'productPage.back')}</span>
                </button>
            </div>

            <section className="grid gap-6 lg:grid-cols-[minmax(0,1.85fr)_minmax(20rem,0.88fr)] lg:items-start lg:gap-8">
                {/* Mobile: title above images */}
                <div className="order-1 lg:hidden">
                    <div className="space-y-3">
                        <div className="flex items-start justify-between gap-4">
                            <div className="min-w-0 space-y-2">
                                <h1 className="text-[1.45rem] font-medium leading-tight tracking-[-0.03em] text-charcoal">
                                    {title}
                                </h1>
                                <p className="max-w-md text-[13px] leading-6 text-charcoal/68">{shortDescription}</p>
                            </div>
                            <div className="shrink-0 text-right">
                                <p className="text-lg font-medium tracking-[-0.02em] text-charcoal">
                                    {formatCurrency(displayVariant.price, locale)}
                                </p>
                                {compareAtPrice ? (
                                    <p className="mt-1 text-xs text-charcoal/40 line-through">{formatCurrency(compareAtPrice, locale)}</p>
                                ) : null}
                            </div>
                        </div>
                        <p className="text-[10px] uppercase tracking-[0.22em] text-charcoal/50">{getVariantState(displayVariant, locale)}</p>
                    </div>
                </div>

                {/* Image gallery */}
                <div className="order-2 space-y-3 lg:order-1 lg:space-y-4">
                    <div className="relative overflow-hidden bg-almond">
                        <div className="relative aspect-[0.84] min-h-[22rem] w-full sm:aspect-[0.9] sm:min-h-[28rem] lg:min-h-[44rem]">
                            <Image
                                key={`${product.id}-${selectedColor}-${activeImage}`}
                                src={activeGallery[activeImage] ?? fallbackGallery[0]}
                                alt={`${title} ${activeImage + 1}`}
                                fill
                                sizes="(min-width: 1024px) 68vw, 100vw"
                                className="object-contain p-2 sm:p-3 lg:p-4"
                                priority
                            />
                        </div>
                        {activeGallery.length > 1 ? (
                            <>
                                <button
                                    type="button"
                                    aria-label={t(locale, 'productPage.previousImage')}
                                    onClick={() => setActiveImage((current) => (current === 0 ? activeGallery.length - 1 : current - 1))}
                                    className="absolute left-3 top-1/2 inline-flex h-10 w-10 -translate-y-1/2 items-center justify-center border border-charcoal/15 bg-white/88 text-lg text-charcoal transition-colors hover:bg-white"
                                >
                                    ‹
                                </button>
                                <button
                                    type="button"
                                    aria-label={t(locale, 'productPage.nextImage')}
                                    onClick={() => setActiveImage((current) => (current + 1) % activeGallery.length)}
                                    className="absolute right-3 top-1/2 inline-flex h-10 w-10 -translate-y-1/2 items-center justify-center border border-charcoal/15 bg-white/88 text-lg text-charcoal transition-colors hover:bg-white"
                                >
                                    ›
                                </button>
                                <div className="absolute right-3 top-3 border border-charcoal/10 bg-white/90 px-2 py-1 text-[10px] uppercase tracking-[0.22em] text-charcoal/55">
                                    {activeImage + 1} / {activeGallery.length}
                                </div>
                            </>
                        ) : null}
                        <div className="absolute left-3 top-3 flex flex-wrap gap-2">
                            {product.isNew ? (
                                <span className="border border-charcoal/15 bg-white/90 px-2 py-1 text-[10px] uppercase tracking-[0.18em] text-charcoal">
                                    {t(locale, 'productPage.new')}
                                </span>
                            ) : null}
                            {product.promotionLabel_fr && compareAtPrice ? (
                                <span className="border border-charcoal/15 bg-[#f6ece1] px-2 py-1 text-[10px] uppercase tracking-[0.12em] text-charcoal">
                                    {locale === 'ar' ? product.promotionLabel_ar : product.promotionLabel_fr}
                                </span>
                            ) : null}
                        </div>
                    </div>

                    {activeGallery.length > 1 ? (
                        <div className="grid grid-cols-4 gap-1.5 sm:gap-2 lg:gap-3">
                            {activeGallery.map((imageSrc, index) => (
                                <button
                                    key={`${product.id}-${selectedColor}-thumb-${index}`}
                                    type="button"
                                    onClick={() => setActiveImage(index)}
                                    className={cn(
                                        'relative aspect-[0.82] overflow-hidden border bg-almond/70 transition-colors',
                                        activeImage === index ? 'border-charcoal' : 'border-charcoal/10'
                                    )}
                                >
                                    <Image
                                        src={imageSrc}
                                        alt={`${title} ${index + 1}`}
                                        fill
                                        sizes="(min-width: 1024px) 14vw, 24vw"
                                        className="object-contain p-1"
                                    />
                                </button>
                            ))}
                        </div>
                    ) : null}
                </div>

                {/* Right sidebar: info + checkout */}
                <div className="order-3 lg:order-2 lg:sticky lg:top-24">
                    <div className="space-y-5 lg:pl-2">
                        {/* Desktop: title */}
                        <div className="hidden space-y-4 border-b border-charcoal/10 pb-4 lg:block">
                            <div className="flex items-start justify-between gap-4 lg:block">
                                <div className="min-w-0 space-y-2">
                                    <h1 className="text-[1.45rem] font-medium leading-tight tracking-[-0.03em] text-charcoal lg:text-[1.95rem]">
                                        {title}
                                    </h1>
                                    <p className="max-w-md text-[13px] leading-6 text-charcoal/68">{shortDescription}</p>
                                </div>
                                <div className="shrink-0 text-right lg:mt-4 lg:text-left">
                                    <p className="text-lg font-medium tracking-[-0.02em] text-charcoal lg:text-[1.35rem]">
                                        {formatCurrency(displayVariant.price, locale)}
                                    </p>
                                    {compareAtPrice ? (
                                        <p className="mt-1 text-xs text-charcoal/40 line-through">{formatCurrency(compareAtPrice, locale)}</p>
                                    ) : null}
                                </div>
                            </div>
                            <p className="text-[10px] uppercase tracking-[0.22em] text-charcoal/50">{getVariantState(displayVariant, locale)}</p>
                        </div>

                        <div className="space-y-5">
                            {/* Color selection */}
                            <div className="space-y-2.5">
                                <div className="flex items-center justify-between gap-4 text-[11px] uppercase tracking-[0.18em] text-charcoal/48">
                                    <span>{t(locale, 'shopPage.color')}</span>
                                    <span className="text-charcoal/65">
                                        {locale === 'ar'
                                            ? availableColors.find((color) => color.colorFr === selectedColor)?.colorAr ?? selectedColor
                                            : selectedColor}
                                    </span>
                                </div>
                                <div className="flex flex-wrap gap-2">
                                    {availableColors.map((color) => {
                                        const localizedColor = locale === 'ar' ? color.colorAr : color.colorFr;
                                        return (
                                            <button
                                                key={color.colorFr}
                                                type="button"
                                                disabled={!color.hasStock}
                                                onClick={() => {
                                                    if (!color.hasStock) return;
                                                    setSelectedColor(color.colorFr);
                                                }}
                                                className={cn(
                                                    'inline-flex min-w-[5.4rem] items-center gap-2 border px-3 py-2 text-left text-sm transition-colors',
                                                    selectedColor === color.colorFr
                                                        ? 'border-charcoal bg-[#f5ede3] text-charcoal'
                                                        : 'border-charcoal/12 bg-white text-charcoal hover:border-charcoal/28',
                                                    !color.hasStock && 'cursor-not-allowed border-charcoal/8 text-charcoal/28'
                                                )}
                                            >
                                                <span className="h-3.5 w-3.5 border border-charcoal/12" style={{ backgroundColor: color.hex }} />
                                                <span className="truncate text-[13px]">{localizedColor}</span>
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>

                            {/* Size selection */}
                            <div className="space-y-2.5">
                                <div className="flex items-center justify-between gap-4 text-[11px] uppercase tracking-[0.18em] text-charcoal/48">
                                    <span>{t(locale, 'shopPage.size')}</span>
                                    <button type="button" className="text-[11px] tracking-[0.08em] text-charcoal/56">
                                        {t(locale, 'common.sizeGuide')}
                                    </button>
                                </div>
                                <div className="grid grid-cols-4 gap-2 xs:grid-cols-5 sm:grid-cols-6 lg:grid-cols-4">
                                    {sizes.map((size) => {
                                        const variant = product.variants.find((item) => item.color_fr === selectedColor && item.size === size);
                                        const sizeIsSellable = isVariantSellable(variant);
                                        return (
                                            <button
                                                key={size}
                                                type="button"
                                                disabled={!sizeIsSellable}
                                                onClick={() => setSelectedSize(size)}
                                                className={cn(
                                                    'border px-3 py-3 text-sm transition-colors',
                                                    selectedSize === size ? 'border-charcoal bg-charcoal text-cream' : 'border-charcoal/12 bg-white text-charcoal',
                                                    !sizeIsSellable && 'cursor-not-allowed border-charcoal/8 text-charcoal/28'
                                                )}
                                            >
                                                {size}
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>

                            {/* Quantity selector */}
                            <div className="space-y-2.5">
                                <div className="text-[11px] uppercase tracking-[0.18em] text-charcoal/48">
                                    {locale === 'ar' ? 'الكمية' : 'Quantité'}
                                </div>
                                <div className="flex items-center gap-0">
                                    <button
                                        type="button"
                                        disabled={quantity <= 1}
                                        onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                                        className="flex h-10 w-10 items-center justify-center border border-charcoal/15 bg-white text-charcoal transition-colors hover:bg-charcoal/5 disabled:cursor-not-allowed disabled:opacity-40"
                                        aria-label="Diminuer la quantité"
                                    >
                                        <MinusIcon />
                                    </button>
                                    <div className="flex h-10 min-w-[3rem] items-center justify-center border-y border-charcoal/15 bg-white px-4 text-sm font-medium text-charcoal">
                                        {quantity}
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => setQuantity((q) => q + 1)}
                                        className="flex h-10 w-10 items-center justify-center border border-charcoal/15 bg-white text-charcoal transition-colors hover:bg-charcoal/5"
                                        aria-label="Augmenter la quantité"
                                    >
                                        <PlusIcon />
                                    </button>
                                </div>
                            </div>

                            {/* Per-unit color/size when qty > 1 */}
                            {quantity > 1 ? (
                                <div className="space-y-3 rounded-none border border-charcoal/12 bg-[#faf8f6] p-4">
                                    <p className="text-[11px] uppercase tracking-[0.18em] text-charcoal/60">
                                        {locale === 'ar'
                                            ? 'حدد اللون والمقاس لكل وحدة'
                                            : 'Précisez la couleur et la taille pour chaque unité'}
                                    </p>
                                    <div className="space-y-4">
                                        {unitSpecs.map((spec, idx) => (
                                            <div key={idx} className="space-y-3 border-b border-charcoal/8 pb-3 last:border-b-0 last:pb-0">
                                                <p className="text-xs font-medium text-charcoal/70">
                                                    {locale === 'ar' ? `الوحدة ${idx + 1}` : `Unité ${idx + 1}`}
                                                </p>
                                                {/* Color for this unit */}
                                                <div className="space-y-1.5">
                                                    <p className="text-[10px] uppercase tracking-[0.14em] text-charcoal/40">
                                                        {t(locale, 'shopPage.color')}
                                                    </p>
                                                    <div className="flex flex-wrap gap-1.5">
                                                        {availableColors.map((color) => (
                                                            <button
                                                                key={color.colorFr}
                                                                type="button"
                                                                disabled={!color.hasStock}
                                                                onClick={() => {
                                                                    if (!color.hasStock) return;
                                                                    const newSpecs = [...unitSpecs];
                                                                    newSpecs[idx] = {
                                                                        ...newSpecs[idx],
                                                                        color: color.colorFr,
                                                                        // Reset size when color changes
                                                                        size: getFirstAvailableSize(product.variants, color.colorFr) || sizes[0] || ''
                                                                    };
                                                                    setUnitSpecs(newSpecs);
                                                                }}
                                                                title={locale === 'ar' ? color.colorAr : color.colorFr}
                                                                className={cn(
                                                                    'relative h-6 w-6 border transition-all',
                                                                    spec.color === color.colorFr ? 'border-charcoal ring-1 ring-charcoal ring-offset-1' : 'border-charcoal/18',
                                                                    !color.hasStock && 'cursor-not-allowed opacity-30'
                                                                )}
                                                            >
                                                                <span className="absolute inset-[2px]" style={{ backgroundColor: color.hex }} />
                                                            </button>
                                                        ))}
                                                    </div>
                                                </div>
                                                {/* Size for this unit */}
                                                <div className="space-y-1.5">
                                                    <p className="text-[10px] uppercase tracking-[0.14em] text-charcoal/40">
                                                        {t(locale, 'shopPage.size')}
                                                    </p>
                                                    <div className="flex flex-wrap gap-1.5">
                                                        {sizes.map((size) => {
                                                            const variant = product.variants.find(
                                                                (v) => v.color_fr === spec.color && v.size === size
                                                            );
                                                            const sellable = isVariantSellable(variant);
                                                            return (
                                                                <button
                                                                    key={size}
                                                                    type="button"
                                                                    disabled={!sellable}
                                                                    onClick={() => {
                                                                        if (!sellable) return;
                                                                        const newSpecs = [...unitSpecs];
                                                                        newSpecs[idx] = { ...newSpecs[idx], size };
                                                                        setUnitSpecs(newSpecs);
                                                                    }}
                                                                    className={cn(
                                                                        'border px-2.5 py-1.5 text-xs transition-colors',
                                                                        spec.size === size
                                                                            ? 'border-charcoal bg-charcoal text-cream'
                                                                            : 'border-charcoal/14 bg-white text-charcoal',
                                                                        !sellable && 'cursor-not-allowed border-charcoal/8 text-charcoal/28'
                                                                    )}
                                                                >
                                                                    {size}
                                                                </button>
                                                            );
                                                        })}
                                                    </div>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            ) : null}

                            {/* Direct Checkout Form */}
                            {checkoutConfig ? (
                                <div className="border-t border-charcoal/10 pt-5">
                                    {!canBuy && quantity <= 1 ? (
                                        <p className="text-[13px] text-charcoal/55">
                                            {t(locale, 'shopPage.outOfStock')}
                                        </p>
                                    ) : (
                                        <CheckoutForm
                                            checkoutConfig={checkoutConfig}
                                            directLineItems={directLineItems}
                                            onOrderSubmitted={handleOrderSubmitted}
                                        />
                                    )}
                                </div>
                            ) : (
                                <div className="border-t border-charcoal/10 pt-4">
                                    <p className="text-[12px] leading-5 text-charcoal/58">{t(locale, 'common.codOnly')}</p>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </section>
        </div>
    );
}
