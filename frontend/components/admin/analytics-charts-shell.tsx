'use client';

import dynamic from 'next/dynamic';
import type { AnalyticsOverview } from '@/lib/types';

const AnalyticsCharts = dynamic(() => import('@/components/admin/analytics-charts').then((module) => module.AnalyticsCharts), {
  ssr: false,
  loading: () => <div className="rounded-panel border border-charcoal/10 bg-white/85 p-8 shadow-card">Loading charts...</div>
});

export function AnalyticsChartsShell({ overview }: { overview: AnalyticsOverview }) {
  return <AnalyticsCharts overview={overview} />;
}
