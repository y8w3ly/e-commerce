import { cn } from '@/lib/utils';

export function AdminPageHeader({ eyebrow, title, body, actions }: { eyebrow: string; title: string; body?: string; actions?: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-4 rounded-panel border border-charcoal/10 bg-white/80 p-6 shadow-card md:flex-row md:items-end md:justify-between">
      <div className="space-y-3">
        <p className="text-xs uppercase tracking-[0.28em] text-charcoal/45">{eyebrow}</p>
        <h1 className="text-3xl font-medium tracking-tight text-charcoal">{title}</h1>
        {body ? <p className="max-w-2xl text-sm leading-7 text-charcoal/65">{body}</p> : null}
      </div>
      {actions}
    </div>
  );
}

export function AdminStatCard({ label, value, helper }: { label: string; value: string; helper: string }) {
  return (
    <div className="rounded-panel border border-charcoal/10 bg-white/85 p-5 shadow-card">
      <p className="text-xs uppercase tracking-[0.22em] text-charcoal/45">{label}</p>
      <p className="mt-4 text-3xl font-medium text-charcoal">{value}</p>
      <p className="mt-2 text-sm text-charcoal/55">{helper}</p>
    </div>
  );
}

export function AdminPanel({ title, description, children, className }: { title: string; description?: string; children: React.ReactNode; className?: string }) {
  return (
    <section className={cn('rounded-panel border border-charcoal/10 bg-white/85 p-6 shadow-card', className)}>
      <div className="mb-5 space-y-2">
        <h2 className="text-xl font-medium text-charcoal">{title}</h2>
        {description ? <p className="text-sm leading-7 text-charcoal/60">{description}</p> : null}
      </div>
      {children}
    </section>
  );
}

export function StatusPill({ label }: { label: string }) {
  const tone =
    label === 'Completed' ? 'bg-emerald-100 text-emerald-800' :
    label === 'Delivered' ? 'bg-amber-100 text-amber-800' :
    label === 'Returned' ? 'bg-rose-100 text-rose-800' :
    label === 'Cancelled' ? 'bg-charcoal/10 text-charcoal/60' :
    'bg-sky-100 text-sky-900';

  return <span className={cn('inline-flex rounded-pill px-3 py-1 text-xs uppercase tracking-[0.18em]', tone)}>{label}</span>;
}
