'use client';

import { useLocaleStore } from '@/lib/stores/locale-store';
import { getDirection } from '@/lib/utils';

export function StorefrontBannerSection({
    desktopSrc = '/store-banner-desktop.png',
    mobileSrc = '/store-banner-mobile.png',
    desktopPosition = 'center center',
    mobilePosition = 'center center'
}: {
    desktopSrc?: string;
    mobileSrc?: string;
    desktopPosition?: string;
    mobilePosition?: string;
}) {
    const locale = useLocaleStore((state) => state.locale);
    const isArabic = locale === 'ar';

    const copy = isArabic
        ? {
            eyebrow: 'متجرنا',
            title: 'اكتشفوا واجهة متجرنا'
        }
        : {
            eyebrow: 'Notre boutique',
            title: 'Découvrez notre devanture'
        };

    return (
        <section
            dir={getDirection(locale)}
            className="relative mt-8 w-screen [margin-inline:calc(50%-50vw)] overflow-hidden bg-[#D8CEC4] md:mt-10"
        >
            <div
                className="absolute inset-0 md:hidden"
                style={{
                    backgroundImage: `url(${mobileSrc})`,
                    backgroundPosition: mobilePosition,
                    backgroundRepeat: 'no-repeat',
                    backgroundSize: 'cover'
                }}
            />
            <div
                className="absolute inset-0 hidden md:block"
                style={{
                    backgroundImage: `url(${desktopSrc})`,
                    backgroundPosition: desktopPosition,
                    backgroundRepeat: 'no-repeat',
                    backgroundSize: 'cover'
                }}
            />
            <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(24,20,18,0.08)_0%,rgba(24,20,18,0.22)_100%)]" />

            <div className="relative mx-auto flex min-h-[300px] max-w-7xl items-end px-4 py-6 sm:min-h-[340px] sm:px-5 md:min-h-[420px] md:px-8 md:py-7 lg:min-h-[460px]">
                <div className={`max-w-[18rem] space-y-1.5 ${isArabic ? 'ms-auto text-right' : 'text-left'}`}>
                    <p className="text-[11px] font-medium uppercase tracking-[0.28em] text-white">
                        {copy.eyebrow}
                    </p>
                    <h2 className="text-[1.4rem] font-medium leading-[1.05] tracking-tight text-white md:text-[1.7rem]">
                        {copy.title}
                    </h2>
                </div>
            </div>
        </section>
    );
}
