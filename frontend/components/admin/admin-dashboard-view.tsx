'use client';

import Link from 'next/link';
import { useState, useTransition } from 'react';
import { RefreshCw, ArrowUpRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { StatCard } from '@/components/ui/stat-card';
import { AreaChart, Area, BarChart, Bar, XAxis, CartesianGrid, Cell } from 'recharts';
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from '@/components/ui/chart';
import type {
  DashboardKpi,
  DashboardMetric,
  DashboardOrderStatus,
  DashboardRange,
  DashboardResponse,
  SalesPoint
} from '@/lib/admin-dashboard';
import { localize } from '@/lib/i18n';
import { useLocaleStore } from '@/lib/stores/locale-store';
import type { Locale } from '@/lib/types';
import { cn, formatCurrency, getDirection } from '@/lib/utils';

// ─── helpers ──────────────────────────────────────────────────────────────────

function fmt(value: number, locale: Locale) {
  return new Intl.NumberFormat(locale === 'ar' ? 'ar-DZ' : 'fr-DZ').format(value);
}

function fmtKpi(kpi: DashboardKpi, locale: Locale) {
  return kpi.format === 'currency' ? formatCurrency(kpi.value, locale) : fmt(kpi.value, locale);
}

function cloneData(data: DashboardResponse): DashboardResponse {
  return {
    kpis: data.kpis.map((k) => ({ ...k, label: { ...k.label }, delta: k.delta ? { ...k.delta } : undefined, note: k.note ? { ...k.note } : undefined })),
    sales: data.sales.map((s) => ({ ...s })),
    orderStatus: data.orderStatus.map((s) => ({ ...s })),
    storefrontStatus: { ...data.storefrontStatus },
    promotions: { ...data.promotions, featuredHomepageProducts: data.promotions.featuredHomepageProducts.map((p) => ({ ...p })) }
  };
}

const FULFILLMENT_LABEL: Record<DashboardOrderStatus, { fr: string; ar: string }> = {
  pending:   { fr: 'En attente',  ar: 'قيد الانتظار' },
  confirmed: { fr: 'Confirmé',   ar: 'مؤكد' },
  preparing: { fr: 'En prépa',   ar: 'قيد التحضير' },
  shipped:   { fr: 'Expédié',    ar: 'تم الشحن' },
  delivered: { fr: 'Livré',      ar: 'تم التسليم' },
  cancelled: { fr: 'Annulé',     ar: 'ملغى' },
};

const STATUS_VARIANT: Record<DashboardOrderStatus, 'pending' | 'confirmed' | 'preparing' | 'shipped' | 'delivered' | 'cancelled'> = {
  pending: 'pending', confirmed: 'confirmed', preparing: 'preparing',
  shipped: 'shipped', delivered: 'delivered', cancelled: 'cancelled',
};

// ─── sales chart ──────────────────────────────────────────────────────────────

const DASH_COLORS = { primary: '#333333', accent: '#C9B7A6', grid: 'rgba(51,51,51,0.07)' };

function SalesChart({ points, metric, locale }: { points: SalesPoint[]; metric: DashboardMetric; locale: Locale }) {
  const data = points.map((p) => ({
    date: p.date,
    primary: metric === 'revenue' ? p.revenue : p.orders,
    secondary: metric === 'revenue' ? p.orders : p.revenue,
  }));

  const total = data.reduce((s, d) => s + d.primary, 0);
  const avg = Math.round(total / Math.max(data.length, 1));
  const peak = data.reduce<typeof data[0] | null>((cur, d) => (!cur || d.primary > cur.primary ? d : cur), null);
  const maxVal = Math.max(...data.map((d) => d.primary), 0);

  const primaryLabel = metric === 'revenue' ? "Chiffre d'affaires" : 'Commandes';
  const fmtVal = (v: number) => metric === 'revenue' ? formatCurrency(v, locale) : fmt(v, locale);

  const chartConfig: ChartConfig = {
    primary: { label: primaryLabel, color: DASH_COLORS.primary },
  };

  return (
    <div dir="ltr" className="space-y-4">
      {/* summary header */}
      <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[9px] font-semibold uppercase tracking-[0.22em] text-charcoal/38">{primaryLabel}</p>
          <p className="mt-1.5 text-2xl font-semibold tabular-nums tracking-tight text-charcoal">{fmtVal(total)}</p>
          <p className="mt-1 text-[11px] text-charcoal/48">
            Moy. {fmtVal(avg)}{peak ? ` · Pic ${peak.date}` : ''}
          </p>
        </div>
      </div>

      {/* recharts */}
      {metric === 'revenue' ? (
        <ChartContainer config={chartConfig} className="h-52">
          <AreaChart data={data} margin={{ top: 4, right: 4, left: 4, bottom: 4 }}>
            <defs>
              <linearGradient id="dash-area-grad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%"  stopColor={DASH_COLORS.accent} stopOpacity={0.35} />
                <stop offset="95%" stopColor={DASH_COLORS.accent} stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <CartesianGrid vertical={false} stroke={DASH_COLORS.grid} strokeDasharray="3 3" />
            <XAxis
              dataKey="date"
              tickLine={false}
              axisLine={false}
              tickMargin={8}
              tick={{ fontSize: 10, fill: 'rgba(51,51,51,0.4)' }}
              interval="preserveStartEnd"
            />
            <ChartTooltip
              cursor={{ stroke: DASH_COLORS.grid, strokeWidth: 1 }}
              content={
                <ChartTooltipContent
                  indicator="line"
                  formatter={(v) => fmtVal(v)}
                />
              }
            />
            <Area
              dataKey="primary"
              stroke={DASH_COLORS.primary}
              strokeWidth={1.5}
              fill="url(#dash-area-grad)"
              dot={false}
              activeDot={{ r: 3, fill: DASH_COLORS.primary, strokeWidth: 0 }}
            />
          </AreaChart>
        </ChartContainer>
      ) : (
        <ChartContainer config={chartConfig} className="h-52">
          <BarChart data={data} margin={{ top: 4, right: 4, left: 4, bottom: 4 }} barSize={14}>
            <CartesianGrid vertical={false} stroke={DASH_COLORS.grid} strokeDasharray="3 3" />
            <XAxis
              dataKey="date"
              tickLine={false}
              axisLine={false}
              tickMargin={8}
              tick={{ fontSize: 10, fill: 'rgba(51,51,51,0.4)' }}
              interval="preserveStartEnd"
            />
            <ChartTooltip
              cursor={{ fill: 'rgba(51,51,51,0.04)', radius: 2 }}
              content={
                <ChartTooltipContent
                  formatter={(v) => fmtVal(v)}
                />
              }
            />
            <Bar dataKey="primary" radius={[3, 3, 0, 0]}>
              {data.map((d) => (
                <Cell
                  key={d.date}
                  fill={d.primary >= maxVal && maxVal > 0 ? DASH_COLORS.primary : DASH_COLORS.accent}
                />
              ))}
            </Bar>
          </BarChart>
        </ChartContainer>
      )}
    </div>
  );
}

// ─── main view ────────────────────────────────────────────────────────────────

export function AdminDashboardView({
  initialRange,
  dataByRange,
}: {
  initialRange: DashboardRange;
  dataByRange: Record<DashboardRange, DashboardResponse>;
}) {
  const locale = useLocaleStore((s) => s.locale);
  const dir = getDirection(locale);
  const [range, setRange] = useState<DashboardRange>(initialRange);
  const [metric, setMetric] = useState<DashboardMetric>('revenue');
  const [data, setData] = useState(() => cloneData(dataByRange[initialRange]));
  const [isPending, startTransition] = useTransition();

  const ranges: DashboardRange[] = ['today', '7d', '30d'];
  const RANGE_LABEL: Record<DashboardRange, string> = { today: "Aujourd'hui", '7d': '7 derniers jours', '30d': '30 derniers jours' };
  const statusTotal = data.orderStatus.reduce((s, i) => s + i.count, 0);

  function switchRange(next: DashboardRange, force = false) {
    if (!force && next === range) return;
    startTransition(() => { setRange(next); setData(cloneData(dataByRange[next])); });
  }

  return (
    <div className="space-y-5" dir={dir}>
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-[10px] uppercase tracking-[0.22em] text-charcoal/42">Admin</p>
          <h1 className="mt-1 text-2xl font-medium tracking-tight text-charcoal">Tableau de bord</h1>
          <p className="mt-1 text-sm text-charcoal/56">Vue d&apos;ensemble des performances</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex border border-charcoal/12 bg-white">
            {ranges.map((r) => (
              <button key={r} type="button" disabled={isPending} onClick={() => switchRange(r)}
                className={cn('px-2.5 py-2 text-[10px] font-medium uppercase tracking-[0.12em] transition-colors sm:px-3 sm:text-[11px] sm:tracking-[0.14em]', range === r ? 'bg-charcoal text-cream' : 'text-charcoal/62 hover:bg-[#F4ECE2]')}>
                {RANGE_LABEL[r]}
              </button>
            ))}
          </div>
          <Button variant="outline" size="sm" disabled={isPending} onClick={() => switchRange(range, true)}>
            <RefreshCw className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>

      {/* KPI cards */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3 2xl:grid-cols-6">
        {data.kpis.map((kpi) => (
          <StatCard
            key={kpi.id}
            label={localize(locale, kpi.label)}
            value={fmtKpi(kpi, locale)}
            sub={kpi.delta ? localize(locale, kpi.delta) : kpi.note ? localize(locale, kpi.note) : undefined}
          />
        ))}
      </div>

      {/* Chart + status */}
      <div className="grid gap-5 xl:grid-cols-[1fr_20rem]">
        {/* Sales chart */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Ventes</CardTitle>
                <CardDescription>Évolution du chiffre d&apos;affaires et des commandes</CardDescription>
              </div>
              <div className="flex border border-charcoal/12 bg-white">
                {(['revenue', 'orders'] as const).map((m) => (
                  <button key={m} type="button" onClick={() => setMetric(m)}
                    className={cn('px-3 py-2 text-[11px] font-medium uppercase tracking-[0.14em] transition-colors', metric === m ? 'bg-charcoal text-cream' : 'text-charcoal/62 hover:bg-[#F4ECE2]')}>
                    {m === 'revenue' ? 'CA' : 'Commandes'}
                  </button>
                ))}
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <SalesChart points={data.sales} metric={metric} locale={locale} />
          </CardContent>
        </Card>

        {/* Right column */}
        <div className="space-y-5">
          {/* Order status */}
          <Card>
            <CardHeader>
              <CardTitle>Statut des commandes</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {data.orderStatus.map((item) => {
                  const pct = statusTotal > 0 ? Math.round((item.count / statusTotal) * 100) : 0;
                  return (
                    <div key={item.status} className="space-y-1.5">
                      <div className="flex items-center justify-between text-sm">
                        <Badge variant={STATUS_VARIANT[item.status]}>
                          {locale === 'ar' ? FULFILLMENT_LABEL[item.status].ar : FULFILLMENT_LABEL[item.status].fr}
                        </Badge>
                        <span className="text-charcoal/58 text-[12px]">{fmt(item.count, locale)} · {pct}%</span>
                      </div>
                      <div className="h-1.5 bg-[#F6EFE6]">
                        <div className="h-full bg-charcoal transition-all" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>

          {/* Quick actions */}
          <Card>
            <CardHeader>
              <CardTitle>Accès rapide</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid gap-1.5">
                {[
                  { href: '/admin/products', label: 'Ajouter un produit' },
                  { href: '/admin/orders',   label: 'Voir les commandes' },
                  { href: '/admin/promotions', label: 'Gérer les promotions' },
                  { href: '/admin/settings', label: 'Paramètres' },
                ].map(({ href, label }) => (
                  <Link key={href} href={href}
                    className="flex items-center justify-between border border-charcoal/10 bg-white px-3 py-2.5 text-sm text-charcoal/80 transition-colors hover:bg-charcoal/5">
                    {label}
                    <ArrowUpRight className="h-4 w-4 text-charcoal/40" />
                  </Link>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
