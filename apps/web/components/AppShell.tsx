'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  BarChart3,
  Bell,
  ChevronDown,
  Factory,
  LayoutDashboard,
  LogOut,
  Menu,
  Send,
  ShieldCheck,
  Tags,
  Upload,
  Users,
  X,
  Zap,
} from 'lucide-react';
import { cn, formatDate } from '@/lib/api';
import { ROLE_LABELS } from '@/lib/labels';
import { useAuth } from './AuthProvider';
import { Logo } from './Logo';
import { Avatar } from './ui';

const navigation = [
  { href: '/', label: 'Tổng quan', icon: LayoutDashboard },
  { href: '/brands', label: 'Thương hiệu', icon: Tags },
  { href: '/factories', label: 'Nhà máy', icon: Factory },
  { href: '/contacts', label: 'Đầu mối', icon: Users },
  { href: '/partners', label: 'Cổng Partner', icon: Send },
  { href: '/import', label: 'Nhập liệu', icon: Upload },
  { href: '/reports', label: 'Báo cáo', icon: BarChart3, adminOnly: true },
  { href: '/team', label: 'Đội ngũ', icon: ShieldCheck, adminOnly: true },
];

const pageNames: Record<string, string> = {
  '/': 'Tổng quan',
  '/brands': 'Thương hiệu',
  '/factories': 'Nhà máy',
  '/contacts': 'Đầu mối',
  '/partners': 'Cổng Partner',
  '/import': 'Nhập liệu & so khớp',
  '/reports': 'Báo cáo tháng',
  '/team': 'Đội ngũ & phân quyền',
};

export function AppShell({ children }: { children: React.ReactNode }) {
  const { user, logout } = useAuth();
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    setMobileOpen(false);
    setMenuOpen(false);
  }, [pathname]);

  const isAdmin = user?.role === 'ADMIN';
  const visibleNav = navigation.filter((item) => !item.adminOnly || isAdmin);
  const pageName =
    pageNames[pathname] ||
    Object.entries(pageNames).find(
      ([path]) => path !== '/' && pathname.startsWith(path),
    )?.[1] ||
    'LabelRadar';

  const sidebar = (
    <div className="flex h-full flex-col bg-ink-950 text-white">
      <div className="flex items-center justify-between px-5 pb-5 pt-6">
        <Logo dark />
        <button
          type="button"
          className="rounded-lg p-2 text-white/60 hover:bg-white/10 hover:text-white lg:hidden"
          onClick={() => setMobileOpen(false)}
          aria-label="Đóng menu"
        >
          <X size={18} />
        </button>
      </div>
      <div className="mx-5 mb-5 h-px bg-white/8" />
      <nav className="flex-1 space-y-1 overflow-y-auto px-3">
        <p className="px-3 pb-2 pt-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-white/35">
          Không gian làm việc
        </p>
        {visibleNav.map((item) => {
          const Icon = item.icon;
          const active =
            item.href === '/'
              ? pathname === '/'
              : pathname === item.href || pathname.startsWith(`${item.href}/`);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                'group flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13.5px] font-medium transition-all',
                active
                  ? 'bg-lime-400 text-ink-950 shadow-[0_8px_24px_rgba(196,235,85,0.12)]'
                  : 'text-white/65 hover:bg-white/[0.07] hover:text-white',
              )}
            >
              <Icon
                size={17}
                strokeWidth={active ? 2.4 : 1.9}
                className={active ? 'text-ink-950' : 'text-white/45 group-hover:text-white/80'}
              />
              <span>{item.label}</span>
              {item.href === '/import' && !active && (
                <span className="ml-auto rounded-full bg-white/10 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-white/60">
                  Diff
                </span>
              )}
            </Link>
          );
        })}
      </nav>
      <div className="space-y-4 p-4">
        <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-4">
          <div className="mb-2 flex items-center gap-2 text-lime-300">
            <Zap size={14} />
            <span className="text-[10px] font-bold uppercase tracking-[0.16em]">
              Mẹo vận hành
            </span>
          </div>
          <p className="text-[12.5px] leading-relaxed text-white/55">
            Nạp danh sách tháng mới qua Import. Hệ thống tự chuẩn hóa slug và báo rõ dòng mới, trùng, cần cập nhật.
          </p>
          <Link
            href="/import"
            className="mt-3 inline-flex items-center gap-1.5 text-[12px] font-semibold text-lime-300 hover:text-lime-200"
          >
            Mở Import & Diff <span aria-hidden>→</span>
          </Link>
        </div>
        <div className="flex items-center justify-between px-1 text-[10px] font-medium uppercase tracking-[0.16em] text-white/25">
          <span>LabelRadar v1.0</span>
          <span>VN</span>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-canvas">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[248px] lg:block">{sidebar}</aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-[70] lg:hidden">
          <button
            type="button"
            className="absolute inset-0 bg-ink-950/50 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
            aria-label="Đóng menu"
          />
          <div className="absolute inset-y-0 left-0 w-[270px] shadow-float">{sidebar}</div>
        </div>
      )}

      <div className="lg:pl-[248px]">
        <header className="sticky top-0 z-30 flex h-[66px] items-center justify-between gap-4 border-b border-slate-200/70 bg-canvas/85 px-4 backdrop-blur-xl sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              className="rounded-lg border border-slate-200 bg-white p-2 text-slate-600 shadow-sm lg:hidden"
              onClick={() => setMobileOpen(true)}
              aria-label="Mở menu"
            >
              <Menu size={18} />
            </button>
            <div className="hidden items-center gap-2 text-[13px] sm:flex">
              <span className="text-slate-400">Không gian làm việc</span>
              <span className="text-slate-300">/</span>
              <span className="font-semibold text-ink-900">{pageName}</span>
            </div>
            <span className="truncate text-sm font-semibold text-ink-900 sm:hidden">{pageName}</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="hidden items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-[11px] font-medium text-slate-500 shadow-sm md:flex">
              <span className="h-1.5 w-1.5 rounded-full bg-moss-500" />
              {formatDate(new Date(), false)}
            </div>
            <button
              type="button"
              className="hidden rounded-xl border border-slate-200 bg-white p-2.5 text-slate-500 shadow-sm transition hover:text-ink-900 sm:block"
              aria-label="Thông báo"
              title="Thông báo"
            >
              <Bell size={17} />
            </button>
            <div className="relative">
              <button
                type="button"
                onClick={() => setMenuOpen((open) => !open)}
                className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white py-1.5 pl-1.5 pr-2.5 shadow-sm transition hover:border-slate-300"
              >
                <Avatar name={user?.fullName} size="sm" />
                <span className="hidden text-left leading-tight sm:block">
                  <span className="block max-w-[130px] truncate text-[12px] font-semibold text-ink-900">
                    {user?.fullName}
                  </span>
                  <span className="block text-[10px] text-slate-400">
                    {ROLE_LABELS[user?.role || ''] || user?.role}
                  </span>
                </span>
                <ChevronDown size={14} className="text-slate-400" />
              </button>
              {menuOpen && (
                <>
                  <button
                    type="button"
                    className="fixed inset-0 z-10 cursor-default"
                    onClick={() => setMenuOpen(false)}
                    aria-label="Đóng menu"
                  />
                  <div className="animate-enter absolute right-0 top-[calc(100%+8px)] z-20 w-64 rounded-2xl border border-slate-200 bg-white p-2 shadow-float">
                    <div className="border-b border-slate-100 px-3 py-2.5">
                      <p className="text-sm font-semibold text-ink-900">{user?.fullName}</p>
                      <p className="mt-0.5 truncate text-xs text-slate-500">{user?.email}</p>
                    </div>
                    <button
                      type="button"
                      onClick={logout}
                      className="mt-1 flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-sm text-slate-600 transition hover:bg-red-50 hover:text-red-700"
                    >
                      <LogOut size={15} />
                      Đăng xuất
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </header>
        <main className="mx-auto w-full max-w-[1480px] px-4 pb-16 pt-6 sm:px-6 sm:pt-8 lg:px-8">
          {children}
        </main>
      </div>
    </div>
  );
}
