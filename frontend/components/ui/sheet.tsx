'use client';

import { createContext, useContext, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { cn } from '@/lib/utils';

type SheetContextValue = {
  open: boolean;
  onOpenChange: (nextOpen: boolean) => void;
};

const SheetContext = createContext<SheetContextValue | null>(null);

function useSheetContext() {
  const context = useContext(SheetContext);

  if (!context) {
    throw new Error('Sheet components must be used inside <Sheet>.');
  }

  return context;
}

export function Sheet({
  open,
  onOpenChange,
  children
}: {
  open: boolean;
  onOpenChange: (nextOpen: boolean) => void;
  children: React.ReactNode;
}) {
  useEffect(() => {
    if (!open) {
      return;
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [open]);

  useEffect(() => {
    if (!open) {
      return;
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        onOpenChange(false);
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onOpenChange]);

  return <SheetContext.Provider value={{ open, onOpenChange }}>{children}</SheetContext.Provider>;
}

export function SheetContent({
  side = 'right',
  mobileOnly = true,
  className,
  children
}: {
  side?: 'left' | 'right';
  mobileOnly?: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  const { open, onOpenChange } = useSheetContext();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return null;
  }

  return createPortal(
    <div className={cn('fixed inset-0 z-50', mobileOnly && 'md:hidden', !open && 'pointer-events-none')}>
      <button
        type="button"
        aria-label="Close panel"
        onClick={() => onOpenChange(false)}
        className={cn('absolute inset-0 bg-charcoal/18 transition-opacity', open ? 'opacity-100' : 'opacity-0')}
      />
      <div
        role="dialog"
        aria-modal="true"
        className={cn(
          'absolute top-0 h-dvh w-full max-w-[21rem] border-charcoal/10 bg-[#f7efe6] shadow-none transition-transform duration-200',
          side === 'left' ? 'left-0 border-r' : 'right-0 border-l',
          open ? 'translate-x-0' : side === 'left' ? '-translate-x-full' : 'translate-x-full',
          className
        )}
      >
        {children}
      </div>
    </div>,
    document.body
  );
}

export function SheetClose({
  children,
  className
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const { onOpenChange } = useSheetContext();

  return (
    <button type="button" onClick={() => onOpenChange(false)} className={className}>
      {children}
    </button>
  );
}
