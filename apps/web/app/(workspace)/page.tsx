'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  Check,
  CircleDollarSign,
  Clock3,
  Download,
  Factory,
  MailCheck,
  MessageSquareReply,
  Plus,
  RefreshCw,
  Send,
  ShieldAlert,
  Sparkles,
  Tags,
  TrendingUp,
  Users,
} from 'lucide-react';
import { api, cn, compactNumber, formatDate, formatMonth, monthOptions } from '@/lib/api';
import {
  BRAND_STATUS_LABELS,
  CHANNEL_LABELS,
  CHANNEL_STYLES,
  PRIORITY_SHORT,
  PRIORITY_STYLES,
  ROLE_LABELS,
  STAGE_LABELS,
} from '@/lib/labels';
import { DashboardData } from '@/lib/types';
import { useAuth } from '@/components/AuthProvider';
import { useToast } from '@/components/Toast';
import { FunnelBars, MonthlyBars } from '@/components/charts';
import { Avatar, Badge, InlineAlert, Loader, PageHeader, ProgressBar } from '@/components/ui';

export default function DashboardPage() {
  const { user, isAdmin } = useAuth();
  const { push } = useToast();
  const [month, setMonth] = useState<string>('');
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [approvingId, setApprovingId] = useState<string | null>(null);

  const load = useCallback(
    async (selected: string, silent = false) => {
      if (!silent) setLoading(true);
      else setRefreshing(true);
      try {
        const query = selected ? `?month=${selected}` : '';
        const result = await api<DashboardData>(`/dashboard${query}`);
        setData(result);
        if (!selected) setMonth(result.month);
      } catch (error) {
        push({
          kind: 'error',
          title: 'Không tải được dashboard',
          message: (error as Error).message,
        });
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [push],
  );

  useEffect(() => {
    void load(month);
  }, [month, load]);

  const approve = async (id: string) => {
    setApprovingId(id);
    try {
      await api(`/brands/${id}/priority-approval`, {
        method: 'PATCH',
        json: { approved: true },
      });
      push({
        kind: 'success',
        title: 'Đã duyệt lead ưu tiên',
        message: 'Lead này đã sẵn sàng cho kế hoạch tiếp cận.',
      });
      await load(month, true);
    } catch (error) {
      push({ kind: 'error', title: 'Không thể duyệt', message: (error as Error).message });
    } finally {
      setApprovingId(null);
    }
  };

  if (loading && !data) {
    return (
      <div className="space-y-6">
        <div className="h-24 skeleton" />
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[1, 2, 3, 4].map((item) => (
            <div key={item} className="h-36 skeleton" />
          ))}
        </div>
        <div className="grid gap-4 lg:grid-cols-[1.55fr_1fr]">
          <div className="h-96 skeleton" />
          <div className="h-96 skeleton" />
        </div>
      </div>
    );
  }
  if (!data) return null;

  const { stats } = data;
  const kpis = [
    {
      label: 'Thương hiệu mới',
      value: stats.newBrandsMonth,
      sub: `Tổng ${stats.totalBrands} thương hiệu đang theo dõi`,
      icon: Tags,
      iconClass: 'bg-lime-100 text-moss-800',
    },
    {
      label: 'Nhà máy đã map',
      value: stats.mappedFactories,
      sub: `${stats.mappedBrands} thương hiệu đã có nhà máy`,
      icon: Factory,
      iconClass: 'bg-sky-50 text-sky-700',
    },
    {
      label: 'Tỷ lệ đầu mối hợp lệ',
      value: stats.validContactRate,
      suffix: '%',
      sub: `${stats.validContactBrands} thương hiệu có đầu mối xác minh`,
      icon: Users,
      iconClass: 'bg-violet-50 text-violet-700',
    },
    {
      label: 'Outreach trong kỳ',
      value: stats.outreachSent,
      sub: `${stats.replies} phản hồi · ${stats.rfqCount} RFQ`,
      icon: Send,
      iconClass: 'bg-orange-50 text-orange-700',
    },
  ];

  const secondary = [
    {
      label: 'Phản hồi',
      value: stats.replies,
      icon: MessageSquareReply,
      hint: 'Trong kỳ đang chọn',
    },
    {
      label: 'RFQ / Cơ hội',
      value: stats.rfqCount,
      icon: CircleDollarSign,
      hint: `${stats.wonCount} thương hiệu đã thắng đơn`,
    },
    {
      label: 'Follow-up quá hạn',
      value: stats.overdueFollowUps,
      icon: Clock3,
      hint: 'Cần xử lý hôm nay',
      tone: stats.overdueFollowUps > 0 ? 'text-red-600' : undefined,
    },
    {
      label: 'Lead chờ duyệt',
      value: stats.pendingPriorityApprovals,
      icon: ShieldAlert,
      hint: 'Direct / Factory-First',
    },
  ];

  const firstStage = data.funnel[0]?.value || 0;
  const lastStage = data.funnel[data.funnel.length - 1]?.value || 0;

  return (
    <div className="animate-enter">
      <PageHeader
        eyebrow="Bức tranh pipeline"
        title={`Xin chào, ${user?.fullName?.split(' ').slice(-1)[0] || 'bạn'}.`}
        description={`Toàn cảnh pipeline tháng ${formatMonth(month)} — từ thương hiệu mới, nhà máy gia công đến cuộc hội thoại đầu tiên.`}
        actions={
          <>
            <div className="relative">
              <CalendarDays
                size={15}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <select
                value={month}
                onChange={(event) => setMonth(event.target.value)}
                className="input !w-auto !py-2.5 !pl-9 !pr-8 text-[13px] font-semibold"
                aria-label="Chọn kỳ báo cáo"
              >
                {monthOptions().map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
            <button
              type="button"
              onClick={() => load(month, true)}
              className="btn-secondary !px-3"
              aria-label="Làm mới"
            >
              <RefreshCw size={15} className={refreshing ? 'animate-spin' : ''} />
            </button>
            {isAdmin && (
              <a
                href={`/api/reports/monthly/export?month=${month}`}
                className="btn-secondary"
              >
                <Download size={15} />
                <span className="hidden sm:inline">Xuất báo cáo</span>
              </a>
            )}
            <Link href="/import" className="btn-primary">
              <Plus size={16} />
              Nhập danh sách
            </Link>
          </>
        }
      />

      {!isAdmin && (
        <InlineAlert tone="info" className="mb-5">
          Bạn đang xem pipeline chung. Bạn có thể cập nhật trạng thái, ghi log và thêm bằng chứng;
          các trường dữ liệu gốc và thao tác xóa do quản lý phụ trách.
        </InlineAlert>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.label}
              className="card group relative overflow-hidden p-5 transition-shadow hover:shadow-[0_12px_36px_rgba(12,28,23,0.08)]"
            >
              <div className="mb-4 flex items-start justify-between">
                <span className="text-[12.5px] font-medium text-slate-500">{item.label}</span>
                <span
                  className={cn(
                    'flex h-9 w-9 items-center justify-center rounded-xl transition-transform group-hover:scale-105',
                    item.iconClass,
                  )}
                >
                  <Icon size={17} />
                </span>
              </div>
              <div className="flex items-baseline gap-1">
                <span className="text-[36px] font-bold leading-none tracking-[-0.04em] text-ink-950">
                  {compactNumber(item.value)}
                </span>
                {item.suffix && (
                  <span className="text-lg font-bold text-moss-600">{item.suffix}</span>
                )}
              </div>
              <p className="mt-2.5 text-[11.5px] leading-relaxed text-slate-400">{item.sub}</p>
            </div>
          );
        })}
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-[1.55fr_1fr]">
        <div className="card-pad">
          <div className="mb-6 flex items-start justify-between gap-4">
            <div>
              <h2 className="text-[15px] font-bold tracking-[-0.01em] text-ink-900">
                Thương hiệu mới theo tháng
              </h2>
              <p className="mt-1 text-xs text-slate-400">
                Đếm theo first_seen_month, không ghi đè khi tái import
              </p>
            </div>
            <span className="chip bg-moss-50 text-moss-700">
              <TrendingUp size={12} />
              8 kỳ gần nhất
            </span>
          </div>
          <MonthlyBars months={data.months} selectedMonth={month} />
        </div>
        <div className="card-pad">
          <div className="mb-6 flex items-start justify-between gap-4">
            <div>
              <h2 className="text-[15px] font-bold tracking-[-0.01em] text-ink-900">
                Phễu chuyển đổi
              </h2>
              <p className="mt-1 text-xs text-slate-400">Tích lũy đến kỳ đang chọn</p>
            </div>
            <div className="text-right">
              <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-400">
                Mới → RFQ
              </p>
              <p className="mt-0.5 text-lg font-bold tabular-nums text-ink-900">
                {firstStage > 0 ? Math.round((lastStage / firstStage) * 100) : 0}%
              </p>
            </div>
          </div>
          <FunnelBars stages={data.funnel} />
        </div>
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {secondary.map((item) => {
          const Icon = item.icon;
          return (
            <div key={item.label} className="card flex items-center gap-3.5 p-4">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-50 text-slate-500">
                <Icon size={17} />
              </span>
              <div className="min-w-0">
                <p className="truncate text-[11.5px] font-medium text-slate-500">{item.label}</p>
                <p
                  className={cn(
                    'mt-0.5 text-xl font-bold leading-none tabular-nums text-ink-900',
                    item.tone,
                  )}
                >
                  {compactNumber(item.value)}
                </p>
                <p className="mt-1 truncate text-[10.5px] text-slate-400">{item.hint}</p>
              </div>
            </div>
          );
        })}
      </div>

      <div
        className={cn(
          'mt-5 grid gap-4',
          isAdmin ? 'xl:grid-cols-2' : 'xl:grid-cols-[1.1fr_0.9fr]',
        )}
      >
        {isAdmin && (
          <div className="card overflow-hidden xl:col-span-2">
            <div className="flex items-start justify-between gap-3 px-5 pb-2 pt-5 sm:px-6">
              <div>
                <h2 className="text-[15px] font-bold tracking-[-0.01em] text-ink-900">
                  Tiến độ theo nhân sự
                </h2>
                <p className="mt-1 text-xs text-slate-400">
                  Xếp hạng theo outreach &amp; RFQ trong kỳ
                </p>
              </div>
              <Link
                href="/team"
                className="inline-flex items-center gap-1 text-xs font-semibold text-moss-700 hover:text-moss-800"
              >
                Đội ngũ <ArrowUpRight size={13} />
              </Link>
            </div>
            <div className="overflow-x-auto px-2 pb-2 sm:px-3">
              <table className="w-full min-w-[520px] text-left">
                <thead>
                  <tr className="text-[10px] font-semibold uppercase tracking-[0.1em] text-slate-400">
                    <th className="px-3 py-3 font-semibold">Nhân sự</th>
                    <th className="px-2 py-3 text-right font-semibold">Giao</th>
                    <th className="px-2 py-3 text-right font-semibold">Outreach</th>
                    <th className="px-2 py-3 text-right font-semibold">Reply</th>
                    <th className="px-3 py-3 text-right font-semibold">RFQ</th>
                  </tr>
                </thead>
                <tbody>
                  {data.team.map((member, index) => (
                    <tr key={member.id} className="border-t border-slate-100">
                      <td className="px-3 py-3.5">
                        <div className="flex items-center gap-2.5">
                          <div className="relative">
                            <Avatar name={member.fullName} size="sm" />
                            {index === 0 && member.outreachSent > 0 && (
                              <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-lime-400 text-ink-950 ring-2 ring-white">
                                <Check size={9} strokeWidth={3} />
                              </span>
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="truncate text-[12.5px] font-semibold text-ink-900">
                              {member.fullName}
                            </p>
                            <p className="truncate text-[10.5px] text-slate-400">
                              {member.assignedBrands} brand · {member.mappedBrands} đã map
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-2 py-3.5 text-right text-[12.5px] tabular-nums text-slate-600">
                        {member.assignedBrands}
                      </td>
                      <td className="px-2 py-3.5 text-right text-[12.5px] font-semibold tabular-nums text-ink-900">
                        {member.outreachSent}
                      </td>
                      <td className="px-2 py-3.5 text-right text-[12.5px] tabular-nums text-slate-600">
                        {member.replies}
                      </td>
                      <td className="px-3 py-3.5 text-right">
                        <span
                          className={cn(
                            'inline-flex min-w-7 items-center justify-center rounded-md px-1.5 py-0.5 text-[11px] font-bold tabular-nums',
                            member.rfqCount > 0
                              ? 'bg-orange-100 text-orange-800'
                              : 'text-slate-400',
                          )}
                        >
                          {member.rfqCount}
                        </span>
                      </td>
                    </tr>
                  ))}
                  {data.team.length === 0 && (
                    <tr>
                      <td colSpan={5} className="px-4 py-8 text-center text-sm text-slate-400">
                        Chưa có nhân sự đang hoạt động.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        <div className="card overflow-hidden">
          <div className="flex items-start justify-between gap-3 px-5 pb-2 pt-5 sm:px-6">
            <div>
              <h2 className="flex items-center gap-2 text-[15px] font-bold tracking-[-0.01em] text-ink-900">
                Follow-up quá hạn
                {data.overdue.length > 0 && (
                  <span className="rounded-full bg-red-100 px-2 py-0.5 text-[10px] font-bold text-red-700">
                    {data.overdue.length}
                  </span>
                )}
              </h2>
              <p className="mt-1 text-xs text-slate-400">
                {isAdmin ? 'Trên toàn bộ lead' : 'Lead bạn phụ trách'}
              </p>
            </div>
            <Clock3 size={17} className="text-slate-300" />
          </div>
          <div className="max-h-[300px] overflow-y-auto px-3 pb-3 sm:px-4">
            {data.overdue.length === 0 ? (
              <div className="px-3 py-10 text-center text-sm text-slate-400">
                Không có follow-up nào quá hạn. Tuyệt vời!
              </div>
            ) : (
              data.overdue.slice(0, 6).map((item) => (
                <Link
                  key={item.id}
                  href={`/brands?search=${encodeURIComponent(item.targetName)}`}
                  className="group flex items-start gap-3 rounded-xl px-3 py-3 transition hover:bg-red-50/50"
                >
                  <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-red-50 text-red-500">
                    <AlertTriangle size={14} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-2">
                      <p className="truncate text-[12.5px] font-semibold text-ink-900 group-hover:text-red-700">
                        {item.targetName}
                      </p>
                      <span className="shrink-0 text-[10px] font-medium text-red-600">
                        {formatDate(item.nextFollowUpDate)}
                      </span>
                    </div>
                    <p className="mt-0.5 truncate text-[11px] text-slate-400">
                      {STAGE_LABELS[item.stage] || item.stage} · {item.user.fullName}
                    </p>
                  </div>
                </Link>
              ))
            )}
          </div>
        </div>

        {isAdmin ? (
          <div className="space-y-4">
            <div className="card overflow-hidden">
              <div className="flex items-start justify-between gap-3 px-5 pb-2 pt-5">
                <div>
                  <h2 className="text-[15px] font-bold tracking-[-0.01em] text-ink-900">
                    Chờ duyệt ưu tiên
                  </h2>
                  <p className="mt-1 text-xs text-slate-400">Direct / Factory-First</p>
                </div>
                <Sparkles size={16} className="text-amber-500" />
              </div>
              <div className="max-h-[210px] overflow-y-auto px-3 pb-3">
                {data.pendingApprovals.length === 0 ? (
                  <p className="px-3 py-8 text-center text-sm text-slate-400">
                    Không có lead chờ duyệt.
                  </p>
                ) : (
                  data.pendingApprovals.slice(0, 4).map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 transition hover:bg-slate-50"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[12.5px] font-semibold text-ink-900">
                          {item.name}
                        </p>
                        <span
                          className={cn(
                            'mt-1 inline-block rounded-md px-1.5 py-0.5 text-[9.5px] font-semibold',
                            PRIORITY_STYLES[item.priorityTrack],
                          )}
                        >
                          {PRIORITY_SHORT[item.priorityTrack]}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => approve(item.id)}
                        disabled={approvingId === item.id}
                        className="btn-lime !rounded-lg !px-2.5 !py-1.5 !text-[11px]"
                      >
                        {approvingId === item.id ? '...' : 'Duyệt'}
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        ) : (
          <div className="card overflow-hidden">
            <div className="px-5 pb-2 pt-5">
              <h2 className="text-[15px] font-bold tracking-[-0.01em] text-ink-900">
                Hoạt động gần đây
              </h2>
              <p className="mt-1 text-xs text-slate-400">Log của bạn trong pipeline</p>
            </div>
            <div className="max-h-[300px] overflow-y-auto px-3 pb-3">
              {data.recent.length === 0 ? (
                <p className="px-3 py-8 text-center text-sm text-slate-400">
                  Chưa có hoạt động nào.
                </p>
              ) : (
                data.recent.slice(0, 6).map((item) => (
                  <div key={item.id} className="flex items-start gap-3 px-3 py-3">
                    <span
                      className={cn(
                        'mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[10px] font-bold',
                        CHANNEL_STYLES[item.channel],
                      )}
                    >
                      {item.channel.slice(0, 1)}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[12px] font-semibold text-ink-900">
                        {item.targetName}
                      </p>
                      <p className="mt-0.5 truncate text-[11px] text-slate-400">
                        {STAGE_LABELS[item.stage] || item.stage} ·{' '}
                        {formatDate(item.createdAt, true)}
                      </p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </div>

      {isAdmin && (
        <div className="mt-5 card overflow-hidden">
          <div className="flex items-center justify-between px-5 pb-2 pt-5 sm:px-6">
            <div>
              <h2 className="text-[15px] font-bold tracking-[-0.01em] text-ink-900">
                Hoạt động gần đây
              </h2>
              <p className="mt-1 text-xs text-slate-400">
                Cập nhật mới nhất từ toàn đội
              </p>
            </div>
            <Link
              href="/brands"
              className="inline-flex items-center gap-1 text-xs font-semibold text-moss-700 hover:text-moss-800"
            >
              Xem pipeline <ArrowRight size={13} />
            </Link>
          </div>
          <div className="grid divide-y divide-slate-100 px-5 pb-2 sm:grid-cols-2 sm:divide-y-0 sm:px-6 lg:grid-cols-4">
            {data.recent.slice(0, 4).map((item) => (
              <div key={item.id} className="flex items-start gap-3 py-3.5 pr-4">
                <span
                  className={cn(
                    'mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-[10px] font-bold',
                    CHANNEL_STYLES[item.channel],
                  )}
                >
                  {CHANNEL_LABELS[item.channel]?.slice(0, 2).toUpperCase()}
                </span>
                <div className="min-w-0">
                  <p className="truncate text-[12px] font-semibold text-ink-900">
                    {item.targetName}
                  </p>
                  <p className="mt-0.5 truncate text-[11px] text-slate-400">
                    {STAGE_LABELS[item.stage] || item.stage} · {item.user.fullName}
                  </p>
                  <p className="mt-1 text-[10px] text-slate-300">
                    {formatDate(item.createdAt, true)}
                  </p>
                </div>
              </div>
            ))}
            {data.recent.length === 0 && (
              <p className="col-span-full py-8 text-center text-sm text-slate-400">
                Chưa có hoạt động nào.
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
