'use client';

import { FormEvent, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  ArrowRight,
  Eye,
  EyeOff,
  Factory,
  Radar,
  Send,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { api } from '@/lib/api';
import { AuthUser } from '@/lib/types';
import { Logo } from '@/components/Logo';

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    fetch('/api/auth/me', { credentials: 'include' })
      .then((response) => {
        if (active && response.ok) router.replace('/');
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [router]);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const result = await api<{ user: AuthUser }>('/auth/login', {
        method: 'POST',
        json: { email, password },
      });
      if (result.user) {
        const next =
          typeof window !== 'undefined'
            ? new URLSearchParams(window.location.search).get('next')
            : null;
        router.replace(next && next.startsWith('/') ? next : '/');
        router.refresh();
      }
    } catch (err) {
      setError((err as Error).message || 'Đăng nhập thất bại.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="grid min-h-screen bg-white lg:grid-cols-[1.08fr_0.92fr]">
      <section className="relative hidden overflow-hidden bg-ink-950 text-white lg:flex lg:flex-col lg:justify-between">
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.35]"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(255,255,255,0.05) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.05) 1px, transparent 1px)',
            backgroundSize: '56px 56px',
          }}
        />
        <div className="pointer-events-none absolute -right-40 top-1/2 h-[640px] w-[640px] -translate-y-1/2 opacity-70">
          <div className="absolute inset-0 rounded-full border border-lime-300/15" />
          <div className="absolute inset-[14%] rounded-full border border-lime-300/20" />
          <div className="absolute inset-[29%] rounded-full border border-lime-300/25" />
          <div className="absolute inset-[44%] rounded-full border border-lime-300/35" />
          <div className="absolute left-1/2 top-1/2 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-lime-400 shadow-[0_0_30px_8px_rgba(196,235,85,0.35)]" />
          <div className="absolute left-1/2 top-1/2 h-[1px] w-[260px] origin-left -rotate-[35deg] bg-gradient-to-r from-lime-300/70 to-transparent" />
          <div className="absolute left-1/2 top-1/2 h-[1px] w-[190px] origin-left rotate-[130deg] bg-gradient-to-r from-lime-300/30 to-transparent" />
        </div>

        <div className="relative z-10 p-10 xl:p-14">
          <Logo dark />
        </div>

        <div className="relative z-10 max-w-[640px] px-10 pb-8 xl:px-14">
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-lime-300/20 bg-lime-300/10 px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-lime-300">
            <Sparkles size={13} />
            Prospecting OS cho ngành tem nhãn
          </div>
          <h1 className="font-display text-[50px] font-medium leading-[1.04] tracking-[-0.03em] text-white xl:text-[60px]">
            Mỗi tháng, biết rõ
            <br />
            <span className="italic text-lime-300">thương hiệu nào mới.</span>
          </h1>
          <p className="mt-6 max-w-lg text-[15px] leading-relaxed text-white/55">
            Chuẩn hóa danh sách thương hiệu, map nhà máy OEM/ODM tại Việt Nam và biến mỗi
            đầu mối thành một cuộc hội thoại có thể đo lường.
          </p>

          <div className="mt-10 grid max-w-xl grid-cols-3 gap-3">
            {[
              { icon: Radar, title: 'Monthly Diff', text: 'Đếm mới · trùng · cập nhật' },
              { icon: Factory, title: 'Factory Map', text: 'Brand → nhà máy cấp 1/2' },
              { icon: Send, title: 'Outreach', text: 'Portal · email · LinkedIn' },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="rounded-2xl border border-white/10 bg-white/[0.04] p-4 backdrop-blur-sm"
                >
                  <Icon size={18} className="mb-3 text-lime-300" />
                  <p className="text-[13px] font-semibold text-white">{item.title}</p>
                  <p className="mt-1 text-[11px] leading-relaxed text-white/40">{item.text}</p>
                </div>
              );
            })}
          </div>
        </div>

        <div className="relative z-10 flex items-center gap-6 border-t border-white/10 px-10 py-6 text-[11px] text-white/35 xl:px-14">
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck size={13} /> Phân quyền theo vai trò
          </span>
          <span>Dữ liệu công khai có nguồn</span>
          <span className="hidden xl:inline">Chuẩn hóa 3 tầng</span>
        </div>
      </section>

      <section className="flex flex-col justify-center bg-canvas px-6 py-10 sm:px-10 lg:px-14 xl:px-20">
        <div className="mx-auto w-full max-w-[420px]">
          <div className="mb-10 lg:hidden">
            <Logo />
          </div>
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-moss-600">
            Chào mừng trở lại
          </p>
          <h2 className="mt-2 text-[32px] font-bold leading-tight tracking-[-0.035em] text-ink-950">
            Đăng nhập vào LabelRadar
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-500">
            Tiếp tục theo dõi pipeline, cập nhật hoạt động và đẩy nhanh vòng
            tiếp cận khách hàng mới.
          </p>

          <form onSubmit={submit} className="mt-8 space-y-4">
            <div>
              <label htmlFor="email" className="label">
                Email công việc
              </label>
              <input
                id="email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="ten@congty.vn"
                className="input !bg-white !py-3"
              />
            </div>
            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label htmlFor="password" className="label !mb-0">
                  Mật khẩu
                </label>
              </div>
              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="Nhập mật khẩu được cấp"
                  className="input !bg-white !py-3 !pr-11"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((value) => !value)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
                  aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                >
                  {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
            </div>

            {error && (
              <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="btn-primary !mt-6 w-full !py-3.5 text-[14px]"
            >
              {submitting ? (
                <>
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                  Đang xác thực...
                </>
              ) : (
                <>
                  Vào không gian làm việc
                  <ArrowRight size={16} />
                </>
              )}
            </button>
          </form>

          <div className="mt-8 rounded-2xl border border-slate-200 bg-white/70 p-4">
            <p className="text-[12px] leading-relaxed text-slate-500">
              Tài khoản được cấp bởi quản lý Marketing. Nếu bạn chưa có quyền truy cập,
              vui lòng liên hệ quản trị viên không gian làm việc.
            </p>
          </div>
          <p className="mt-8 text-center text-[11px] text-slate-400">
            © {new Date().getFullYear()} LabelRadar · Internal B2B workspace
          </p>
        </div>
      </section>
    </div>
  );
}
