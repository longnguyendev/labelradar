'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  CalendarCheck,
  CheckCircle2,
  Download,
  Lock,
  Send,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { api, cn, compactNumber, formatDate, formatMonth, monthOptions } from '@/lib/api';
import {
  BRAND_STATUS_LABELS,
  BRAND_STATUS_STYLES,
  PRIORITY_SHORT,
  PRIORITY_STYLES,
} from '@/lib/labels';
import { Brand, DashboardData } from '@/lib/types';
import { useAuth } from '@/components/AuthProvider';
import { useToast } from '@/components/Toast';
import { FunnelBars, MonthlyBars } from '@/components/charts';
import {
  Avatar,
  Badge,
  EmptyState,
  Loader,
  PageHeader,
  ProgressBar,
} from '@/components/ui';

interface ReportsResponse {
  month: string;
  report: DashboardData;
  brands: Brand[];
  snapshot: {
    id: string;
    month: string;
    createdAt: string;
    updatedAt: string;
  } | null;
}

export default function ReportsPage() {
  const { isAdmin } = useAuth();
  const { push } = useToast();
  const [month, setMonth] = useState(monthOptions(1)[0].value);
  const [data, setData] = useState<ReportsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [capturing, setCapturing] = useState(false);

  const load = useCallback(async () => {
    if (!isAdmin) return;
    setLoading(true);
    try {
      setData(await api<ReportsResponse>(`/reports/monthly?month=${month}`));
    } catch (error) {
      push({
        kind: 'error',
        title: 'Không tải được báo cáo',
        message: (error as Error).message,
      });
    } finally {
      setLoading(false);
    }
  }, [isAdmin, month, push]);

  useEffect(() => {
    void load();
  }, [load]);

  const capture = async () => {
    setCapturing(true);
    try {
      await api('/dashboard/snapshot', { method: 'POST', json: { month } });
      push({
        kind: 'success',
        title: 'Đã chốt số liệu tháng',
        message: `${formatMonth(month)} được lưu vào monthly_snapshots và dùng cho báo cáo lịch sử.`,
      });
      await load();
    } catch (error) {
      push({ kind: 'error', title: 'Không thể chốt số liệu', message: (error as Error).message });
    } finally {
      setCapturing(false);
    }
  };

  if (!isAdmin) {
    return (
      <div className="card">
        <EmptyState
          icon={<Lock size={21} />}
          title="Báo cáo dành cho quản lý"
          description="Tài khoản nhân viên không có quyền xuất báo cáo tháng và xem hiệu suất toàn đội."
          action={
            <Link href="/" className="btn-primary">
              Về Tổng quan
            </Link>
          }
        />
      </div>
    );
  }

  const stats = data?.report.stats;
  const firstFunnel = data?.report.funnel[0]?.value || 0;
  const lastFunnel =
    data?.report.funnel[data.report.funnel.length - 1]?.value || 0;

  return (
    <div className="animate-enter">
      <PageHeader
        eyebrow="Báo cáo quản lý"
        title="Báo cáo tháng"
        description="Số liệu KPI, phễu chuyển đổi, hiệu suất nhân sự và danh sách thương hiệu mới của kỳ báo cáo. Chốt số liệu để cố định lịch sử."
        actions={
          <>
            <select
              value={month}
              onChange={(event) => setMonth(event.target.value)}
              className="input !w-auto !py-2.5 text-[13px] font-semibold"
              aria-label="Chọn kỳ báo cáo"
            >
              {monthOptions(18).map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={capture}
              disabled={capturing}
              className="btn-secondary"
            >
              <CalendarCheck size={15} />
              {capturing ? 'Đang chốt...' : 'Chốt số liệu tháng'}
            </button>
            <a
              href={`/api/reports/monthly/export?month=${month}`}
              className="btn-primary"
            >
              <Download size={15} />
              Xuất CSV
            </a>
          </>
        }
      />

      {loading && !data ? (
        <Loader label="Đang tổng hợp báo cáo..." />
      ) : !data || !stats ? null : (
        <div className="space-y-5">
          <div
            className={cn(
              'flex flex-wrap items-center justify-between gap-2 rounded-2xl border px-4 py-3 text-[12px]',
              data.snapshot
                ? 'border-moss-200 bg-moss-50/70 text-moss-800'
                : 'border-amber-200 bg-amber-50/70 text-amber-800',
            )}
          >
            <span className="inline-flex items-center gap-2">
              {data.snapshot ? <CheckCircle2 size={15} /> : <AlertTriangle size={15} />}
              {data.snapshot
                ? `Số liệu ${formatMonth(month)} đã được chốt lúc ${formatDate(data.snapshot.createdAt, true)}.`
                : `Kỳ ${formatMonth(month)} chưa có snapshot. Hãy chốt số liệu cuối kỳ.`}
            </span>
            <span className="text-[11px] opacity-70">
              Kỳ hiện tại luôn hiển thị số liệu trực tiếp; kỳ quá khứ ưu tiên snapshot.
            </span>
          </div>

          <div className="card overflow-hidden">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 px-5 py-5 sm:px-6">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-moss-600">
                  Báo cáo tháng {formatMonth(month)}
                </p>
                <h2 className="mt-1.5 text-[22px] font-bold tracking-[-0.03em] text-ink-950">
                  Tóm tắt điều hành
                </h2>
                <p className="mt-1 text-[12px] text-slate-400">
                  Nguồn: brands · factories · contacts · activities · monthly_snapshots
                </p>
              </div>
              <div className="rounded-2xl bg-ink-900 px-4 py-3 text-right text-white">
                <p className="text-[9.5px] font-semibold uppercase tracking-[0.16em] text-lime-300">
                  Tỷ lệ New → RFQ
                </p>
                <p className="mt-1 text-2xl font-bold tabular-nums">
                  {firstFunnel > 0 ? Math.round((lastFunnel / firstFunnel) * 100) : 0}%
                </p>
              </div>
            </div>
            <div className="grid gap-px bg-slate-100 sm:grid-cols-2 lg:grid-cols-4">
              {[
                {
                  label: 'Tổng thương hiệu theo dõi',
                  value: stats.totalBrands,
                  hint: `${stats.newBrandsMonth} thương hiệu mới trong kỳ`,
                  icon: Users,
                },
                {
                  label: 'Nhà máy đã map',
                  value: stats.mappedFactories,
                  hint: `${stats.mappedBrands} thương hiệu có nhà máy`,
                  icon: ShieldCheck,
                },
                {
                  label: 'Đầu mối hợp lệ',
                  value: stats.validContacts,
                  hint: `${stats.validContactRate}% thương hiệu có đầu mối`,
                  icon: CheckCircle2,
                },
                {
                  label: 'Outreach trong kỳ',
                  value: stats.outreachSent,
                  hint: `${stats.replies} phản hồi · ${stats.rfqCount} RFQ`,
                  icon: Send,
                },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <div key={item.label} className="bg-white p-5 sm:p-6">
                    <div className="mb-3 flex items-center justify-between">
                      <span className="text-[11.5px] font-medium text-slate-400">
                        {item.label}
                      </span>
                      <Icon size={15} className="text-slate-300" />
                    </div>
                    <p className="text-[32px] font-bold leading-none tracking-[-0.04em] tabular-nums text-ink-950">
                      {compactNumber(item.value)}
                    </p>
                    <p className="mt-2 text-[10.5px] text-slate-400">{item.hint}</p>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="grid gap-4 lg:grid-cols-[1.35fr_0.65fr]">
            <div className="card-pad">
              <div className="mb-5">
                <h3 className="text-[14px] font-bold text-ink-900">
                  Xu hướng thương hiệu mới
                </h3>
                <p className="mt-1 text-xs text-slate-400">
                  8 kỳ gần nhất, đếm theo first_seen_month
                </p>
              </div>
              <MonthlyBars months={data.report.months} selectedMonth={month} />
            </div>
            <div className="card-pad">
              <div className="mb-5">
                <h3 className="text-[14px] font-bold text-ink-900">Phễu chuyển đổi</h3>
                <p className="mt-1 text-xs text-slate-400">Tích lũy đến kỳ báo cáo</p>
              </div>
              <FunnelBars stages={data.report.funnel} />
            </div>
          </div>

          <div className="grid gap-4 lg:grid-cols-[1.15fr_0.85fr]">
            <div className="card overflow-hidden">
              <div className="flex items-start justify-between gap-3 border-b border-slate-100 px-5 py-4 sm:px-6">
                <div>
                  <h3 className="text-[14px] font-bold text-ink-900">
                    Hiệu suất nhân sự
                  </h3>
                  <p className="mt-1 text-xs text-slate-400">
                    Hoạt động trong kỳ {formatMonth(month)}
                  </p>
                </div>
              </div>
              {data.report.team.length === 0 ? (
                <EmptyState
                  icon={<Users size={19} />}
                  title="Chưa có nhân sự hoạt động"
                />
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[620px] text-left">
                    <thead className="table-head">
                      <tr>
                        <th>Nhân sự</th>
                        <th className="!text-right">Được giao</th>
                        <th className="!text-right">Đã map</th>
                        <th className="!text-right">Outreach</th>
                        <th className="!text-right">Phản hồi</th>
                        <th className="!text-right">RFQ</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.report.team.map((member) => (
                        <tr key={member.id} className="table-row">
                          <td>
                            <div className="flex items-center gap-2.5">
                              <Avatar name={member.fullName} size="sm" />
                              <div>
                                <p className="text-[12.5px] font-semibold text-ink-900">
                                  {member.fullName}
                                </p>
                                <p className="text-[10px] text-slate-400">{member.email}</p>
                              </div>
                            </div>
                          </td>
                          <td className="!text-right tabular-nums">{member.assignedBrands}</td>
                          <td className="!text-right tabular-nums">{member.mappedBrands}</td>
                          <td className="!text-right font-semibold tabular-nums text-ink-900">
                            {member.outreachSent}
                          </td>
                          <td className="!text-right tabular-nums">{member.replies}</td>
                          <td className="!text-right">
                            <span
                              className={cn(
                                'inline-flex min-w-7 justify-center rounded-md px-1.5 py-0.5 text-[11px] font-bold tabular-nums',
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
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <div className="card-pad">
              <h3 className="text-[14px] font-bold text-ink-900">Chỉ số kiểm soát</h3>
              <p className="mt-1 text-xs text-slate-400">Các tín hiệu cần quản lý chú ý</p>
              <div className="mt-5 space-y-4">
                {[
                  {
                    label: 'Follow-up quá hạn',
                    value: stats.overdueFollowUps,
                    tone: 'text-red-600',
                  },
                  {
                    label: 'Lead chờ duyệt ưu tiên',
                    value: stats.pendingPriorityApprovals,
                    tone: 'text-amber-600',
                  },
                  {
                    label: 'Thương hiệu đã thắng đơn',
                    value: stats.wonCount,
                    tone: 'text-moss-700',
                  },
                  {
                    label: 'Nhân sự đang hoạt động',
                    value: stats.activeExecutives,
                    tone: 'text-ink-900',
                  },
                ].map((item) => (
                  <div
                    key={item.label}
                    className="flex items-center justify-between border-b border-slate-100 pb-3 last:border-0 last:pb-0"
                  >
                    <span className="text-[12px] text-slate-500">{item.label}</span>
                    <span className={cn('text-lg font-bold tabular-nums', item.tone)}>
                      {item.value}
                    </span>
                  </div>
                ))}
              </div>
              <div className="mt-5 rounded-xl bg-slate-50 p-4">
                <div className="mb-1.5 flex items-center justify-between text-[11px]">
                  <span className="font-medium text-slate-500">
                    Tỷ lệ thương hiệu có đầu mối
                  </span>
                  <span className="font-bold text-ink-900">
                    {stats.validContactRate}%
                  </span>
                </div>
                <ProgressBar value={stats.validContactRate} />
              </div>
            </div>
          </div>

          <div className="card overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4 sm:px-6">
              <div>
                <h3 className="text-[14px] font-bold text-ink-900">
                  Thương hiệu mới trong kỳ
                </h3>
                <p className="mt-1 text-xs text-slate-400">
                  {data.brands.length} thương hiệu có first_seen_month = {month}
                </p>
              </div>
              <Badge className="bg-lime-100 text-moss-800">
                <CheckCircle2 size={11} />
                {formatMonth(month)}
              </Badge>
            </div>
            {data.brands.length === 0 ? (
              <EmptyState
                icon={<CalendarCheck size={20} />}
                title="Không có thương hiệu mới trong kỳ này"
                description="Dữ liệu sẽ xuất hiện sau khi import danh sách tháng."
              />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[840px] text-left">
                  <thead className="table-head">
                    <tr>
                      <th>Thương hiệu</th>
                      <th>Phân khúc</th>
                      <th>Quốc gia</th>
                      <th>Phụ trách</th>
                      <th>Nhóm ưu tiên</th>
                      <th>Trạng thái</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.brands.map((brand) => (
                      <tr key={brand.id} className="table-row">
                        <td>
                          <div className="flex items-center gap-2.5">
                            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-ink-900 text-[10px] font-bold text-lime-300">
                              {brand.name.slice(0, 2).toUpperCase()}
                            </span>
                            <div>
                              <p className="text-[12.5px] font-semibold text-ink-900">
                                {brand.name}
                              </p>
                              <p className="font-mono text-[9.5px] text-slate-400">
                                {brand.slug}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="text-[12px] text-slate-600">
                          {brand.segment || '—'}
                        </td>
                        <td className="text-[12px] text-slate-600">
                          {brand.country || '—'}
                        </td>
                        <td>
                          {brand.assignedTo ? (
                            <div className="flex items-center gap-2">
                              <Avatar name={brand.assignedTo.fullName} size="sm" />
                              <span className="text-[11.5px] text-slate-600">
                                {brand.assignedTo.fullName}
                              </span>
                            </div>
                          ) : (
                            <span className="text-[11.5px] text-slate-400">Chưa giao</span>
                          )}
                        </td>
                        <td>
                          <Badge className={PRIORITY_STYLES[brand.priorityTrack]}>
                            {PRIORITY_SHORT[brand.priorityTrack]}
                          </Badge>
                        </td>
                        <td>
                          <Badge className={BRAND_STATUS_STYLES[brand.status]}>
                            {BRAND_STATUS_LABELS[brand.status]}
                          </Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
