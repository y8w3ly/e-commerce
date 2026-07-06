'use client';

import { useLocaleStore } from '@/lib/stores/locale-store';
import { cn } from '@/lib/utils';

export function LocaleSwitcher({ compact = false, sharp = false }: { compact?: boolean; sharp?: boolean }) {
  const locale = useLocaleStore((state) => state.locale);
  const setLocale = useLocaleStore((state) => state.setLocale);

  return (
    <div className={cn('inline-flex border border-charcoal/10 bg-white/80 p-1', !sharp && 'rounded-pill', compact && 'text-xs')}>
      {(['fr', 'ar'] as const).map((option) => (
        <button
          key={option}
          type="button"
          onClick={() => setLocale(option)}
          className={cn(
            'px-3 py-1.5 uppercase tracking-[0.2em] transition-colors',
            !sharp && 'rounded-pill',
            locale === option ? 'bg-charcoal text-cream' : 'text-charcoal/60'
          )}
        >
          {option}
        </button>
      ))}
    </div>
  );
}
