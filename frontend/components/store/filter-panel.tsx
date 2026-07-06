'use client';

import { useMemo, useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Surface } from '@/components/ui/surface';
import { useLocaleStore } from '@/lib/stores/locale-store';
import { t } from '@/lib/i18n';
import { cn } from '@/lib/utils';

interface FilterPanelProps {
  sizes: string[];
  colors: Array<{ value: string; label: string }>;
  materials: Array<{ value: string; label: string }>;
}

function toggleValue(values: string[], nextValue: string) {
  return values.includes(nextValue) ? values.filter((value) => value !== nextValue) : [...values, nextValue];
}

export function FilterPanel({ sizes, colors, materials }: FilterPanelProps) {
  const locale = useLocaleStore((state) => state.locale);
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false);

  const selected = useMemo(() => ({
    size: searchParams.getAll('size'),
    color: searchParams.getAll('color'),
    material: searchParams.getAll('material'),
    sort: searchParams.get('sort') ?? 'featured'
  }), [searchParams]);

  function updateParam(key: string, values: string[]) {
    const params = new URLSearchParams(searchParams.toString());
    params.delete(key);
    values.forEach((value) => params.append(key, value));
    router.push(`${pathname}?${params.toString()}`);
  }

  function reset() {
    router.push(pathname);
  }

  const content = (
    <Surface className="space-y-6 p-5">
      <div className="flex items-center justify-between">
        <h3 className="text-xs uppercase tracking-[0.24em] text-charcoal/55">{t(locale, 'common.filters')}</h3>
        <button type="button" className="text-sm text-charcoal/50" onClick={reset}>
          {t(locale, 'common.clear')}
        </button>
      </div>
      <div className="space-y-3">
        <p className="text-sm font-medium text-charcoal">Taille</p>
        <div className="flex flex-wrap gap-2">
          {sizes.map((size) => (
            <button
              key={size}
              type="button"
              className={cn(
                'rounded-pill border px-3 py-2 text-xs uppercase tracking-[0.18em]',
                selected.size.includes(size) ? 'border-charcoal bg-charcoal text-cream' : 'border-charcoal/10 bg-white text-charcoal/70'
              )}
              onClick={() => updateParam('size', toggleValue(selected.size, size))}
            >
              {size}
            </button>
          ))}
        </div>
      </div>
      <div className="space-y-3">
        <p className="text-sm font-medium text-charcoal">Couleur</p>
        <div className="flex flex-wrap gap-2">
          {colors.map((color) => (
            <button
              key={color.value}
              type="button"
              className={cn(
                'rounded-pill border px-3 py-2 text-xs uppercase tracking-[0.1em]',
                selected.color.includes(color.value) ? 'border-charcoal bg-charcoal text-cream' : 'border-charcoal/10 bg-white text-charcoal/70'
              )}
              onClick={() => updateParam('color', toggleValue(selected.color, color.value))}
            >
              {color.label}
            </button>
          ))}
        </div>
      </div>
      <div className="space-y-3">
        <p className="text-sm font-medium text-charcoal">Matière</p>
        <div className="flex flex-wrap gap-2">
          {materials.map((material) => (
            <button
              key={material.value}
              type="button"
              className={cn(
                'rounded-pill border px-3 py-2 text-xs tracking-[0.05em]',
                selected.material.includes(material.value) ? 'border-charcoal bg-charcoal text-cream' : 'border-charcoal/10 bg-white text-charcoal/70'
              )}
              onClick={() => updateParam('material', toggleValue(selected.material, material.value))}
            >
              {material.label}
            </button>
          ))}
        </div>
      </div>
      <label className="space-y-2 text-sm text-charcoal">
        <span className="font-medium">Sort</span>
        <select
          className="w-full rounded-[18px] border border-charcoal/10 bg-white px-4 py-3"
          value={selected.sort}
          onChange={(event) => {
            const params = new URLSearchParams(searchParams.toString());
            params.set('sort', event.target.value);
            router.push(`${pathname}?${params.toString()}`);
          }}
        >
          <option value="featured">Featured</option>
          <option value="price-asc">Price asc</option>
          <option value="price-desc">Price desc</option>
          <option value="newest">Newest</option>
        </select>
      </label>
    </Surface>
  );

  return (
    <>
      <div className="hidden lg:block">{content}</div>
      <div className="lg:hidden">
        <Button variant="secondary" fullWidth onClick={() => setIsOpen(true)}>
          {t(locale, 'common.filters')}
        </Button>
        {isOpen ? (
          <div className="fixed inset-0 z-50 bg-charcoal/35 p-4 backdrop-blur-sm">
            <div className="mx-auto h-full max-w-lg overflow-auto rounded-panel bg-cream p-4">
              <div className="mb-4 flex items-center justify-between">
                <h3 className="text-sm uppercase tracking-[0.24em] text-charcoal/55">{t(locale, 'common.filters')}</h3>
                <button type="button" className="text-sm text-charcoal/60" onClick={() => setIsOpen(false)}>
                  Close
                </button>
              </div>
              {content}
            </div>
          </div>
        ) : null}
      </div>
    </>
  );
}
