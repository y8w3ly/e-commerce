'use client';

import { useEffect } from 'react';
import { useLocaleStore } from '@/lib/stores/locale-store';

export function LocaleController() {
  const locale = useLocaleStore((state) => state.locale);

  useEffect(() => {
    document.documentElement.lang = locale;
    document.documentElement.dir = locale === 'ar' ? 'rtl' : 'ltr';
    document.body.dataset.locale = locale;
  }, [locale]);

  return null;
}
