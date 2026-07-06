'use client';

import * as React from 'react';
import * as RechartsPrimitive from 'recharts';
import { cn } from '@/lib/utils';

// ─── config type ──────────────────────────────────────────────────────────────

export type ChartConfig = {
  [key: string]: {
    label?: React.ReactNode;
    color?: string;
    icon?: React.ComponentType;
  };
};

// ─── context ──────────────────────────────────────────────────────────────────

type ChartContextProps = { config: ChartConfig };
const ChartContext = React.createContext<ChartContextProps | null>(null);

export function useChart() {
  const ctx = React.useContext(ChartContext);
  if (!ctx) throw new Error('useChart must be used within a <ChartContainer />');
  return ctx;
}

// ─── container ────────────────────────────────────────────────────────────────

export function ChartContainer({
  config,
  className,
  children,
  ...props
}: React.HTMLAttributes<HTMLDivElement> & {
  config: ChartConfig;
  children: React.ComponentProps<typeof RechartsPrimitive.ResponsiveContainer>['children'];
}) {
  return (
    <ChartContext.Provider value={{ config }}>
      <div className={cn('w-full', className)} {...props}>
        <RechartsPrimitive.ResponsiveContainer width="100%" height="100%">
          {children}
        </RechartsPrimitive.ResponsiveContainer>
      </div>
    </ChartContext.Provider>
  );
}

// ─── tooltip ──────────────────────────────────────────────────────────────────

export const ChartTooltip = RechartsPrimitive.Tooltip;

export function ChartTooltipContent({
  active,
  payload,
  label,
  className,
  labelFormatter,
  formatter,
  hideLabel = false,
  indicator = 'dot',
}: {
  active?: boolean;
  payload?: RechartsPrimitive.TooltipPayload;
  label?: string;
  className?: string;
  labelFormatter?: (label: string) => React.ReactNode;
  formatter?: (value: number, name: string) => React.ReactNode;
  hideLabel?: boolean;
  indicator?: 'dot' | 'line';
}) {
  const { config } = useChart();

  if (!active || !payload?.length) return null;

  return (
    <div
      className={cn(
        'min-w-[9rem] rounded-md border border-charcoal/10 bg-white px-3 py-2 text-xs shadow-md',
        className,
      )}
    >
      {!hideLabel && label && (
        <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-charcoal/40">
          {labelFormatter ? labelFormatter(label) : label}
        </p>
      )}
      <div className="grid gap-1">
        {payload.map((item: RechartsPrimitive.TooltipPayloadEntry) => {
          const key = String(item.dataKey ?? 'value');
          const cfg = config[key];
          const color = cfg?.color ?? (item.color as string);
          const displayLabel = cfg?.label ?? item.name;
          return (
            <div key={key} className="flex items-center gap-2">
              {indicator === 'dot' ? (
                <span className="h-2 w-2 shrink-0 rounded-sm" style={{ backgroundColor: color }} />
              ) : (
                <span className="h-3 w-0.5 shrink-0" style={{ backgroundColor: color }} />
              )}
              <span className="text-charcoal/60">{displayLabel}</span>
              <span className="ml-auto font-medium tabular-nums text-charcoal">
                {formatter ? formatter(item.value as number, key) : (item.value as number).toLocaleString()}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ─── legend ───────────────────────────────────────────────────────────────────

export const ChartLegend = RechartsPrimitive.Legend;

export function ChartLegendContent({
  payload,
  className,
}: {
  payload?: Array<{ value: string; color: string }>;
  className?: string;
}) {
  const { config } = useChart();
  if (!payload?.length) return null;
  return (
    <div className={cn('flex flex-wrap items-center justify-center gap-4 pt-3', className)}>
      {payload.map((item) => {
        const cfg = config[item.value];
        return (
          <div key={item.value} className="flex items-center gap-1.5">
            <span
              className="h-2 w-2 shrink-0 rounded-sm"
              style={{ backgroundColor: cfg?.color ?? item.color }}
            />
            <span className="text-[10px] font-medium uppercase tracking-[0.14em] text-charcoal/50">
              {(cfg?.label as string) ?? item.value}
            </span>
          </div>
        );
      })}
    </div>
  );
}
