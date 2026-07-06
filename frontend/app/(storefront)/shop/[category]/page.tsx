import { Suspense } from 'react';
import { notFound } from 'next/navigation';
import { ShopCollectionView } from '@/components/store/shop-collection-view';
import { getStorefrontCategories } from '@/lib/api';

export async function generateStaticParams() {
  const categories = await getStorefrontCategories();
  return categories.map((category) => ({ category: category.slug }));
}

export default async function CategoryPage({ params }: { params: Promise<{ category: string }> }) {
  const { category: categorySlug } = await params;
  const categories = await getStorefrontCategories();
  const category = categories.find((item) => item.slug === categorySlug);
  if (!category) notFound();

  return (
    <Suspense fallback={<div className="min-h-[520px]" />}>
      <ShopCollectionView
        lockedCategory={{
          slug: category.slug,
          nameFr: category.name_fr,
          nameAr: category.name_ar,
          descriptionFr: category.description_fr,
          descriptionAr: category.description_ar
        }}
      />
    </Suspense>
  );
}
