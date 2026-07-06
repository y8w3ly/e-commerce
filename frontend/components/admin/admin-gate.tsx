'use client';

import { useEffect, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { ApiError, api_get } from '@/lib/api-client';
import { useAdminSessionStore } from '@/lib/stores/admin-session-store';

export function AdminGate({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const authenticated = useAdminSessionStore((state) => state.authenticated);
  const token = useAdminSessionStore((state) => state.token);
  const logout = useAdminSessionStore((state) => state.logout);
  const [hydrated, setHydrated] = useState(false);
  const [sessionChecked, setSessionChecked] = useState(false);

  useEffect(() => {
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) {
      return;
    }

    if (pathname === '/admin') {
      setSessionChecked(true);
      return;
    }

    if (!authenticated) {
      setSessionChecked(true);
      return;
    }

    if (!token) {
      logout();
      setSessionChecked(true);
      return;
    }

    let active = true;
    setSessionChecked(false);

    api_get('/auth/me/')
      .then(() => {
        if (active) {
          setSessionChecked(true);
        }
      })
      .catch((error) => {
        if (!active) {
          return;
        }

        if (error instanceof ApiError && error.status === 401) {
          logout();
          router.replace('/admin');
        }

        setSessionChecked(true);
      });

    return () => {
      active = false;
    };
  }, [authenticated, hydrated, logout, pathname, router, token]);

  useEffect(() => {
    if (hydrated && pathname !== '/admin' && !authenticated) {
      router.replace('/admin');
    }
  }, [authenticated, hydrated, pathname, router, sessionChecked]);

  if (!hydrated || (pathname !== '/admin' && !sessionChecked)) {
    return <div className="min-h-screen bg-cream" />;
  }

  if (pathname !== '/admin' && !authenticated) {
    return <div className="min-h-screen bg-cream" />;
  }

  return <>{children}</>;
}
