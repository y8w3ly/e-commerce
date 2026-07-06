'use client';

import { useSearchParams } from 'next/navigation';
import { SuccessPageView } from '@/components/store/success-page-view';

export function SuccessPageClient() {
  const searchParams = useSearchParams();
  const reference = searchParams.get('ref') || undefined;

  return <SuccessPageView reference={reference} />;
}
