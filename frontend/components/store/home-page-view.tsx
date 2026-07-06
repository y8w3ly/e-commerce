"use client";

import Image from "next/image";
import Link from "next/link";
import { ContactSection } from "@/components/store/contact-section";
import { StorefrontBannerSection } from "@/components/store/storefront-banner-section";
import { useLocaleStore } from "@/lib/stores/locale-store";
import {
    getPreferredVariant,
    getVariantCompareAtPrice,
} from "@/lib/variant-utils";
import type {
    Category,
    HomePageFeaturedProduct,
    StorefrontContactContent,
} from "@/lib/types";
import { formatCurrency, getDirection } from "@/lib/utils";

export function HomePageView({
    categories,
    featuredProducts,
    contactContent,
}: {
    categories: Category[];
    featuredProducts: HomePageFeaturedProduct[];
    contactContent: StorefrontContactContent;
}) {
    const locale = useLocaleStore((state) => state.locale);
    const quickShopCategories = categories.slice(0, 6);
    const isArabic = locale === "ar";

    const categoryImageMap: Record<string, string> = {
        tops: "/hauts.png",
        pantalons: "/pantalon.png",
        jupes: "/jupes.png",
        "dresses-jumpsuits": "/robes.png",
        outerwear: "/veste.png",
        ensembles: "/survettes.png",
    };

    const heroCopy = isArabic
        ? {
            brand: "ZAKI MODE",
            welcome: "مرحبًا بكم",
            support: "عبّروا عن أسلوبكم",
            cta: "ادخل إلى المتجر",
            alt: "حملة ZAKI MODE",
        }
        : {
            brand: "ZAKI MODE",
            welcome: "Bienvenue",
            support: "Faites votre style",
            cta: "Entrer dans la boutique",
            alt: "Campagne ZAKI MODE",
        };

    const boutiqueCopy = isArabic
        ? {
            eyebrow: "ZAKI MODE",
            title: "أسلوب نحبه، وجودة تدوم",
            body: "توصيل وطني، قطع عالية الجودة، اختيارات عصرية بعناية، وتجربة تسوق بسيطة وموثوقة.",
            highlights: [
                "توصيل وطني",
                "جودة عالية",
                "اختيارات عصرية",
                "تجربة موثوقة",
            ],
            alt: "تجربة بوتيك ZAKI MODE",
        }
        : {
            eyebrow: "ZAKI MODE",
            title: "Le style qu’on aime, la qualité qu’on garde",
            body: "Livraison nationale, pièces de qualité, styles soigneusement sélectionnés et une expérience boutique pensée pour vous.",
            highlights: [
                "Livraison nationale",
                "Qualité soignée",
                "Sélection tendance",
                "Boutique simple et fiable",
            ],
            alt: "Expérience boutique ZAKI MODE",
        };

    const featuredCopy = isArabic
        ? {
            eyebrow: "مختارات",
            title: "منتجات مميزة",
            body: "قطع مختارة بعناية لهذا الموسم.",
            cta: "عرض الكل ←",
        }
        : {
            eyebrow: "Sélection",
            title: "Produits en vedette",
            body: "Nos pièces du moment, choisies avec soin.",
            cta: "Voir tout →",
        };

    return (
        <div className="pb-8">
            <section
                dir={getDirection(locale)}
                className="relative -mt-8 w-screen [margin-inline:calc(50%-50vw)] overflow-hidden"
            >
                <div className="relative min-h-[calc(100svh-3.5rem)] sm:min-h-[calc(100svh-4rem)] lg:min-h-[calc(100svh-7.5rem)]">
                    <div className="absolute inset-0 md:hidden">
                        <Image
                            src="/herophone.png"
                            alt={heroCopy.alt}
                            fill
                            priority
                            sizes="100vw"
                            className="object-cover object-[center_32%]"
                        />
                    </div>
                    <div className="absolute inset-0 hidden md:block">
                        <Image
                            src="/herodesktop.png"
                            alt={heroCopy.alt}
                            fill
                            priority
                            sizes="100vw"
                            className="object-cover object-center"
                        />
                    </div>
                    <div className="absolute inset-0 bg-[linear-gradient(100deg,rgba(20,16,14,0.48)_0%,rgba(20,16,14,0.22)_38%,rgba(20,16,14,0.08)_62%,rgba(20,16,14,0.14)_100%)]" />
                    <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(250,246,240,0.02)_0%,rgba(28,23,21,0.22)_100%)]" />

                    <div className="relative z-10 mx-auto flex min-h-[calc(100svh-3.5rem)] w-full max-w-7xl items-end px-5 pb-[12vh] sm:min-h-[calc(100svh-4rem)] sm:px-6 sm:pb-[13vh] md:items-center md:pb-0 lg:min-h-[calc(100svh-7.5rem)] lg:px-8">
                        <div
                            className={`max-w-[40rem] text-cream ${isArabic ? "text-right md:ml-auto" : "text-left"}`}
                        >
                            <h1 className="max-w-[15rem] space-y-1.5 text-cream sm:max-w-[18rem] sm:space-y-2 lg:max-w-[22rem]">
                                <span className="block whitespace-nowrap font-[family:var(--font-sans)] text-[1.7rem] font-semibold uppercase leading-none tracking-[0.01em] text-cream sm:text-[2.15rem] lg:text-[2.75rem] xl:text-[3rem]">
                                    {heroCopy.brand}
                                </span>
                                <span className="block text-[1.12rem] font-medium leading-[1.08] tracking-[-0.02em] text-cream sm:text-[1.3rem] lg:text-[1.55rem]">
                                    {heroCopy.welcome}
                                </span>
                                <span className="block text-[0.95rem] leading-[1.22] tracking-[0.01em] text-cream/88 sm:text-[1.02rem] lg:text-[1.1rem]">
                                    {heroCopy.support}
                                </span>
                            </h1>
                            <div className="mt-4 flex flex-wrap gap-3 sm:mt-5">
                                <Link
                                    href="/shop"
                                    className={`inline-flex items-center text-[10px] font-medium uppercase tracking-[0.18em] text-cream transition-opacity hover:opacity-72 sm:text-[11px] ${isArabic ? "justify-end" : ""}`}
                                >
                                    <span>{heroCopy.cta}</span>
                                    <span
                                        aria-hidden="true"
                                        className={isArabic ? "mr-2" : "ml-2"}
                                    >
                                        {isArabic ? "←" : "→"}
                                    </span>
                                </Link>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            <section
                dir={getDirection(locale)}
                className="w-screen overflow-hidden [margin-inline:calc(50%-50vw)] border-b border-charcoal/8 bg-white"
            >
                <div className="grid grid-cols-2 gap-0 sm:grid-cols-3 lg:grid-cols-6">
                    {quickShopCategories.map((category) => (
                        <Link
                            key={category.id}
                            href={`/shop/${category.slug}`}
                            className="group flex min-h-[260px] flex-col bg-white transition-colors hover:bg-cream/35 sm:min-h-[320px] lg:min-h-[360px]"
                        >
                            <div className="relative min-h-0 flex-1 overflow-hidden bg-[linear-gradient(180deg,rgba(255,255,255,0.98),rgba(243,236,228,0.92))]">
                                <Image
                                    src={categoryImageMap[category.id]}
                                    alt={locale === "ar" ? category.name_ar : category.name_fr}
                                    fill
                                    sizes="(min-width: 1024px) 16vw, (min-width: 640px) 30vw, 46vw"
                                    className="object-cover object-center"
                                />
                            </div>
                            <div className="flex min-h-[46px] items-center justify-between gap-3 px-3 py-2 sm:min-h-[52px] sm:px-3.5">
                                <p className="min-w-0 text-[11px] font-medium uppercase tracking-[0.18em] text-charcoal/78 transition-colors group-hover:text-charcoal sm:text-[12px]">
                                    {locale === "ar" ? category.name_ar : category.name_fr}
                                </p>
                                <span
                                    aria-hidden="true"
                                    className="text-sm text-charcoal/34 transition-colors group-hover:text-charcoal/62"
                                >
                                    {isArabic ? "←" : "→"}
                                </span>
                            </div>
                        </Link>
                    ))}
                </div>
            </section>

            <section
                dir={getDirection(locale)}
                className="w-screen [margin-inline:calc(50%-50vw)] bg-[#F7F1EA]"
            >
                <div className="relative md:hidden">
                    <div className="relative min-h-[560px]">
                        <Image
                            src="/benefits.png"
                            alt={boutiqueCopy.alt}
                            fill
                            sizes="100vw"
                            className="object-cover object-center"
                        />
                        <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(20,16,14,0.24)_0%,rgba(20,16,14,0.42)_34%,rgba(20,16,14,0.72)_100%)]" />
                        <div className="relative z-10 flex min-h-[560px] items-end px-5 pb-10 pt-24">
                            <div
                                className={`max-w-[24rem] ${isArabic ? "ms-auto text-right" : "text-left"}`}
                            >
                                <p className="text-[11px] font-medium uppercase tracking-[0.34em] text-white">
                                    {boutiqueCopy.eyebrow}
                                </p>
                                <h2 className="mt-4 max-w-[14ch] text-3xl font-medium leading-[1.06] tracking-tight text-white">
                                    {boutiqueCopy.title}
                                </h2>
                                <p className="mt-4 max-w-[28ch] text-sm leading-7 text-white">
                                    {boutiqueCopy.body}
                                </p>
                                <ul className="mt-6 grid gap-3 text-sm text-white">
                                    {boutiqueCopy.highlights.map((highlight) => (
                                        <li
                                            key={highlight}
                                            className={`flex items-start gap-3 ${isArabic ? "flex-row-reverse text-right" : ""}`}
                                        >
                                            <span
                                                aria-hidden="true"
                                                className="mt-2 h-1.5 w-1.5 rounded-full bg-white"
                                            />
                                            <span>{highlight}</span>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        </div>
                    </div>
                </div>

                <div className="hidden md:grid md:min-h-[560px] md:grid-cols-[minmax(0,1.04fr)_minmax(0,0.96fr)]">
                    <div className="relative min-h-[560px]">
                        <Image
                            src="/benefits.png"
                            alt={boutiqueCopy.alt}
                            fill
                            sizes="(min-width: 768px) 52vw, 100vw"
                            className="object-cover object-center"
                        />
                        <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(20,16,14,0.08)_0%,rgba(20,16,14,0.16)_100%)]" />
                    </div>
                    <div className="flex items-center bg-[#FBF7F2] px-10 py-14 lg:px-14 xl:px-20">
                        <div
                            className={`max-w-[34rem] ${isArabic ? "ms-auto text-right" : "text-left"}`}
                        >
                            <p className="text-[11px] font-medium uppercase tracking-[0.34em] text-charcoal/48">
                                {boutiqueCopy.eyebrow}
                            </p>
                            <h2 className="mt-5 max-w-[13ch] text-4xl font-medium leading-[1.04] tracking-tight text-charcoal xl:text-[3.35rem]">
                                {boutiqueCopy.title}
                            </h2>
                            <p className="mt-5 max-w-[32rem] text-base leading-8 text-charcoal/66">
                                {boutiqueCopy.body}
                            </p>
                            <ul className="mt-8 grid gap-x-8 gap-y-4 sm:grid-cols-2">
                                {boutiqueCopy.highlights.map((highlight) => (
                                    <li
                                        key={highlight}
                                        className={`flex items-start gap-3 text-sm text-charcoal/78 ${isArabic ? "flex-row-reverse text-right" : ""}`}
                                    >
                                        <span
                                            aria-hidden="true"
                                            className="mt-2 h-1.5 w-1.5 rounded-full bg-[#C8A27F]"
                                        />
                                        <span>{highlight}</span>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    </div>
                </div>
            </section>

            {featuredProducts.length ? (
                <section
                    dir={getDirection(locale)}
                    className="mt-10 md:mt-8 lg:w-screen lg:[margin-inline:calc(50%-50vw)] lg:px-3"
                >
                    <div
                        className={`flex flex-col gap-3 md:flex-row md:items-end md:justify-between ${isArabic ? "md:flex-row-reverse" : ""}`}
                    >
                        <div className={isArabic ? "text-right" : "text-left"}>
                            <p className="text-[11px] font-medium uppercase tracking-[0.34em] text-charcoal/46">
                                {featuredCopy.eyebrow}
                            </p>
                            <h2 className="mt-2 text-[1.55rem] font-medium tracking-tight text-charcoal md:text-[1.8rem]">
                                {featuredCopy.title}
                            </h2>
                            <p className="mt-2 max-w-[26rem] text-[13px] leading-6 text-charcoal/62 md:text-sm">
                                {featuredCopy.body}
                            </p>
                        </div>
                        <Link
                            href="/shop"
                            className="hidden text-sm font-medium text-charcoal/62 transition-colors hover:text-charcoal md:inline-flex"
                        >
                            {featuredCopy.cta}
                        </Link>
                    </div>

                    <div
                        className={`mt-4 flex md:hidden ${isArabic ? "justify-start" : "justify-end"}`}
                    >
                        <Link
                            href="/shop"
                            className="inline-flex text-sm font-medium text-charcoal/62 transition-colors hover:text-charcoal"
                        >
                            {featuredCopy.cta}
                        </Link>
                    </div>

                    <div className="-mx-2 mt-6 flex snap-x snap-mandatory gap-1.5 overflow-x-auto scroll-smooth px-3 pb-1 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden lg:mx-0 lg:mt-8 lg:grid lg:grid-cols-4 lg:gap-3 lg:overflow-visible lg:px-0 lg:pb-0">
                        {featuredProducts.map(({ product, imageSrc }) => {
                            const primaryVariant =
                                getPreferredVariant(product.variants) ?? product.variants[0];
                            const compareAtPrice = getVariantCompareAtPrice(primaryVariant);
                            const name = locale === "ar" ? product.name_ar : product.name_fr;
                            const promotion = product.promotionLabel_fr
                                ? locale === "ar"
                                    ? product.promotionLabel_ar
                                    : product.promotionLabel_fr
                                : null;

                            return (
                                <Link
                                    key={product.id}
                                    href={`/product/${product.slug}`}
                                    className="group block min-w-[72vw] snap-start sm:min-w-[46%] lg:min-w-0"
                                >
                                    <article className="space-y-3">
                                        <div className="relative aspect-[0.78] overflow-hidden bg-[linear-gradient(180deg,#F7F1EA_0%,#F1E6DB_100%)]">
                                            <Image
                                                src={imageSrc}
                                                alt={name}
                                                fill
                                                sizes="(min-width: 1024px) 24vw, (min-width: 640px) 44vw, 76vw"
                                                className="object-cover object-center transition-transform duration-500 ease-out lg:group-hover:scale-[1.025]"
                                            />
                                        </div>

                                        <div
                                            className={`space-y-1.5 ${isArabic ? "text-right" : "text-left"}`}
                                        >
                                            <h3 className="text-[13px] font-medium tracking-[0.01em] text-charcoal transition-colors lg:group-hover:text-charcoal/72">
                                                {name}
                                            </h3>
                                            <div
                                                className={`flex items-center gap-2 text-[12px] text-charcoal/68 ${isArabic ? "justify-end" : ""}`}
                                            >
                                                <span className="font-medium text-charcoal">
                                                    {formatCurrency(primaryVariant.price, locale)}
                                                </span>
                                                {compareAtPrice ? (
                                                    <span className="text-charcoal/34 line-through">
                                                        {formatCurrency(compareAtPrice, locale)}
                                                    </span>
                                                ) : null}
                                                {promotion ? (
                                                    <span className="text-[10px] uppercase tracking-[0.16em] text-charcoal/42">
                                                        {promotion}
                                                    </span>
                                                ) : null}
                                            </div>
                                        </div>
                                    </article>
                                </Link>
                            );
                        })}
                    </div>
                </section>
            ) : null}

            <StorefrontBannerSection
                desktopSrc="/landscapeBanner.png"
                mobileSrc="/portraitBanner.png"
                desktopPosition="center 10%"
                mobilePosition="center top"
            />

            <ContactSection content={contactContent} />
        </div>
    );
}
