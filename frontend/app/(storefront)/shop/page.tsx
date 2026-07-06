import { Suspense } from 'react';
import { ShopCollectionView } from '@/components/store/shop-collection-view';

export default function ShopPage() {
  return (
    <Suspense fallback={<div className="min-h-[520px]" />}>
      <ShopCollectionView />
    </Suspense>
  );
}
