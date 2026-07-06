import { describe, expect, it } from 'vitest';
import { adminNavItems, getAdminNavItem } from '@/lib/admin-nav';

describe('adminNavItems', () => {
  it('keeps the admin route order aligned with the shell', () => {
    expect(adminNavItems.map((item) => item.href)).toEqual([
      '/admin/dashboard',
      '/admin/orders',
      '/admin/products',
      '/admin/promotions',
      '/admin/analytics',
      '/admin/accounting',
      '/admin/settings'
    ]);
  });

  it('resolves route metadata for admin pages', () => {
    expect(getAdminNavItem('/admin/orders')?.key).toBe('orders');
    expect(getAdminNavItem('/admin/settings')?.key).toBe('settings');
  });
});
