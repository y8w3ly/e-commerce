"use client";

import { useState, useSyncExternalStore, useEffect } from "react";
import { BarChart, Bar, XAxis, CartesianGrid, Cell } from "recharts";
import { Button } from "@/components/ui/button";
import { Badge, type BadgeProps } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { StatCard } from "@/components/ui/stat-card";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  createAnalyticsResponse,
  emptyAnalyticsFilters,
  getAnalyticsRangeBounds,
  type AnalyticsFilters,
  type AnalyticsRange,
  type AnalyticsResponse,
  type InventorySignalType,
} from "@/lib/admin-analytics";
import {
  getAdminOrdersSnapshot,
  subscribeAdminOrders,
} from "@/lib/admin-orders";
import {
  getAdminProductsSnapshot,
  productCategoryOptions,
  subscribeAdminProducts,
  type ProductCategory,
} from "@/lib/admin-products";
import {
  getAdminPromotionsSnapshot,
  subscribeAdminPromotions,
} from "@/lib/admin-promotions";
import { useLocaleStore } from "@/lib/stores/locale-store";
import { cn, formatCurrency, getDirection } from "@/lib/utils";
import type { Locale } from "@/lib/types";

// ─── helpers ──────────────────────────────────────────────────────────────────

function fmt(n: number, locale: Locale) {
  return new Intl.NumberFormat(locale === "ar" ? "ar-DZ" : "fr-DZ", {
    maximumFractionDigits: Number.isInteger(n) ? 0 : 1,
  }).format(n);
}

const SIGNAL_VARIANT: Record<InventorySignalType, BadgeProps["variant"]> = {
  out_of_stock: "cancelled",
  low_stock_bestseller: "unpaid",
  fast_moving: "active",
  slow_moving: "secondary",
};

const SIGNAL_LABEL: Record<InventorySignalType, string> = {
  out_of_stock: "Rupture",
  low_stock_bestseller: "Stock bas — best-seller",
  fast_moving: "Rotation rapide",
  slow_moving: "Rotation lente",
};

const SIGNAL_RANK: Record<InventorySignalType, number> = {
  out_of_stock: 0,
  low_stock_bestseller: 1,
  fast_moving: 2,
  slow_moving: 3,
};

function SummaryTile({
  label,
  value,
  note,
}: {
  label: string;
  value: string;
  note?: string;
}) {
  return (
    <div className="border border-charcoal/10 bg-[#FBF8F4] p-3">
      <p className="text-[10px] uppercase tracking-[0.16em] text-charcoal/45">
        {label}
      </p>
      <p className="mt-1 text-sm font-medium text-charcoal">{value}</p>
      {note ? <p className="mt-1 text-xs text-charcoal/55">{note}</p> : null}
    </div>
  );
}

function MetricLine({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-center justify-between gap-4 border-b border-charcoal/8 pb-2 last:border-0 last:pb-0">
      <span className="text-sm text-charcoal/58">{label}</span>
      <span className="text-sm font-medium text-charcoal">{value}</span>
    </div>
  );
}

// ─── revenue chart ────────────────────────────────────────────────────────────

const CHART_COLORS = {
  bar: "#C9B7A6",
  barPeak: "#333333",
  grid: "rgba(51,51,51,0.07)",
};

function RevenueChart({
  points,
  metric,
  locale,
}: {
  points: Array<{
    date: string;
    revenue: number;
    orders: number;
    grossProfit: number;
  }>;
  metric: "revenue" | "orders" | "gross_profit";
  locale: Locale;
}) {
  const chartConfig: ChartConfig = {
    revenue: { label: "Chiffre d'affaires", color: CHART_COLORS.bar },
    orders: { label: "Commandes", color: CHART_COLORS.bar },
    gross_profit: { label: "Bénéfice brut", color: CHART_COLORS.bar },
  };

  function getVal(p: { revenue: number; orders: number; grossProfit: number }) {
    return metric === "revenue"
      ? p.revenue
      : metric === "orders"
        ? p.orders
        : p.grossProfit;
  }

  const maxVal = Math.max(...points.map(getVal), 0);
  const isOrders = metric === "orders";

  return (
    <ChartContainer config={chartConfig} className="h-52">
      <BarChart
        data={points}
        margin={{ top: 4, right: 4, left: 4, bottom: 4 }}
        barSize={14}
      >
        <CartesianGrid
          vertical={false}
          stroke={CHART_COLORS.grid}
          strokeDasharray="3 3"
        />
        <XAxis
          dataKey="date"
          tickLine={false}
          axisLine={false}
          tickMargin={8}
          tick={{ fontSize: 10, fill: "rgba(51,51,51,0.4)" }}
          interval="preserveStartEnd"
        />
        <ChartTooltip
          cursor={{ fill: "rgba(51,51,51,0.04)", radius: 2 }}
          content={
            <ChartTooltipContent
              formatter={(v) =>
                isOrders ? fmt(v, locale) : formatCurrency(v, locale)
              }
            />
          }
        />
        <Bar dataKey={metric} radius={[3, 3, 0, 0]}>
          {points.map((p) => (
            <Cell
              key={p.date}
              fill={
                getVal(p) >= maxVal && maxVal > 0
                  ? CHART_COLORS.barPeak
                  : CHART_COLORS.bar
              }
            />
          ))}
        </Bar>
      </BarChart>
    </ChartContainer>
  );
}

// ─── main view ────────────────────────────────────────────────────────────────

export function AdminAnalyticsView() {
  const locale = useLocaleStore((s) => s.locale);
  const ordersSnap = useSyncExternalStore(
    subscribeAdminOrders,
    getAdminOrdersSnapshot,
  );
  const productsSnap = useSyncExternalStore(
    subscribeAdminProducts,
    getAdminProductsSnapshot,
  );
  const promoSnap = useSyncExternalStore(
    subscribeAdminPromotions,
    getAdminPromotionsSnapshot,
  );

  const [filters, setFilters] = useState<AnalyticsFilters>(
    emptyAnalyticsFilters,
  );
  const [activeRange, setActiveRange] = useState<AnalyticsRange>("30d");
  const [chartMetric, setChartMetric] = useState<
    "revenue" | "orders" | "gross_profit"
  >("revenue");

  function setFilter<K extends keyof AnalyticsFilters>(
    key: K,
    value: AnalyticsFilters[K],
  ) {
    setFilters((prev) => ({ ...prev, [key]: value }));
  }

  function applyRange(range: AnalyticsRange) {
    setActiveRange(range);
    if (range === "custom") {
      setFilter("dateFrom", "");
      setFilter("dateTo", "");
      return;
    }
    const bounds = getAnalyticsRangeBounds(range, filters);
    setFilters((prev) => ({
      ...prev,
      dateFrom: bounds.start,
      dateTo: bounds.end,
    }));
  }

  const [data, setData] = useState<AnalyticsResponse | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function loadData() {
      setLoading(true);
      try {
        const result = await createAnalyticsResponse(
          ordersSnap,
          productsSnap,
          promoSnap,
          filters,
          activeRange,
        );
        if (!cancelled) {
          setData(result);
        }
      } catch (error) {
        if (!cancelled) {
          setData(null);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadData();

    return () => {
      cancelled = true;
    };
  }, [ordersSnap, productsSnap, promoSnap, activeRange, filters]);


  if (!data) {
    return (
      <div className="space-y-5" dir={getDirection(locale)}>
        <div>
          <h1 className="text-2xl font-medium tracking-tight text-charcoal">
            Analytiques
          </h1>
          <p className="mt-0.5 text-sm text-charcoal/56">
            Performance des ventes et du stock
          </p>
        </div>
        <div className="flex items-center justify-center py-12">
          <p className="text-charcoal/56">
            {loading ? "Chargement des données..." : "Aucune donnée disponible"}
          </p>
        </div>
      </div>
    );
  }
  const METRIC_LABEL = {
    revenue: "CA",
    orders: "Commandes",
    gross_profit: "Marge brute",
  };

  const topRevenueProduct = data.topProducts[0] ?? null;
  const topMarginProduct = data.topProducts.length
    ? data.topProducts.reduce((best, item) =>
        item.grossProfit > best.grossProfit ? item : best,
      )
    : null;
  const topAvgPriceProduct = data.topProducts.length
    ? data.topProducts.reduce((best, item) =>
        item.averageSoldPrice > best.averageSoldPrice ? item : best,
      )
    : null;
  const topCategory = data.categories[0] ?? null;
  const topMarginCategory = data.categories.length
    ? data.categories.reduce((best, item) =>
        item.grossProfit > best.grossProfit ? item : best,
      )
    : null;
  const categoryRevenueTotal = data.categories.reduce(
    (sum, category) => sum + category.revenue,
    0,
  );
  const signalSummary = data.inventorySignals.reduce<
    Record<InventorySignalType, number>
  >(
    (acc, signal) => {
      acc[signal.signalType] += 1;
      return acc;
    },
    {
      out_of_stock: 0,
      low_stock_bestseller: 0,
      fast_moving: 0,
      slow_moving: 0,
    },
  );
  const sortedSignals = [...data.inventorySignals].sort((a, b) => {
    const rankDiff = SIGNAL_RANK[a.signalType] - SIGNAL_RANK[b.signalType];
    if (rankDiff !== 0) return rankDiff;
    if (b.unitsSold !== a.unitsSold) return b.unitsSold - a.unitsSold;
    return a.stockQty - b.stockQty;
  });

  return (
    <div className="space-y-5" dir={getDirection(locale)}>
      {/* header */}
      <div>
        <h1 className="text-2xl font-medium tracking-tight text-charcoal">
          Analytiques
        </h1>
        <p className="mt-0.5 text-sm text-charcoal/56">
          Performance des ventes et du stock
        </p>
      </div>

      {/* filters */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-wrap gap-2">
            <div className="flex border border-charcoal/12 bg-white">
              {(["today", "7d", "30d", "month"] as AnalyticsRange[]).map(
                (r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => applyRange(r)}
                    className="px-3 py-2 text-[11px] font-medium uppercase tracking-[0.14em] text-charcoal/62 transition-colors hover:bg-[#F4ECE2]"
                  >
                    {r === "today"
                      ? "Auj."
                      : r === "7d"
                        ? "7j"
                        : r === "30d"
                          ? "30j"
                          : "Mois"}
                  </button>
                ),
              )}
            </div>
            <Input
              type="date"
              value={filters.dateFrom}
              onChange={(e) => setFilter("dateFrom", e.target.value)}
              className="w-40"
            />
            <Input
              type="date"
              value={filters.dateTo}
              onChange={(e) => setFilter("dateTo", e.target.value)}
              className="w-40"
            />
            <Select
              value={filters.category}
              onValueChange={(v) =>
                setFilter("category", v as AnalyticsFilters["category"])
              }
            >
              <SelectTrigger className="w-44">
                <SelectValue placeholder="Catégorie" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Toutes catégories</SelectItem>
                {productCategoryOptions.map((c) => (
                  <SelectItem key={c} value={c}>
                    {c}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select
              value={filters.source}
              onValueChange={(v) =>
                setFilter("source", v as AnalyticsFilters["source"])
              }
            >
              <SelectTrigger className="w-36">
                <SelectValue placeholder="Source" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Toutes sources</SelectItem>
                <SelectItem value="online">En ligne</SelectItem>
                <SelectItem value="in_store">Boutique</SelectItem>
              </SelectContent>
            </Select>
            <Select
              value={filters.promotion}
              onValueChange={(v) =>
                setFilter("promotion", v as AnalyticsFilters["promotion"])
              }
            >
              <SelectTrigger className="w-36">
                <SelectValue placeholder="Promotion" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tout</SelectItem>
                <SelectItem value="promoted">Promos</SelectItem>
                <SelectItem value="regular">Prix normal</SelectItem>
              </SelectContent>
            </Select>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setFilters(emptyAnalyticsFilters)}
            >
              Réinitialiser
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* KPIs */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
        {data.kpis.map((kpi) => (
          <StatCard
            key={kpi.id}
            label={kpi.labelFr}
            value={kpi.formattedValue}
          />
        ))}
      </div>

      {/* chart + order stats */}
      <div className="grid gap-5 xl:grid-cols-[1fr_22rem]">
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Évolution</CardTitle>
              <div className="flex border border-charcoal/12 bg-white">
                {(["revenue", "orders", "gross_profit"] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setChartMetric(m)}
                    className={cn(
                      "px-2.5 py-1.5 text-[11px] font-medium uppercase tracking-[0.12em] transition-colors",
                      chartMetric === m
                        ? "bg-charcoal text-cream"
                        : "text-charcoal/62 hover:bg-[#F4ECE2]",
                    )}
                  >
                    {METRIC_LABEL[m]}
                  </button>
                ))}
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <RevenueChart
              points={data.revenuePoints}
              metric={chartMetric}
              locale={locale}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Commandes</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {[
              {
                label: "Total",
                value: fmt(data.orderAnalytics.totalOrders, locale),
              },
              {
                label: "Livrées",
                value: fmt(data.orderAnalytics.deliveredOrders, locale),
              },
              {
                label: "Terminées",
                value: fmt(data.orderAnalytics.completedOrders, locale),
              },
              {
                label: "Retournées",
                value: fmt(data.orderAnalytics.returnedOrders, locale),
              },
              {
                label: "Annulées",
                value: fmt(data.orderAnalytics.cancelledOrders, locale),
              },
              {
                label: "Valeur moyenne",
                value: formatCurrency(
                  data.orderAnalytics.averageOrderValue,
                  locale,
                ),
              },
              {
                label: "Taux annulation",
                value: `${data.orderAnalytics.cancellationRate.toFixed(1)}%`,
              },
              {
                label: "En ligne",
                value: fmt(data.orderAnalytics.onlineOrders, locale),
              },
              {
                label: "Boutique",
                value: fmt(data.orderAnalytics.inStoreOrders, locale),
              },
              {
                label: "Payées",
                value: fmt(data.orderAnalytics.paidOrders, locale),
              },
              {
                label: "Impayées",
                value: fmt(data.orderAnalytics.unpaidOrders, locale),
              },
            ].map(({ label, value }) => (
              <div
                key={label}
                className="flex items-center justify-between text-sm"
              >
                <span className="text-charcoal/60">{label}</span>
                <span className="font-medium">{value}</span>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="products" className="space-y-4">
        <TabsList className="grid w-full grid-cols-2 gap-1 border border-charcoal/10 bg-[#FBF8F4] p-1 md:grid-cols-4">
          <TabsTrigger value="products" className="w-full rounded-none">
            Top produits
          </TabsTrigger>
          <TabsTrigger value="categories" className="w-full rounded-none">
            Catégories
          </TabsTrigger>
          <TabsTrigger value="revenue" className="w-full rounded-none">
            Revenus
          </TabsTrigger>
          <TabsTrigger value="signals" className="w-full rounded-none">
            Signaux stock
          </TabsTrigger>
        </TabsList>

        <TabsContent value="products" className="space-y-4">
          <Card className="overflow-hidden">
            <CardHeader className="border-b border-charcoal/8 pb-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1">
                  <CardTitle>Top produits</CardTitle>
                  <CardDescription>
                    Classement des articles les plus performants sur le chiffre
                    d&apos;affaires net de la période filtrée.
                  </CardDescription>
                </div>
                <Badge variant="secondary" className="rounded-none">
                  {fmt(data.topProducts.length, locale)} produits
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-4 p-4">
              <div className="grid gap-3 sm:grid-cols-3">
                <SummaryTile
                  label="Produit leader"
                  value={topRevenueProduct?.productNameFr ?? "—"}
                  note={topRevenueProduct ? topRevenueProduct.category : "Aucune donnée"}
                />
                <SummaryTile
                  label="Marge leader"
                  value={
                    topMarginProduct
                      ? formatCurrency(topMarginProduct.grossProfit, locale)
                      : "—"
                  }
                  note={topMarginProduct ? topMarginProduct.productNameFr : "Aucune donnée"}
                />
                <SummaryTile
                  label="Prix moyen max"
                  value={
                    topAvgPriceProduct
                      ? formatCurrency(topAvgPriceProduct.averageSoldPrice, locale)
                      : "—"
                  }
                  note={
                    topAvgPriceProduct ? topAvgPriceProduct.productNameFr : "Aucune donnée"
                  }
                />
              </div>

              <div className="overflow-hidden border border-charcoal/10 bg-white">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-[#FBF8F4]">
                      <TableHead className="text-[11px] uppercase tracking-[0.14em] text-charcoal/52">
                        #
                      </TableHead>
                      <TableHead className="text-[11px] uppercase tracking-[0.14em] text-charcoal/52">
                        Produit
                      </TableHead>
                      <TableHead className="text-[11px] uppercase tracking-[0.14em] text-charcoal/52">
                        Vendu
                      </TableHead>
                      <TableHead className="text-[11px] uppercase tracking-[0.14em] text-charcoal/52">
                        CA net
                      </TableHead>
                      <TableHead className="text-[11px] uppercase tracking-[0.14em] text-charcoal/52">
                        Prix moyen
                      </TableHead>
                      <TableHead className="text-[11px] uppercase tracking-[0.14em] text-charcoal/52">
                        Marge brute
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {data.topProducts.length === 0 ? (
                      <TableRow>
                        <TableCell
                          colSpan={6}
                          className="py-8 text-center text-charcoal/40"
                        >
                          Aucune donnée
                        </TableCell>
                      </TableRow>
                    ) : (
                      data.topProducts.map((p, i) => (
                        <TableRow key={p.productId}>
                          <TableCell className="text-xs text-charcoal/40">
                            {i + 1}
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-3">
                              <img
                                src={p.image || "/logo.svg"}
                                alt={p.productNameFr}
                                className="h-10 w-10 shrink-0 border border-charcoal/10 object-cover"
                                loading="lazy"
                                decoding="async"
                              />
                              <div className="min-w-0">
                                <p className="font-medium leading-tight">
                                  {p.productNameFr}
                                </p>
                                <p className="text-xs text-charcoal/50">
                                  {p.category}
                                </p>
                              </div>
                            </div>
                          </TableCell>
                          <TableCell>{fmt(p.unitsSold, locale)}</TableCell>
                          <TableCell>{formatCurrency(p.revenue, locale)}</TableCell>
                          <TableCell>
                            {formatCurrency(p.averageSoldPrice, locale)}
                          </TableCell>
                          <TableCell>
                            {formatCurrency(p.grossProfit, locale)}
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="categories" className="space-y-4">
          <Card className="overflow-hidden">
            <CardHeader className="border-b border-charcoal/8 pb-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1">
                  <CardTitle>Catégories</CardTitle>
                  <CardDescription>
                    Répartition des ventes par catégorie, avec la part de chiffre
                    d&apos;affaires et la marge associée.
                  </CardDescription>
                </div>
                <Badge variant="secondary" className="rounded-none">
                  {fmt(data.categories.length, locale)} catégories
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-4 p-4">
              <div className="grid gap-3 sm:grid-cols-3">
                <SummaryTile
                  label="Catégorie leader"
                  value={topCategory ? topCategory.category : "—"}
                  note={
                    topCategory
                      ? `${fmt(topCategory.unitsSold, locale)} vendus · ${topCategory.salesShare.toFixed(0)}%`
                      : "Aucune donnée"
                  }
                />
                <SummaryTile
                  label="Marge leader"
                  value={
                    topMarginCategory
                      ? formatCurrency(topMarginCategory.grossProfit, locale)
                      : "—"
                  }
                  note={topMarginCategory ? topMarginCategory.category : "Aucune donnée"}
                />
                <SummaryTile
                  label="CA cumulé"
                  value={formatCurrency(categoryRevenueTotal, locale)}
                  note={data.categories.length ? "Somme des catégories visibles" : "Aucune donnée"}
                />
              </div>

              <div className="overflow-hidden border border-charcoal/10 bg-white">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-[#FBF8F4]">
                      <TableHead className="text-[11px] uppercase tracking-[0.14em] text-charcoal/52">
                        Catégorie
                      </TableHead>
                      <TableHead className="text-[11px] uppercase tracking-[0.14em] text-charcoal/52">
                        Vendu
                      </TableHead>
                      <TableHead className="text-[11px] uppercase tracking-[0.14em] text-charcoal/52">
                        CA
                      </TableHead>
                      <TableHead className="text-[11px] uppercase tracking-[0.14em] text-charcoal/52">
                        Marge
                      </TableHead>
                      <TableHead className="text-[11px] uppercase tracking-[0.14em] text-charcoal/52">
                        Part
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {data.categories.length === 0 ? (
                      <TableRow>
                        <TableCell
                          colSpan={5}
                          className="py-8 text-center text-charcoal/40"
                        >
                          Aucune donnée
                        </TableCell>
                      </TableRow>
                    ) : (
                      data.categories.map((c) => (
                        <TableRow key={c.category}>
                          <TableCell className="font-medium">{c.category}</TableCell>
                          <TableCell>{fmt(c.unitsSold, locale)}</TableCell>
                          <TableCell>{formatCurrency(c.revenue, locale)}</TableCell>
                          <TableCell>
                            {formatCurrency(c.grossProfit, locale)}
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <div className="h-1.5 w-24 bg-[#F6EFE6]">
                                <div
                                  className="h-full bg-charcoal"
                                  style={{ width: `${c.salesShare}%` }}
                                />
                              </div>
                              <span className="text-xs text-charcoal/50">
                                {c.salesShare.toFixed(0)}%
                              </span>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="revenue" className="space-y-4">
          <Card className="overflow-hidden">
            <CardHeader className="border-b border-charcoal/8 pb-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1">
                  <CardTitle>Revenus</CardTitle>
                  <CardDescription>
                    Lecture comptable plus lisible: produits, rentabilité et flux
                    d&apos;encaissement sont séparés.
                  </CardDescription>
                </div>
                <Badge variant="secondary" className="rounded-none">
                  Vue comptable
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="p-4">
              <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                <Card className="border-charcoal/10 bg-white">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm">Produits</CardTitle>
                    <CardDescription>
                      Chiffre d&apos;affaires hors livraison.
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <MetricLine
                      label="Sous-total produits"
                      value={formatCurrency(data.revenueAccounting.grossSales, locale)}
                    />
                    <MetricLine
                      label="Remises accordées"
                      value={formatCurrency(data.revenueAccounting.discountsGiven, locale)}
                    />
                    <MetricLine
                      label="Revenus produits nets"
                      value={formatCurrency(data.revenueAccounting.realizedRevenue, locale)}
                    />
                  </CardContent>
                </Card>

                <Card className="border-charcoal/10 bg-white">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm">Rentabilité</CardTitle>
                    <CardDescription>
                      Ce qui reste après coût de stock et impact promo.
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <MetricLine
                      label="COGS"
                      value={formatCurrency(data.revenueAccounting.costOfGoodsSold, locale)}
                    />
                    <MetricLine
                      label="Marge brute"
                      value={formatCurrency(data.revenueAccounting.grossProfit, locale)}
                    />
                    <MetricLine
                      label="Impact prix promo"
                      value={formatCurrency(data.revenueAccounting.customSoldPriceImpact, locale)}
                    />
                  </CardContent>
                </Card>

                <Card className="border-charcoal/10 bg-white">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm">Encaissement</CardTitle>
                    <CardDescription>
                      Livraison et impayés sont suivis séparément.
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <MetricLine
                      label="Livraison collectée"
                      value={formatCurrency(data.revenueAccounting.shippingRevenue, locale)}
                    />
                    <MetricLine
                      label="Montant impayé"
                      value={formatCurrency(data.revenueAccounting.unpaidAmount, locale)}
                    />
                    <MetricLine
                      label="Proxy net"
                      value={formatCurrency(data.revenueAccounting.netRevenueProxy, locale)}
                    />
                  </CardContent>
                </Card>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="signals" className="space-y-4">
          <Card className="overflow-hidden">
            <CardHeader className="border-b border-charcoal/8 pb-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1">
                  <CardTitle>Signaux stock</CardTitle>
                  <CardDescription>
                    Alertes de rotation et de rupture triées pour repérer vite les
                    priorités.
                  </CardDescription>
                </div>
                <Badge variant="secondary" className="rounded-none">
                  {fmt(data.inventorySignals.length, locale)} signaux
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-4 p-4">
              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                <SummaryTile
                  label="Ruptures"
                  value={fmt(signalSummary.out_of_stock, locale)}
                  note="stock à zéro"
                />
                <SummaryTile
                  label="Stock bas"
                  value={fmt(signalSummary.low_stock_bestseller, locale)}
                  note="best-sellers fragiles"
                />
                <SummaryTile
                  label="Rotation rapide"
                  value={fmt(signalSummary.fast_moving, locale)}
                  note="stocks qui descendent vite"
                />
                <SummaryTile
                  label="Rotation lente"
                  value={fmt(signalSummary.slow_moving, locale)}
                  note="stocks à surveiller"
                />
              </div>

              {sortedSignals.length === 0 ? (
                <div className="border border-charcoal/10 bg-white py-10 text-center text-sm text-charcoal/45">
                  Aucun signal
                </div>
              ) : (
                <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                  {sortedSignals.map((s, i) => (
                    <Card key={`${s.productId}-${s.signalType}-${i}`} className="border-charcoal/10 bg-white">
                      <CardContent className="space-y-3 p-4">
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0 space-y-1">
                            <p className="font-medium leading-tight text-charcoal">
                              {s.productNameFr}
                            </p>
                            <p className="text-xs text-charcoal/50">
                              {s.variantLabel}
                            </p>
                          </div>
                          <Badge
                            variant={SIGNAL_VARIANT[s.signalType]}
                            className="shrink-0 rounded-none"
                          >
                            {SIGNAL_LABEL[s.signalType]}
                          </Badge>
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <div className="border border-charcoal/10 bg-[#FBF8F4] p-3">
                            <p className="text-[10px] uppercase tracking-[0.14em] text-charcoal/45">
                              Stock
                            </p>
                            <p className="mt-1 text-sm font-medium text-charcoal">
                              {fmt(s.stockQty, locale)}
                            </p>
                          </div>
                          <div className="border border-charcoal/10 bg-[#FBF8F4] p-3">
                            <p className="text-[10px] uppercase tracking-[0.14em] text-charcoal/45">
                              Vendu
                            </p>
                            <p className="mt-1 text-sm font-medium text-charcoal">
                              {fmt(s.unitsSold, locale)}
                            </p>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
