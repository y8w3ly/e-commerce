'use client';

import Link from 'next/link';
import { buttonStyles } from '@/components/ui/button';
import { useLocaleStore } from '@/lib/stores/locale-store';
import { t } from '@/lib/i18n';
import { getDirection } from '@/lib/utils';

export function SuccessPageView(_: { reference?: string }) {
  const locale = useLocaleStore((state) => state.locale);

  return (
    <div className="mx-auto flex min-h-[58vh] max-w-5xl items-center justify-center px-4 py-8 sm:px-6 sm:py-10" dir={getDirection(locale)}>
      <div className="w-full max-w-xl border border-charcoal/10 bg-white/78 px-5 py-7 text-center sm:px-8 sm:py-9">
        <h1 className="text-[1.7rem] font-medium tracking-[-0.03em] text-charcoal sm:text-[1.9rem]">
          {t(locale, 'checkout.successTitle')}
        </h1>
        <p className="mx-auto mt-3 max-w-md text-[13px] leading-6 text-charcoal/64 sm:text-sm sm:leading-6">
          {t(locale, 'checkout.successBody')}
        </p>
        <div className="mt-6 grid gap-2.5 sm:grid-cols-2">
          <Link href="/shop" className={buttonStyles({ className: '!w-full !rounded-none' })}>
            {t(locale, 'checkout.successShopButton')}
          </Link>
          <Link href="/" className={buttonStyles({ variant: 'secondary', className: '!w-full !rounded-none' })}>
            {t(locale, 'checkout.successHomeButton')}
          </Link>
        </div>
      </div>
    </div>
  );
}
