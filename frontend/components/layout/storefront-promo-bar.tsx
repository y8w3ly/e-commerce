'use client';

import Link from 'next/link';
import { useLocaleStore } from '@/lib/stores/locale-store';
import type { StorefrontPromotion } from '@/lib/types';
import { cn, getDirection } from '@/lib/utils';

export function StorefrontPromoBar({ promotion }: { promotion: StorefrontPromotion | null }) {
  const locale = useLocaleStore((state) => state.locale);

  if (!promotion || !promotion.active) {
    return null;
  }

  const message = locale === 'ar' ? promotion.textAr : promotion.textFr;
  const linkText = locale === 'ar' ? promotion.linkTextAr : promotion.linkTextFr;

  return (
    <div dir={getDirection(locale)} className="border-b border-charcoal/8 bg-[#f4ece2] text-charcoal">
      <div className="mx-auto flex max-w-7xl items-center justify-center px-3 py-1.5 sm:px-4">
        <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-center">
          <p className="text-[10px] font-medium uppercase tracking-[0.16em] text-charcoal/78 sm:text-[11px]">
            {message}
          </p>
          {promotion.linkHref && linkText ? (
            <Link
              href={promotion.linkHref}
              className={cn(
                'text-[10px] font-medium uppercase tracking-[0.16em] text-charcoal/56 transition-colors hover:text-charcoal sm:text-[11px]',
                locale === 'ar' ? 'sm:pr-1' : 'sm:pl-1'
              )}
            >
              {linkText}
            </Link>
          ) : null}
        </div>
      </div>
    </div>
  );
}
