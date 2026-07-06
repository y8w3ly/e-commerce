'use client';

import { AdminPanel } from '@/components/admin/admin-primitives';
import type { AnalyticsOverview } from '@/lib/types';

function LineChart({ data }: { data: AnalyticsOverview['salesTrend'] }) {
  const max = Math.max(...data.map((point) => point.value));
  const points = data
    .map((point, index) => {
      const x = (index / Math.max(data.length - 1, 1)) * 100;
      const y = 100 - (point.value / max) * 100;
      return `${x},${y}`;
    })
    .join(' ');

  return (
    <svg viewBox="0 0 100 100" className="h-56 w-full overflow-visible">
      <defs>
        <linearGradient id="sales-gradient" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#B76E79" />
          <stop offset="100%" stopColor="#C9B7A6" />
        </linearGradient>
      </defs>
      <polyline fill="none" stroke="url(#sales-gradient)" strokeWidth="3" points={points} />
      {data.map((point, index) => {
        const x = (index / Math.max(data.length - 1, 1)) * 100;
        const y = 100 - (point.value / max) * 100;
        return <circle key={point.label} cx={x} cy={y} r="2.5" fill="#333333" />;
      })}
    </svg>
  );
}

function BarList({ data }: { data: AnalyticsOverview['topCategories'] }) {
  const max = Math.max(...data.map((item) => item.value));
  return (
    <div className="space-y-4">
      {data.map((item) => (
        <div key={item.label} className="space-y-2">
          <div className="flex items-center justify-between text-sm text-charcoal/70">
            <span>{item.label}</span>
            <span>{item.value}</span>
          </div>
          <div className="h-2 rounded-full bg-charcoal/10">
            <div className="h-2 rounded-full bg-rose" style={{ width: `${(item.value / max) * 100}%` }} />
          </div>
        </div>
      ))}
    </div>
  );
}

function Donut({ data }: { data: AnalyticsOverview['orderMix'] }) {
  const total = data.reduce((sum, item) => sum + item.value, 0);
  let current = 0;
  const colors = ['#B76E79', '#D2B9A9', '#8C6C5A', '#C9B7A6', '#334155', '#F59E0B'];
  const segments = data.map((item, index) => {
    const fraction = item.value / total;
    const dash = `${fraction * 282.6} ${282.6 - fraction * 282.6}`;
    const offset = -current * 282.6;
    current += fraction;
    return { ...item, dash, offset, color: colors[index % colors.length] };
  });

  return (
    <div className="grid gap-6 md:grid-cols-[180px_1fr] md:items-center">
      <svg viewBox="0 0 120 120" className="mx-auto h-40 w-40 -rotate-90">
        {segments.map((segment) => (
          <circle
            key={segment.label}
            cx="60"
            cy="60"
            r="45"
            fill="none"
            stroke={segment.color}
            strokeWidth="12"
            strokeDasharray={segment.dash}
            strokeDashoffset={segment.offset}
          />
        ))}
      </svg>
      <div className="space-y-3">
        {segments.map((segment) => (
          <div key={segment.label} className="flex items-center gap-3 text-sm text-charcoal/70">
            <span className="h-3 w-3 rounded-full" style={{ backgroundColor: segment.color }} />
            <span>{segment.label}</span>
            <span className="ml-auto">{segment.value}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function AnalyticsCharts({ overview }: { overview: AnalyticsOverview }) {
  return (
    <div className="grid gap-6 xl:grid-cols-2">
      <AdminPanel title="Sales trend" description="Recognized revenue over time.">
        <LineChart data={overview.salesTrend} />
      </AdminPanel>
      <AdminPanel title="Order status mix" description="Stock and finance states stay separate.">
        <Donut data={overview.orderMix} />
      </AdminPanel>
      <AdminPanel title="Top categories" description="Category contribution this month.">
        <BarList data={overview.topCategories} />
      </AdminPanel>
      <AdminPanel title="Top products" description="Best performing pieces.">
        <BarList data={overview.topProducts} />
      </AdminPanel>
    </div>
  );
}
