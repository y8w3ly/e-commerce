import { Suspense } from 'react';
import { SuccessPageClient } from '@/components/store/success-page-client';
import { SuccessPageView } from '@/components/store/success-page-view';

export default function OrderSuccessPage() {
  return (
    <Suspense fallback={<SuccessPageView reference="" />}>
      <SuccessPageClient />
    </Suspense>
  );
}
