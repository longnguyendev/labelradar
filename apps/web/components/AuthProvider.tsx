'use client';

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { AuthUser } from '@/lib/types';
import { Logo } from './Logo';

interface AuthContextValue {
  user: AuthUser | null;
  loading: boolean;
  isAdmin: boolean;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    let active = true;
    api<{ user: AuthUser }>('/auth/me')
      .then((data) => {
        if (active) setUser(data.user);
      })
      .catch(() => {
        if (active) router.replace('/login');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [router]);

  const logout = async () => {
    try {
      await api('/auth/logout', { method: 'POST' });
    } finally {
      router.replace('/login');
      router.refresh();
    }
  };

  const value = useMemo(
    () => ({ user, loading, isAdmin: user?.role === 'ADMIN', logout }),
    [user, loading],
  );

  if (loading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-canvas">
        <Logo />
        <div className="mt-6 h-5 w-5 animate-spin rounded-full border-2 border-slate-300 border-t-ink-900" />
        <p className="mt-3 text-xs font-medium text-slate-500">Đang mở không gian làm việc...</p>
      </div>
    );
  }
  if (!user) return null;

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside AuthProvider');
  return context;
}
