'use client';

import { useMemo } from 'react';
import { useSearchParams } from 'next/navigation';
import { CatalogColor, CatalogSize, Category, Product } from '@/lib/types';
import { useLocaleStore } from '@/lib/stores/locale-store';
import { getPreferredVariant, isVariantSellable } from '@/lib/variant-utils';
import { SectionHeading } from '@/components/ui/section-heading';
import { ProductCard } from '@/components/store/product-card';
import { FilterPanel } from '@/components/store/filter-panel';
import { EditorialArtwork } from '@/components/media/editorial-artwork';

export function CategoryPageView({
  category,
  products,
  colors,
  sizes
}: {
  category: Category;
  products: Product[];
  colors: CatalogColor[];
  sizes: CatalogSize[];
}) {
  const locale = useLocaleStore((state) => state.locale);
  const searchParams = useSearchParams();

  const filteredProducts = useMemo(() => {
    const selectedSizes = searchParams.getAll('size');
    const selectedColors = searchParams.getAll('color');
    const selectedMaterials = searchParams.getAll('material');
    const query = searchParams.get('q')?.toLowerCase() ?? '';
    const sort = searchParams.get('sort') ?? 'featured';

    const result = products.filter((product) => {
      const matchesQuery = !query || [product.name_fr, product.name_ar, product.short_description_fr, product.short_description_ar].join(' ').toLowerCase().includes(query);
      const hasVariantFilters = selectedSizes.length > 0 || selectedColors.length > 0;
      const matchesVariant =
        !hasVariantFilters ||
        product.variants.some(
          (variant) =>
            isVariantSellable(variant) &&
            (!selectedSizes.length || selectedSizes.includes(variant.size)) &&
            (!selectedColors.length || selectedColors.includes(variant.color_fr))
        );
      const matchesMaterial = !selectedMaterials.length || selectedMaterials.some((material) => product.material_fr.includes(material));
      return matchesQuery && matchesVariant && matchesMaterial;
    });

    if (sort === 'price-asc') return result.toSorted((a, b) => (getPreferredVariant(a.variants)?.price ?? 0) - (getPreferredVariant(b.variants)?.price ?? 0));
    if (sort === 'price-desc') return result.toSorted((a, b) => (getPreferredVariant(b.variants)?.price ?? 0) - (getPreferredVariant(a.variants)?.price ?? 0));
    if (sort === 'newest') return result.toSorted((a, b) => Number(b.isNew) - Number(a.isNew));
    return result;
  }, [products, searchParams]);

  const filterSizes = sizes.map((size) => size.id);
  const filterColors = colors.map((color) => ({
    value: color.name_fr,
    label: locale === 'ar' ? color.name_ar : color.name_fr
  }));
  const materials = Array.from(new Set(products.map((product) => product.material_fr))).map((value) => ({
    value,
    label: locale === 'ar' ? products.find((product) => product.material_fr === value)?.material_ar ?? value : value
  }));

  return (
    <div className="space-y-12">
      <section className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
        <div>
          <SectionHeading
            eyebrow="Collection"
            title={locale === 'ar' ? category.name_ar : category.name_fr}
            body={locale === 'ar' ? category.description_ar : category.description_fr}
          />
        </div>
        <EditorialArtwork artwork={{ tone: category.bannerTone, accent: '#fff7f1', silhouette: category.silhouette }} label={locale === 'ar' ? category.name_ar : category.name_fr} className="min-h-[320px]" framed />
      </section>
      <section className="grid gap-6 lg:grid-cols-[260px_1fr] lg:items-start xl:grid-cols-[280px_1fr]">
        <FilterPanel sizes={filterSizes} colors={filterColors} materials={materials} />
        <div className="space-y-5">
          <div className="flex flex-col gap-3 rounded-panel border border-charcoal/10 bg-white/80 px-4 py-3 shadow-card sm:flex-row sm:items-center sm:justify-between sm:px-5 sm:py-4">
            <p className="text-sm text-charcoal/60">{filteredProducts.length} pieces</p>
            <form className="w-full sm:w-auto">
              {Array.from(searchParams.entries())
                .filter(([key]) => key !== 'q')
                .map(([key, value], index) => (
                  <input key={`${key}-${value}-${index}`} type="hidden" name={key} value={value} />
                ))}
              <input name="q" defaultValue={searchParams.get('q') ?? ''} placeholder={locale === 'ar' ? 'بحث' : 'Recherche'} className="w-full rounded-pill border border-charcoal/10 bg-cream px-4 py-2 text-sm sm:w-auto" />
            </form>
          </div>
          <div className="grid grid-cols-2 gap-4 sm:gap-6 sm:grid-cols-2 xl:grid-cols-3">
            {filteredProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
