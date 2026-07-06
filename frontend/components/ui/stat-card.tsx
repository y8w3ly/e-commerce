import { TrendingDown, TrendingUp, Minus } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface StatCardProps {
  label: string;
  value: string | number;
  /** Optional descriptive sub-text shown below the value */
  sub?: string;
  /** Trend sign: positive = up (green), negative = down (red), 0 = flat */
  trend?: number;
  /** Small icon rendered top-right */
  icon?: React.ReactNode;
  className?: string;
}

export function StatCard({ label, value, sub, trend, icon, className }: StatCardProps) {
  const hasTrend = trend !== undefined;

  return (
    <div className={cn('flex overflow-hidden border border-charcoal/10 bg-white', className)}>
      {/* accent bar */}
      <span className="w-[3px] shrink-0 bg-charcoal/12" />

      <div className="flex min-w-0 flex-1 flex-col gap-0 px-4 py-4">
        {/* label row */}
        <div className="flex items-center justify-between gap-2">
          <p className="truncate text-[9px] font-semibold uppercase tracking-[0.22em] text-charcoal/38">
            {label}
          </p>
          {icon && (
            <span className="shrink-0 text-charcoal/20">{icon}</span>
          )}
        </div>

        {/* value */}
        <p className="mt-2.5 truncate text-[22px] font-semibold tabular-nums leading-none tracking-tight text-charcoal">
          {value}
        </p>

        {/* trend + sub */}
        {(sub || hasTrend) && (
          <div className="mt-2 flex items-center gap-1.5">
            {hasTrend && (
              trend! > 0 ? (
                <TrendingUp className="h-3 w-3 shrink-0 text-emerald-500" />
              ) : trend! < 0 ? (
                <TrendingDown className="h-3 w-3 shrink-0 text-rose-500" />
              ) : (
                <Minus className="h-3 w-3 shrink-0 text-charcoal/30" />
              )
            )}
            {sub && (
              <p className={cn(
                'truncate text-[11px] leading-tight',
                !hasTrend          && 'text-charcoal/48',
                hasTrend && trend! > 0 && 'text-emerald-600',
                hasTrend && trend! < 0 && 'text-rose-500',
                hasTrend && trend === 0 && 'text-charcoal/40',
              )}>
                {sub}
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
