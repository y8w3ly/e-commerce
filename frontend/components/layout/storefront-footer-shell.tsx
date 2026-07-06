'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useLocaleStore } from '@/lib/stores/locale-store';
import type { Category, StorefrontFooterContent } from '@/lib/types';

function isPlaceholder(value: string) {
    return value.startsWith('[') && value.endsWith(']');
}

function FacebookIcon() {
    return (
        <svg aria-hidden="true" viewBox="0 0 24 24" className="h-[16px] w-[16px]" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
            <path d="M14.5 8.5h2.5V5.75h-2.5A3.75 3.75 0 0 0 10.75 9.5v1.75H8.5V14h2.25v4.25h2.75V14H16l.5-2.75h-3V9.5c0-.67.58-1 1.25-1Z" />
        </svg>
    );
}

function InstagramIcon() {
    return (
        <svg aria-hidden="true" viewBox="0 0 24 24" className="h-[16px] w-[16px]" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
            <rect x="4.25" y="4.25" width="15.5" height="15.5" rx="4.25" />
            <circle cx="12" cy="12" r="3.5" />
            <path d="M17.2 6.8h.01" />
        </svg>
    );
}

function TikTokIcon() {
    return (
        <svg aria-hidden="true" viewBox="0 0 24 24" className="h-[16px] w-[16px]" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
            <path d="M14 5.25c.66 1.43 1.78 2.48 3.5 2.93v2.4a6.29 6.29 0 0 1-2.75-.82v4.42a4.75 4.75 0 1 1-4.75-4.75c.28 0 .56.03.82.08v2.46a2.4 2.4 0 1 0 1.78 2.3V5.25H14Z" />
        </svg>
    );
}

const socialIcons = {
    facebook: <FacebookIcon />,
    instagram: <InstagramIcon />,
    tiktok: <TikTokIcon />
} as const;

export function StorefrontFooterShell({
    categories,
    content
}: {
    categories: Category[];
    content: StorefrontFooterContent;
}) {
    const locale = useLocaleStore((state) => state.locale);
    const year = new Date().getFullYear();
    const primaryCategories = categories.slice(0, 6);

    const copy = locale === 'ar'
        ? {
            intro: 'دار أزياء نسائية بتقديم هادئ وواضح لتجربة تسوق أنيقة وعملية.',
            categories: 'الفئات',
            usefulLinks: 'روابط مفيدة',
            social: 'وسائل التواصل',
            shop: 'المتجر',
            home: 'الرئيسية',
            cart: 'السلة',
            checkout: 'إتمام الطلب',
            brand: 'زكي مود',
            rights: 'جميع الحقوق محفوظة',
            agencyCredit: 'الموقع من تنفيذ',
            facebook: 'فيسبوك',
            instagram: 'إنستغرام',
            tiktok: 'تيك توك'
        }
        : {
            intro: 'Vestiaire feminin pense pour une experience boutique claire, moderne et calme.',
            categories: 'Catégories',
            usefulLinks: 'Liens utiles',
            social: 'Réseaux sociaux',
            shop: 'Boutique',
            home: 'Accueil',
            cart: 'Panier',
            checkout: 'Finaliser la commande',
            brand: 'Zaki Mode',
            rights: 'Tous droits réservés',
            agencyCredit: 'Site créé par',
            facebook: 'Facebook',
            instagram: 'Instagram',
            tiktok: 'TikTok'
        };

    const socialLabels = {
        facebook: copy.facebook,
        instagram: copy.instagram,
        tiktok: copy.tiktok
    } as const;

    return (
        <footer className="mt-16 border-t border-charcoal/8 bg-[#F8F4EE]">
            <div className="mx-auto max-w-7xl px-4 py-10 sm:px-5 lg:px-8 lg:py-12">
                <div className="grid gap-x-10 gap-y-7 sm:grid-cols-2 lg:grid-cols-[1.05fr_1fr_0.9fr_0.9fr]">
                    <div className="space-y-3">
                        <p className="text-[10px] font-medium uppercase tracking-[0.28em] text-charcoal/44">{copy.brand}</p>
                        <p className="max-w-[24rem] text-[13px] leading-6 text-charcoal/64">{copy.intro}</p>
                    </div>

                    <div className="space-y-3">
                        <p className="text-[10px] font-medium uppercase tracking-[0.24em] text-charcoal/42">{copy.categories}</p>
                        <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 sm:grid-cols-1 lg:grid-cols-1">
                            {primaryCategories.map((category) => (
                                <Link
                                    key={category.id}
                                    href={`/shop/${category.slug}`}
                                    className="text-[13px] leading-6 text-charcoal/72 transition-colors hover:text-charcoal"
                                >
                                    {locale === 'ar' ? category.name_ar : category.name_fr}
                                </Link>
                            ))}
                        </div>
                    </div>

                    <div className="space-y-3">
                        <p className="text-[10px] font-medium uppercase tracking-[0.24em] text-charcoal/42">{copy.usefulLinks}</p>
                        <div className="grid gap-y-1.5">
                            <Link href="/" className="text-[13px] leading-6 text-charcoal/72 transition-colors hover:text-charcoal">{copy.home}</Link>
                            <Link href="/shop" className="text-[13px] leading-6 text-charcoal/72 transition-colors hover:text-charcoal">{copy.shop}</Link>
                            <Link href="/checkout" className="text-[13px] leading-6 text-charcoal/72 transition-colors hover:text-charcoal">{copy.checkout}</Link>
                        </div>
                    </div>

                    <div className="space-y-3">
                        <p className="text-[10px] font-medium uppercase tracking-[0.24em] text-charcoal/42">{copy.social}</p>
                        <div className="grid gap-y-1.5">
                            {content.socialLinks.map((item) => {
                                const href = isPlaceholder(item.href) ? '#' : item.href;

                                return (
                                    <a
                                        key={item.platform}
                                        href={href}
                                        target={href === '#' ? undefined : '_blank'}
                                        rel={href === '#' ? undefined : 'noreferrer'}
                                        className="inline-flex items-center gap-2.5 text-[13px] leading-6 text-charcoal/72 transition-colors hover:text-charcoal"
                                        onClick={href === '#' ? (event) => event.preventDefault() : undefined}
                                    >
                                        <span className="text-charcoal/56">{socialIcons[item.platform]}</span>
                                        <span>{socialLabels[item.platform]}</span>
                                    </a>
                                );
                            })}
                        </div>
                    </div>
                </div>

                <div className="mt-8 flex flex-col gap-2 border-t border-charcoal/8 pt-4 text-[11px] text-charcoal/48 md:flex-row md:items-center md:justify-between">
                    <p>{year} Zaki Mode. {copy.rights}</p>
                    <p>
                        Site créé par{' '}
                        <a
                            href="https://cwdz.netlify.app/"
                            target="_blank"
                            rel="noreferrer"
                            className="font-medium text-charcoal/70 underline underline-offset-2 transition-opacity hover:opacity-80"
                        >
                            Clic Web DZ
                        </a>
                    </p>
                </div>
            </div>
        </footer>
    );
}
