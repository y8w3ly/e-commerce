import type { ComponentType, SVGProps } from 'react';
import type { LocalizedLabel } from '@/lib/types';
import { cn } from '@/lib/utils';

type AdminIconProps = SVGProps<SVGSVGElement>;

function DashboardIcon({ className, ...props }: AdminIconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className={cn('h-4 w-4', className)} {...props}>
      <path d="M4 5.5h7v5H4zM13 5.5h7v13h-7zM4 12.5h7v6H4z" />
    </svg>
  );
}

function OrdersIcon({ className, ...props }: AdminIconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className={cn('h-4 w-4', className)} {...props}>
      <path d="M7 4.5h10l2 2v13H5v-15z" />
      <path d="M9 9.5h6M9 13h6M9 16.5h4" />
    </svg>
  );
}

function ProductsIcon({ className, ...props }: AdminIconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className={cn('h-4 w-4', className)} {...props}>
      <path d="M12 3.5 4.5 7.5 12 11l7.5-3.5L12 3.5Z" />
      <path d="M4.5 7.5v9L12 20.5l7.5-4v-9" />
      <path d="M12 11v9.5" />
    </svg>
  );
}

function PromotionsIcon({ className, ...props }: AdminIconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className={cn('h-4 w-4', className)} {...props}>
      <path d="M7 4.5h10l3 3v9l-3 3H7l-3-3v-9l3-3Z" />
      <path d="m9 15 6-6M9.5 9.5h.01M14.5 14.5h.01" />
    </svg>
  );
}

function AnalyticsIcon({ className, ...props }: AdminIconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className={cn('h-4 w-4', className)} {...props}>
      <path d="M4.5 19.5h15" />
      <path d="M7.5 16.5V11M12 16.5V7.5M16.5 16.5v-3" />
    </svg>
  );
}

function AccountingIcon({ className, ...props }: AdminIconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className={cn('h-4 w-4', className)} {...props}>
      <path d="M5 6.5h14v11H5z" />
      <path d="M8 10.5h8M8 14h5" />
      <path d="M16.5 4.5v4M7.5 4.5v4" />
    </svg>
  );
}

function SettingsIcon({ className, ...props }: AdminIconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className={cn('h-4 w-4', className)} {...props}>
      <path d="M12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7Z" />
      <path d="M19 12a7 7 0 0 0-.08-1l2.02-1.57-2-3.46-2.45 1A7.97 7.97 0 0 0 14.5 5l-.37-2.5h-4.26L9.5 5a7.97 7.97 0 0 0-2 1.97l-2.45-1-2 3.46L5.08 11A7 7 0 0 0 5 12c0 .34.03.67.08 1L3.06 14.57l2 3.46 2.45-1A7.97 7.97 0 0 0 9.5 19l.37 2.5h4.26l.37-2.5a7.97 7.97 0 0 0 2-1.97l2.45 1 2-3.46L18.92 13c.05-.33.08-.66.08-1Z" />
    </svg>
  );
}

export type AdminNavItem = {
  key: 'dashboard' | 'orders' | 'products' | 'promotions' | 'analytics' | 'accounting' | 'settings';
  label: LocalizedLabel;
  href: string;
  icon: ComponentType<AdminIconProps>;
};

export const adminNavItems: AdminNavItem[] = [
  {
    key: 'dashboard',
    href: '/admin/dashboard',
    label: { fr: 'Dashboard', ar: 'لوحة التحكم' },
    icon: DashboardIcon
  },
  {
    key: 'orders',
    href: '/admin/orders',
    label: { fr: 'Commandes', ar: 'الطلبات' },
    icon: OrdersIcon
  },
  {
    key: 'products',
    href: '/admin/products',
    label: { fr: 'Produits', ar: 'المنتجات' },
    icon: ProductsIcon
  },
  {
    key: 'promotions',
    href: '/admin/promotions',
    label: { fr: 'Promotions', ar: 'العروض' },
    icon: PromotionsIcon
  },
  {
    key: 'analytics',
    href: '/admin/analytics',
    label: { fr: 'Analytique', ar: 'التحليلات' },
    icon: AnalyticsIcon
  },
  {
    key: 'accounting',
    href: '/admin/accounting',
    label: { fr: 'Comptabilite', ar: 'المحاسبة' },
    icon: AccountingIcon
  },
  {
    key: 'settings',
    href: '/admin/settings',
    label: { fr: 'Parametres', ar: 'الاعدادات' },
    icon: SettingsIcon
  }
];

export function getAdminNavItem(pathname: string) {
  return adminNavItems.find((item) => pathname === item.href || pathname.startsWith(`${item.href}/`));
}
