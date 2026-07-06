'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { LocaleSwitcher } from '@/components/layout/locale-switcher';
import { LogoMark } from '@/components/layout/logo-mark';
import { StorefrontPromoBar } from '@/components/layout/storefront-promo-bar';
import { t } from '@/lib/i18n';
import { useLocaleStore } from '@/lib/stores/locale-store';
import type { Category, StorefrontPromotion } from '@/lib/types';
import { cn } from '@/lib/utils';

function MenuIcon({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className={cn('h-[18px] w-[18px]', className)}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.65"
      strokeLinecap="round"
    >
      <path d="M4 7.5h16" />
      <path d="M4 12h16" />
      <path d="M4 16.5h16" />
    </svg>
  );
}

function CloseIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round">
      <path d="M6 6l12 12" />
      <path d="M18 6L6 18" />
    </svg>
  );
}

function isCategoryActive(pathname: string, slug: string) {
  return pathname === `/shop/${slug}`;
}

export function StorefrontHeaderShell({
  categories,
  promotion
}: {
  categories: Category[];
  promotion: StorefrontPromotion | null;
}) {
  const pathname = usePathname();
  const locale = useLocaleStore((state) => state.locale);
  const setLocale = useLocaleStore((state) => state.setLocale);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const nextLocale = locale === 'fr' ? 'ar' : 'fr';
  const hasOpenOverlay = mobileMenuOpen;

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!hasOpenOverlay) {
      return;
    }

    const previousBodyOverflow = document.body.style.overflow;
    const previousHtmlOverflow = document.documentElement.style.overflow;

    document.body.style.overflow = 'hidden';
    document.documentElement.style.overflow = 'hidden';

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMobileMenuOpen(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = previousBodyOverflow;
      document.documentElement.style.overflow = previousHtmlOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [hasOpenOverlay]);

  function handleOpenMenu() {
    setMobileMenuOpen(true);
  }

  return (
    <>
      <StorefrontPromoBar promotion={promotion} />
      <header className="sticky top-0 z-40 border-b border-charcoal/10 bg-white/95 backdrop-blur-md">
        <div className="mx-auto max-w-7xl">
          <div className="relative flex items-center justify-between px-1.5 py-1 sm:px-2 sm:py-1.5 lg:hidden">
            <button
              type="button"
              aria-label={locale === 'ar' ? 'فتح القائمة' : 'Open menu'}
              aria-controls="mobile-store-menu"
              aria-expanded={mobileMenuOpen}
              onClick={handleOpenMenu}
              className="inline-flex h-10 w-10 items-center justify-center text-charcoal transition-opacity hover:opacity-70"
            >
              <MenuIcon className="h-5 w-5" />
            </button>
            <div className="pointer-events-none absolute inset-x-0 top-1/2 flex -translate-y-1/2 justify-center">
              <div className="pointer-events-auto">
                <LogoMark className="h-[13px] sm:h-[14px]" />
              </div>
            </div>
            {/* Empty spacer for alignment on mobile */}
            <div className="w-10" />
          </div>

          <div className="hidden lg:grid lg:grid-cols-[120px_1fr_120px] lg:items-center lg:px-8 lg:py-2">
            <div aria-hidden="true" className="h-9.5 w-[120px]" />
            <div className="flex justify-center">
              <LogoMark className="my-2 h-4 md:h-[18px]" />
            </div>
            <div className="ml-auto flex w-[120px] items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setLocale(nextLocale)}
                className="inline-flex items-center text-[10px] font-semibold uppercase tracking-[0.24em] text-charcoal/54 transition-colors hover:text-charcoal"
              >
                <span className={cn('transition-colors', locale === 'fr' && 'text-charcoal')}>FR</span>
                <span className="mx-1.5 text-charcoal/22">/</span>
                <span className={cn('transition-colors', locale === 'ar' && 'text-charcoal')}>AR</span>
              </button>
            </div>
          </div>

          {categories.length > 0 ? (
            <nav aria-label="Store categories" className="hidden border-t border-charcoal/10 lg:block">
              <div className="mx-auto flex max-w-7xl items-center justify-center gap-6 overflow-x-auto px-8 py-2">
                {categories.map((category) => {
                  const active = isCategoryActive(pathname, category.slug);

                  return (
                    <Link
                      key={category.id}
                      href={`/shop/${category.slug}`}
                      className={cn(
                        'relative shrink-0 whitespace-nowrap pb-0.5 text-[10px] font-semibold uppercase tracking-[0.22em] text-charcoal/62 transition-colors hover:text-charcoal',
                        active && 'text-charcoal'
                      )}
                    >
                      <span>{locale === 'ar' ? category.name_ar : category.name_fr}</span>
                      <span
                        aria-hidden="true"
                        className={cn(
                          'absolute inset-x-0 -bottom-px h-px origin-center bg-charcoal transition-transform duration-200',
                          active ? 'scale-x-100' : 'scale-x-0'
                        )}
                      />
                    </Link>
                  );
                })}
              </div>
            </nav>
          ) : null}
        </div>
      </header>

      {categories.length > 0 ? (
        <div
          inert={!mobileMenuOpen}
          className={cn(
            'fixed inset-0 z-50 bg-charcoal/25 transition-opacity duration-200 lg:hidden',
            mobileMenuOpen ? 'pointer-events-auto opacity-100' : 'pointer-events-none opacity-0'
          )}
          aria-hidden={!mobileMenuOpen}
        >
          <button type="button" aria-label={locale === 'ar' ? 'إغلاق القائمة' : 'Close menu'} className="absolute inset-0" onClick={() => setMobileMenuOpen(false)} />
          <aside
            id="mobile-store-menu"
            aria-label={locale === 'ar' ? 'قائمة التصنيفات' : 'Category menu'}
            className={cn(
              'relative flex h-full w-[min(84vw,22rem)] flex-col border-r border-charcoal/10 bg-white shadow-[0_20px_60px_rgba(0,0,0,0.12)] transition-transform duration-300',
              mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
            )}
          >
            <div className="flex items-center justify-between border-b border-charcoal/10 px-4 py-3">
              <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-charcoal/48">
                {locale === 'ar' ? 'التصنيفات' : 'Categories'}
              </p>
              <button
                type="button"
                aria-label={locale === 'ar' ? 'إغلاق القائمة' : 'Close menu'}
                onClick={() => setMobileMenuOpen(false)}
                className="inline-flex h-8 w-8 items-center justify-center text-charcoal transition-opacity hover:opacity-70"
              >
                <CloseIcon />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto px-4 py-3" aria-label="Mobile store categories">
              <div className="flex flex-col">
                {categories.map((category) => {
                  const active = isCategoryActive(pathname, category.slug);

                  return (
                    <Link
                      key={category.id}
                      href={`/shop/${category.slug}`}
                      onClick={() => setMobileMenuOpen(false)}
                      className={cn(
                        'border-b border-charcoal/8 py-3 text-sm font-medium text-charcoal/72 transition-colors hover:text-charcoal',
                        active && 'text-charcoal'
                      )}
                    >
                      <span className="flex items-center justify-between gap-3">
                        <span>{locale === 'ar' ? category.name_ar : category.name_fr}</span>
                        <span aria-hidden="true" className={cn('text-charcoal/35 transition-transform', active && 'translate-x-0.5 text-charcoal')}>
                          {locale === 'ar' ? '←' : '→'}
                        </span>
                      </span>
                    </Link>
                  );
                })}
              </div>
            </nav>
            <div className="border-t border-charcoal/10 px-4 py-3">
              <LocaleSwitcher compact />
            </div>
          </aside>
        </div>
      ) : null}
    </>
  );
}
