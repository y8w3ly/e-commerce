'use client';

import type { ReactNode } from 'react';
import { useLocaleStore } from '@/lib/stores/locale-store';
import type { StorefrontContactContent } from '@/lib/types';
import { getDirection } from '@/lib/utils';

function ContactIcon({ children }: { children: ReactNode }) {
    return (
        <span className="inline-flex h-[22px] w-[22px] shrink-0 items-center justify-center text-charcoal/62 transition-colors group-hover:text-charcoal">
            {children}
        </span>
    );
}

function PhoneIcon() {
    return (
        <svg aria-hidden="true" viewBox="0 0 24 24" className="h-[21px] w-[21px]" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round">
            <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
        </svg>
    );
}

function FacebookIcon() {
    return (
        <svg aria-hidden="true" viewBox="0 0 24 24" className="h-[21px] w-[21px]" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round">
            <path d="M14.5 8.5h2.5V5.75h-2.5A3.75 3.75 0 0 0 10.75 9.5v1.75H8.5V14h2.25v4.25h2.75V14H16l.5-2.75h-3V9.5c0-.67.58-1 1.25-1Z" />
        </svg>
    );
}

function InstagramIcon() {
    return (
        <svg aria-hidden="true" viewBox="0 0 24 24" className="h-[21px] w-[21px]" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round">
            <rect x="4.25" y="4.25" width="15.5" height="15.5" rx="4.25" />
            <circle cx="12" cy="12" r="3.5" />
            <path d="M17.2 6.8h.01" />
        </svg>
    );
}

function TikTokIcon() {
    return (
        <svg aria-hidden="true" viewBox="0 0 24 24" className="h-[21px] w-[21px]" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round">
            <path d="M14 5.25c.66 1.43 1.78 2.48 3.5 2.93v2.4a6.29 6.29 0 0 1-2.75-.82v4.42a4.75 4.75 0 1 1-4.75-4.75c.28 0 .56.03.82.08v2.46a2.4 2.4 0 1 0 1.78 2.3V5.25H14Z" />
        </svg>
    );
}

const socialIcons = {
    facebook: <FacebookIcon />,
    instagram: <InstagramIcon />,
    tiktok: <TikTokIcon />,
    phone: <PhoneIcon />
} as const;

export function ContactSection({ content }: { content: StorefrontContactContent }) {
    const locale = useLocaleStore((state) => state.locale);
    const isArabic = locale === 'ar';
    const address = isArabic ? content.address.ar : content.address.fr;

    const copy = isArabic
        ? {
            eyebrow: 'تواصل',
            title: 'اتصل بنا',
            support: 'زورونا في المتجر أو تواصلوا معنا عبر منصاتنا.',
            addressLabel: 'العنوان',
            phoneLabel: 'الهاتف',
            socialLabel: 'وسائل التواصل',
            mapLabel: 'الموقع'
        }
        : {
            eyebrow: 'Contact',
            title: 'Nous contacter',
            support: 'Passez en boutique ou contactez-nous sur nos réseaux.',
            addressLabel: 'Adresse',
            phoneLabel: 'Téléphone',
            socialLabel: 'Réseaux sociaux',
            mapLabel: 'Localisation'
        };

    return (
        <section
            dir={getDirection(locale)}
            className="mx-auto mt-10 max-w-6xl pb-4 md:mt-12 lg:grid lg:grid-cols-[minmax(0,0.82fr)_minmax(0,1.18fr)] lg:items-start lg:gap-8"
        >
            <div className={`space-y-5 sm:space-y-6 ${isArabic ? 'text-right' : 'text-left'}`}>
                <div className="max-w-[28rem] space-y-2">
                    <p className="text-[11px] font-medium uppercase tracking-[0.28em] text-charcoal/44">
                        {copy.eyebrow}
                    </p>
                    <h1 className="text-[1.8rem] font-medium leading-[1.03] tracking-tight text-charcoal md:text-[2.2rem]">
                        {copy.title}
                    </h1>
                    <p className="max-w-[28ch] text-[13px] leading-5 text-charcoal/62">
                        {copy.support}
                    </p>
                </div>

                <div className="space-y-4 border-t border-charcoal/10 pt-3">
                    <div className="space-y-1.5">
                        <p className="text-[11px] font-medium uppercase tracking-[0.22em] text-charcoal/46">
                            {copy.addressLabel}
                        </p>
                        <p className="max-w-[26rem] text-[13px] leading-6 text-charcoal/78">
                            {address}
                        </p>
                    </div>

                    <div className="space-y-2.5 border-t border-charcoal/10 pt-3">
                        <p className="text-[11px] font-medium uppercase tracking-[0.22em] text-charcoal/46">
                            {copy.phoneLabel}
                        </p>
                        <p className="max-w-[26rem] text-[13px] leading-6 text-charcoal/78">
                            {content.phone}
                        </p>
                    </div>

                    <div className="space-y-2.5 border-t border-charcoal/10 pt-3">
                        <p className="text-[11px] font-medium uppercase tracking-[0.22em] text-charcoal/46">
                            {copy.socialLabel}
                        </p>
                        <div className="flex flex-col gap-1 pt-0.5">
                            {content.socialLinks.map((item) => (
                                <a
                                    key={item.platform}
                                    href={item.href}
                                    target="_blank"
                                    rel="noreferrer"
                                    className={`group flex w-full items-center gap-3.5 py-1.5 text-[13px] leading-5 text-charcoal/72 transition-colors hover:text-charcoal ${isArabic ? 'flex-row-reverse text-right' : ''}`}
                                >
                                    <ContactIcon>{socialIcons[item.platform]}</ContactIcon>
                                    <span className="font-medium tracking-[0.01em]">{item.handle}</span>
                                </a>
                            ))}
                        </div>
                    </div>
                </div>
            </div>

            <div className="relative mt-6 min-h-[280px] overflow-hidden border border-charcoal/10 bg-white/70 sm:min-h-[320px] sm:mt-8 lg:mt-0 lg:min-h-[440px]">
                {content.mapEmbedUrl ? (
                    <iframe
                        title={copy.mapLabel}
                        src={content.mapEmbedUrl}
                        className="absolute inset-0 h-full w-full border-0"
                        loading="lazy"
                        referrerPolicy="no-referrer-when-downgrade"
                    />
                ) : null}
            </div>
        </section>
    );
}
