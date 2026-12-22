'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CalendarClock,
  Check,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  ListChecks,
  RefreshCw,
  Search,
  Send,
} from 'lucide-react';
import { api, cn, formatDate, formatMonth } from '@/lib/api';
import {
  PORTAL_STATUS_LABELS,
  PORTAL_STATUS_STYLES,
  PRIORITY_SHORT,
  PRIORITY_STYLES,
} from '@/lib/labels';
import { PartnerItem } from '@/lib/types';
import { useToast } from '@/components/Toast';
import {
  Avatar,
  Badge,
  EmptyState,
  Loader,
  PageHeader,
  ProgressBar,
} from '@/components/ui';

export default function PartnersPage() {
  const { push } = useToast();
  const [items, setItems] = useState<PartnerItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setItems(await api<PartnerItem[]>('/partners'));
    } catch (error) {
      push({
        kind: 'error',
        title: 'Không tải được cổng Partner',
        message: (error as Error).message,
      });
    } finally {
      setLoading(false);
    }
  }, [push]);

  useEffect(() => {
    void load();
  }, [load]);

  const update = async (brandId: string, patch: Record<string, unknown>) => {
    setBusyId(brandId);
    try {
      const updated = await api<PartnerItem>(`/partners/${brandId}`, {
        method: 'PATCH',
        json: patch,
      });
      setItems((current) =>
        current.map((item) => (item.brandId === brandId ? updated : item)),
      );
    } catch (error) {
      push({
        kind: 'error',
        title: 'Không thể cập nhật hồ sơ',
        message: (error as Error).message,
      });
    } finally {
      setBusyId(null);
    }
  };

  const toggleChecklist = async (item: PartnerItem, index: number) => {
    const checklist = item.portal.checklist.map((entry, itemIndex) =>
      itemIndex === index ? { ...entry, done: !entry.done } : entry,
    );
    setItems((current) =>
      current.map((entry) =>
        entry.brandId === item.brandId
          ? {
              ...entry,
              portal: { ...entry.portal, checklist },
              progress: {
                done: checklist.filter((check) => check.done).length,
                total: checklist.length,
                percent: Math.round(
                  (checklist.filter((check) => check.done).length / checklist.length) * 100,
                ),
              },
            }
          : entry,
      ),
    );
    await update(item.brandId, { checklist });
  };

  const toggleExpanded = (brandId: string) => {
    setExpanded((current) => {
      const next = new Set(current);
      if (next.has(brandId)) next.delete(brandId);
      else next.add(brandId);
      return next;
    });
  };

  const filtered = useMemo(
    () =>
      items.filter((item) => {
        if (search && !item.brandName.toLowerCase().includes(search.toLowerCase())) {
          return false;
        }
        if (!statusFilter) return true;
        if (statusFilter === 'IN_PROGRESS') {
          return ['NOT_STARTED', 'PREPARING'].includes(item.portal.status);
        }
        if (statusFilter === 'REVIEW') {
          return ['SUBMITTED', 'UNDER_REVIEW'].includes(item.portal.status);
        }
        return item.portal.status === statusFilter;
      }),
    [items, search, statusFilter],
  );

  const avgProgress = items.length
    ? Math.round(
        items.reduce((sum, item) => sum + item.progress.percent, 0) / items.length,
      )
    : 0;
  const submitted = items.filter((item) =>
    ['SUBMITTED', 'UNDER_REVIEW', 'APPROVED'].includes(item.portal.status),
  ).length;
  const approved = items.filter((item) => item.portal.status === 'APPROVED').length;

  return (
    <div className="animate-enter">
      <PageHeader
        eyebrow="Kênh hợp tác chính thức"
        title="Cổng Partner & Supplier"
        description="Danh sách riêng các thương hiệu có Vendor Onboarding hoặc Responsible Sourcing. Theo dõi checklist hồ sơ năng lực và tiến độ nộp cổng."
        actions={
          <button type="button" onClick={() => load()} className="btn-secondary">
            <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
            Làm mới
          </button>
        }
      />

      <div className="mb-5 grid gap-3 sm:grid-cols-3">
        <div className="card flex items-center gap-3 p-4">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-lime-100 text-moss-800">
            <ListChecks size={17} />
          </span>
          <div>
            <p className="text-[11px] font-medium text-slate-400">Tỷ lệ hoàn thiện trung bình</p>
            <p className="mt-0.5 text-xl font-bold leading-none tabular-nums text-ink-900">
              {avgProgress}%
            </p>
          </div>
        </div>
        <div className="card flex items-center gap-3 p-4">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-50 text-violet-700">
            <Send size={17} />
          </span>
          <div>
            <p className="text-[11px] font-medium text-slate-400">Đã nộp / đang chờ duyệt</p>
            <p className="mt-0.5 text-xl font-bold leading-none tabular-nums text-ink-900">
              {submitted}
            </p>
          </div>
        </div>
        <div className="card flex items-center gap-3 p-4">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-moss-100 text-moss-800">
            <Check size={17} />
          </span>
          <div>
            <p className="text-[11px] font-medium text-slate-400">Đã được chấp thuận</p>
            <p className="mt-0.5 text-xl font-bold leading-none tabular-nums text-ink-900">
              {approved}
            </p>
          </div>
        </div>
      </div>

      <div className="card mb-4 p-4">
        <div className="grid gap-3 sm:grid-cols-[1.5fr_1fr]">
          <div className="relative">
            <Search
              size={15}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              className="input !py-2.5 !pl-9"
              placeholder="Tìm thương hiệu trong danh sách partner..."
            />
          </div>
          <select
            className="input !py-2.5"
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
          >
            <option value="">Tất cả trạng thái hồ sơ</option>
            <option value="IN_PROGRESS">Chưa bắt đầu / đang chuẩn bị</option>
            <option value="SUBMITTED">Đã nộp</option>
            <option value="UNDER_REVIEW">Đang được xem xét</option>
            <option value="APPROVED">Đã được duyệt</option>
            <option value="REJECTED">Bị từ chối</option>
          </select>
        </div>
      </div>

      {loading && items.length === 0 ? (
        <Loader label="Đang tải danh sách partner..." />
      ) : filtered.length === 0 ? (
        <div className="card">
          <EmptyState
            icon={<Send size={21} />}
            title="Không có partner phù hợp"
            description="Thử đổi bộ lọc hoặc bổ sung link cổng nhà cung cấp cho thương hiệu."
          />
        </div>
      ) : (
        <div className="grid gap-4 xl:grid-cols-2">
          {filtered.map((item) => {
            const isExpanded = expanded.has(item.brandId);
            const checklist = isExpanded
              ? item.portal.checklist
              : item.portal.checklist.slice(0, 4);
            const overdue =
              item.portal.deadline &&
              new Date(item.portal.deadline).getTime() < Date.now() &&
              !['APPROVED', 'SUBMITTED', 'UNDER_REVIEW'].includes(item.portal.status);
            return (
              <div
                key={item.brandId}
                className="card overflow-hidden transition-shadow hover:shadow-[0_14px_40px_rgba(12,28,23,0.08)]"
              >
                <div className="border-b border-slate-100 p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-ink-900 text-[13px] font-bold text-lime-300">
                        {item.brandName.slice(0, 2).toUpperCase()}
                      </span>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h2 className="truncate text-[15px] font-bold tracking-[-0.01em] text-ink-900">
                            {item.brandName}
                          </h2>
                          <Badge className={PRIORITY_STYLES[item.priorityTrack]}>
                            {PRIORITY_SHORT[item.priorityTrack]}
                          </Badge>
                        </div>
                        <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-slate-400">
                          {item.assignedTo && (
                            <span className="inline-flex items-center gap-1.5">
                              <Avatar
                                name={item.assignedTo.fullName}
                                size="sm"
                                className="!h-5 !w-5 !text-[8px]"
                              />
                              {item.assignedTo.fullName}
                            </span>
                          )}
                          {item.portal.sourcingType && (
                            <>
                              <span className="text-slate-300">·</span>
                              <span className="truncate">{item.portal.sourcingType}</span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>
                    <select
                      value={item.portal.status}
                      disabled={busyId === item.brandId}
                      onChange={(event) =>
                        update(item.brandId, { status: event.target.value })
                      }
                      className={cn(
                        'max-w-[155px] shrink-0 cursor-pointer rounded-lg border-0 px-2.5 py-1.5 text-[10.5px] font-semibold focus:outline-none focus:ring-2 focus:ring-moss-500/30',
                        PORTAL_STATUS_STYLES[item.portal.status],
                      )}
                      aria-label={`Trạng thái hồ sơ ${item.brandName}`}
                    >
                      {Object.entries(PORTAL_STATUS_LABELS).map(([value, label]) => (
                        <option key={value} value={value}>
                          {label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="mt-4">
                    <div className="mb-1.5 flex items-center justify-between text-[11px]">
                      <span className="font-medium text-slate-500">
                        Hồ sơ năng lực
                      </span>
                      <span className="font-semibold tabular-nums text-ink-900">
                        {item.progress.done}/{item.progress.total} hạng mục
                      </span>
                    </div>
                    <ProgressBar
                      value={item.progress.percent}
                      barClassName={
                        item.progress.percent === 100
                          ? 'bg-moss-600'
                          : item.progress.percent >= 50
                            ? 'bg-lime-500'
                            : 'bg-amber-400'
                      }
                    />
                  </div>

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
                    <span
                      className={cn(
                        'inline-flex items-center gap-1.5 text-[10.5px] font-medium',
                        overdue ? 'text-red-600' : 'text-slate-400',
                      )}
                    >
                      <CalendarClock size={12} />
                      {item.portal.deadline
                        ? `Hạn nộp ${formatDate(item.portal.deadline)}`
                        : 'Chưa đặt hạn nộp'}
                      {overdue ? ' · quá hạn' : ''}
                    </span>
                    {item.portal.portalUrl && (
                      <a
                        href={item.portal.portalUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-moss-700 hover:underline"
                      >
                        Mở cổng <ExternalLink size={11} />
                      </a>
                    )}
                  </div>
                </div>

                <div className="p-3 sm:p-4">
                  <div className="space-y-0.5">
                    {checklist.map((entry, index) => (
                      <button
                        key={entry.id}
                        type="button"
                        disabled={busyId === item.brandId}
                        onClick={() => toggleChecklist(item, index)}
                        className="group flex w-full items-start gap-3 rounded-xl px-2.5 py-2.5 text-left transition hover:bg-slate-50 disabled:opacity-60"
                      >
                        <span
                          className={cn(
                            'mt-0.5 flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-md border transition',
                            entry.done
                              ? 'border-moss-600 bg-moss-600 text-white'
                              : 'border-slate-300 bg-white text-transparent group-hover:border-moss-400',
                          )}
                        >
                          <Check size={11} strokeWidth={3} />
                        </span>
                        <span
                          className={cn(
                            'text-[12px] leading-relaxed',
                            entry.done
                              ? 'text-slate-400 line-through decoration-slate-300'
                              : 'text-slate-600',
                          )}
                        >
                          {entry.label}
                        </span>
                      </button>
                    ))}
                  </div>
                  {item.portal.checklist.length > 4 && (
                    <button
                      type="button"
                      onClick={() => toggleExpanded(item.brandId)}
                      className="mt-1 inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-semibold text-moss-700 hover:bg-moss-50"
                    >
                      {isExpanded ? (
                        <>
                          Thu gọn <ChevronUp size={12} />
                        </>
                      ) : (
                        <>
                          Xem tất cả {item.portal.checklist.length} hạng mục{' '}
                          <ChevronDown size={12} />
                        </>
                      )}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <p className="mt-5 text-center text-[11px] text-slate-400">
        Tổng {items.length} thương hiệu có cổng nhà cung cấp · Cập nhật lần cuối theo tháng hiện tại
      </p>
    </div>
  );
}
