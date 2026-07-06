import { cn } from '@/lib/utils';

export function Surface({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cn('rounded-panel border border-charcoal/10 bg-white/80 shadow-card backdrop-blur-sm', className)}>{children}</div>;
}
