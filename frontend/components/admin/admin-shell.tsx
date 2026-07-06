'use client';

import Link from 'next/link';
import { useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { LocaleSwitcher } from '@/components/layout/locale-switcher';
import { LogoMark } from '@/components/layout/logo-mark';
import { Sheet, SheetClose, SheetContent } from '@/components/ui/sheet';
import { localize, t } from '@/lib/i18n';
import { adminNavItems, getAdminNavItem } from '@/lib/admin-nav';
import { useAdminSessionStore } from '@/lib/stores/admin-session-store';
import { useLocaleStore } from '@/lib/stores/locale-store';
import { cn, getDirection } from '@/lib/utils';

function MenuIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className={cn('h-4 w-4', className)}>
      <path d="M4.5 7.5h15M4.5 12h15M4.5 16.5h15" />
    </svg>
  );
}

function PanelIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className={cn('h-4 w-4', className)}>
      <path d="M4.5 5.5h15v13h-15z" />
      <path d="M10 5.5v13" />
    </svg>
  );
}

function CloseIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className={cn('h-4 w-4', className)}>
      <path d="m6 6 12 12M18 6 6 18" />
    </svg>
  );
}

function LogoutIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className={cn('h-4 w-4', className)}>
      <path d="M10 5.5H6.5v13H10" />
      <path d="M13 8.5 17 12l-4 3.5M17 12H9" />
    </svg>
  );
}

function NavItems({
  collapsed,
  pathname,
  locale,
  onNavigate
}: {
  collapsed: boolean;
  pathname: string;
  locale: 'fr' | 'ar';
  onNavigate?: () => void;
}) {
  return (
    <nav className={cn('grid gap-1.5', locale === 'ar' && 'text-right')} dir={getDirection(locale)}>
      {adminNavItems.map((item) => {
        const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
        const Icon = item.icon;
        const label = localize(locale, item.label);

        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            title={collapsed ? label : undefined}
            aria-label={collapsed ? label : undefined}
            className={cn(
              'inline-flex items-center gap-3 border px-3 py-2.5 text-sm transition-colors',
              collapsed ? 'justify-center' : 'justify-start',
              active
                ? 'border-charcoal bg-charcoal text-cream'
                : 'border-transparent text-charcoal/66 hover:border-charcoal/12 hover:bg-white/55 hover:text-charcoal'
            )}
          >
            <Icon />
            {!collapsed ? <span className="truncate">{label}</span> : null}
          </Link>
        );
      })}
    </nav>
  );
}

function SidebarContent({
  pathname,
  locale,
  collapsed,
  showBrand = true,
  onNavigate,
  onLogout
}: {
  pathname: string;
  locale: 'fr' | 'ar';
  collapsed: boolean;
  showBrand?: boolean;
  onNavigate?: () => void;
  onLogout: () => void;
}) {
  return (
    <div className="flex h-full flex-col">
      {showBrand ? (
        <div className="flex items-center justify-center border-b border-charcoal/10 px-3 py-3">
          {collapsed ? (
            <Link href="/admin/dashboard" onClick={onNavigate} className="text-[11px] font-medium uppercase tracking-[0.28em] text-charcoal">
              ZM
            </Link>
          ) : (
            <LogoMark href="/admin/dashboard" className="h-6 w-auto" />
          )}
        </div>
      ) : null}

      <div className="flex-1 px-2 py-3">
        <NavItems collapsed={collapsed} pathname={pathname} locale={locale} onNavigate={onNavigate} />
      </div>

      <div className="border-t border-charcoal/10 px-2 py-3">
        <button
          type="button"
          onClick={onLogout}
          title={collapsed ? t(locale, 'admin.logout') : undefined}
          className={cn(
            'inline-flex w-full items-center border border-charcoal/12 bg-white px-3 py-2.5 text-sm text-charcoal transition-colors hover:border-charcoal/24',
            collapsed ? 'justify-center' : 'justify-start gap-3'
          )}
        >
          <LogoutIcon />
          {!collapsed ? <span>{t(locale, 'admin.logout')}</span> : null}
        </button>
      </div>
    </div>
  );
}

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const locale = useLocaleStore((state) => state.locale);
  const logout = useAdminSessionStore((state) => state.logout);
  const [desktopCollapsed, setDesktopCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  if (pathname === '/admin') {
    return <>{children}</>;
  }

  const activeItem = getAdminNavItem(pathname) ?? adminNavItems[0];

  function handleLogout() {
    logout();
    setMobileOpen(false);
    router.push('/admin');
  }

  return (
    <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
      <div className="min-h-screen bg-[#F4ECE2] text-charcoal" dir={getDirection(locale)}>
        <div className="mx-auto flex min-h-screen max-w-[1600px]">
          <aside
            className={cn(
              'hidden border-r border-charcoal/10 bg-[#f7efe6] md:flex md:flex-col md:transition-[width] md:duration-200',
              desktopCollapsed ? 'md:w-[4.75rem]' : 'md:w-[15.5rem]'
            )}
          >
            <SidebarContent
              pathname={pathname}
              locale={locale}
              collapsed={desktopCollapsed}
              onLogout={handleLogout}
            />
          </aside>

          <SheetContent side="left" className="w-full max-w-none">
            <div className="flex h-full flex-col">
              <div className="flex items-center justify-between border-b border-charcoal/10 px-4 py-3">
                <LogoMark href="/admin/dashboard" className="h-4 w-auto" />
                <SheetClose
                  className="inline-flex h-9 w-9 items-center justify-center border border-charcoal/12 bg-white text-charcoal"
                >
                  <span className="sr-only">{t(locale, 'admin.closeNavigation')}</span>
                  <CloseIcon />
                </SheetClose>
              </div>
              <div className="border-b border-charcoal/10 px-4 py-3">
                <LocaleSwitcher compact sharp />
              </div>
              <div className="flex-1">
                <SidebarContent
                  pathname={pathname}
                  locale={locale}
                  collapsed={false}
                  showBrand={false}
                  onNavigate={() => setMobileOpen(false)}
                  onLogout={handleLogout}
                />
              </div>
            </div>
          </SheetContent>

          <div className="flex min-w-0 flex-1 flex-col">
            <header className="flex items-center justify-between border-b border-charcoal/10 px-4 py-3 sm:px-5">
              <div className="flex min-w-0 items-center gap-2 sm:gap-3">
                <button
                  type="button"
                  onClick={() => setMobileOpen(true)}
                  className="inline-flex h-9 w-9 items-center justify-center border border-charcoal/12 bg-white text-charcoal md:hidden"
                  aria-label={t(locale, 'admin.openNavigation')}
                >
                  <MenuIcon />
                </button>
                <button
                  type="button"
                  onClick={() => setDesktopCollapsed((current) => !current)}
                  className="hidden h-9 w-9 items-center justify-center border border-charcoal/12 bg-white text-charcoal md:inline-flex"
                  aria-label={desktopCollapsed ? t(locale, 'admin.expandSidebar') : t(locale, 'admin.collapseSidebar')}
                >
                  <PanelIcon className={cn(desktopCollapsed && '-scale-x-100')} />
                </button>
                <div className="min-w-0">
                  <p className="text-[10px] uppercase tracking-[0.22em] text-charcoal/42">{t(locale, 'admin.sectionLabel')}</p>
                  <h1 className="truncate text-sm font-medium tracking-[0.01em] text-charcoal sm:text-[15px]">
                    {localize(locale, activeItem.label)}
                  </h1>
                </div>
              </div>

              <div className="shrink-0">
                <LocaleSwitcher compact sharp />
              </div>
            </header>

            <main className="flex-1 px-4 py-4 sm:px-5 sm:py-5">
              <div className="min-h-[calc(100vh-7rem)]">{children}</div>
            </main>
          </div>
        </div>
      </div>
    </Sheet>
  );
}
