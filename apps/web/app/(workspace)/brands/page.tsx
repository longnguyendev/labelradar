'use client';

import { FormEvent, useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowUpRight,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Filter,
  Plus,
  Search,
  ShieldCheck,
  Tags,
  X,
} from 'lucide-react';
import { api, cn, compactNumber, formatMonth, monthOptions } from '@/lib/api';
import {
  BRAND_STATUS_DOT,
  BRAND_STATUS_LABELS,
  BRAND_STATUS_STYLES,
  INDUSTRY_LABELS,
  PRIORITY_SHORT,
  PRIORITY_STYLES,
} from '@/lib/labels';
import { Brand, UserOption } from '@/lib/types';
import { useAuth } from '@/components/AuthProvider';
import { BrandCreateModal } from '@/components/BrandCreateModal';
import { BrandDrawer } from '@/components/BrandDrawer';
import { useToast } from '@/components/Toast';
import {
  Avatar,
  Badge,
  EmptyState,
  Loader,
  PageHeader,
} from '@/components/ui';

interface BrandListResponse {
  items: Brand[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

interface MetaResponse {
  months: { month: string; count: number }[];
  users: UserOption[];
  statuses: { status: string; count: number }[];
}

export default function BrandsPage() {
  const { isAdmin } = useAuth();
  const { push } = useToast();
  const [filters, setFilters] = useState({
    search: '',
    month: '',
    status: '',
    assignedTo: '',
    industry: '',
  });
  const [page, setPage] = useState(1);
  const [result, setResult] = useState<BrandListResponse | null>(null);
  const [meta, setMeta] = useState<MetaResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [createOpen, setCreateOpen] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [searchDraft, setSearchDraft] = useState('');

  useEffect(() => {
    api<MetaResponse>('/brands/meta')
      .then(setMeta)
      .catch(() => undefined);
    const params = new URLSearchParams(window.location.search);
    const search = params.get('search');
    const month = params.get('month');
    if (search || month) {
      setSearchDraft(search || '');
      setFilters((current) => ({
        ...current,
        search: search || current.search,
        month: month || current.month,
      }));
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      setFilters((current) =>
        current.search === searchDraft ? current : { ...current, search: searchDraft },
      );
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchDraft]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      params.set('page', String(page));
      params.set('limit', '12');
      if (filters.search) params.set('search', filters.search);
      if (filters.month) params.set('month', filters.month);
      if (filters.status) params.set('status', filters.status);
      if (filters.assignedTo) params.set('assignedTo', filters.assignedTo);
      if (filters.industry) params.set('industry', filters.industry);
      const data = await api<BrandListResponse>(`/brands?${params.toString()}`);
      setResult(data);
    } catch (error) {
      push({
        kind: 'error',
        title: 'Không tải được danh sách',
        message: (error as Error).message,
      });
    } finally {
      setLoading(false);
    }
  }, [filters, page, push]);

  useEffect(() => {
    void load();
  }, [load]);

  const updateStatus = async (brand: Brand, status: string) => {
    setUpdatingId(brand.id);
    try {
      await api(`/brands/${brand.id}`, { method: 'PATCH', json: { status } });
      setResult((current) =>
        current
          ? {
              ...current,
              items: current.items.map((item) =>
                item.id === brand.id ? { ...item, status: status as Brand['status'] } : item,
              ),
            }
          : current,
      );
      push({
        kind: 'success',
        title: `Đã chuyển "${brand.name}" sang ${BRAND_STATUS_LABELS[status]}`,
      });
    } catch (error) {
      push({ kind: 'error', title: 'Không thể cập nhật', message: (error as Error).message });
    } finally {
      setUpdatingId(null);
    }
  };

  const assign = async (brand: Brand, assignedToId: string) => {
    setUpdatingId(brand.id);
    try {
      await api(`/brands/${brand.id}/assign`, {
        method: 'PATCH',
        json: { assignedToId: assignedToId || null },
      });
      push({ kind: 'success', title: 'Đã cập nhật người phụ trách' });
      await load();
    } catch (error) {
      push({ kind: 'error', title: 'Không thể phân công', message: (error as Error).message });
    } finally {
      setUpdatingId(null);
    }
  };

  const totalBrands = useMemo(
    () => meta?.months.reduce((sum, item) => sum + item.count, 0) || 0,
    [meta],
  );
  const currentMonthCount =
    meta?.months.find((item) => item.month === monthOptions(1)[0].value)?.count || 0;
  const activeFilterCount = Object.values(filters).filter(Boolean).length;

  const clearFilters = () => {
    setSearchDraft('');
    setFilters({ search: '', month: '', status: '', assignedTo: '', industry: '' });
    setPage(1);
  };

  const openBrand = (brand: Brand) => {
    setSelectedId(brand.id);
    setDrawerOpen(true);
  };

  return (
    <div className="animate-enter">
      <PageHeader
        eyebrow="Master list"
        title="Thương hiệu"
        description="Ba tầng dữ liệu bắt đầu từ đây. Mỗi thương hiệu có một slug duy nhất và kỳ first_seen_month được bảo toàn qua mọi lần import."
        actions={
          <>
            <Link href="/import" className="btn-secondary">
              Import &amp; Diff
            </Link>
            <button type="button" className="btn-primary" onClick={() => setCreateOpen(true)}>
              <Plus size={16} />
              Thêm thương hiệu
            </button>
          </>
        }
      />

      <div className="mb-5 grid gap-3 sm:grid-cols-3">
        <div className="card flex items-center gap-3 p-4">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-lime-100 text-moss-800">
            <Tags size={17} />
          </span>
          <div>
            <p className="text-[11px] font-medium text-slate-400">Tổng thương hiệu theo dõi</p>
            <p className="mt-0.5 text-xl font-bold leading-none tabular-nums text-ink-900">
              {compactNumber(totalBrands)}
            </p>
          </div>
        </div>
        <div className="card flex items-center gap-3 p-4">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-50 text-sky-700">
            <Plus size={17} />
          </span>
          <div>
            <p className="text-[11px] font-medium text-slate-400">Mới trong kỳ hiện tại</p>
            <p className="mt-0.5 text-xl font-bold leading-none tabular-nums text-ink-900">
              {compactNumber(currentMonthCount)}
            </p>
          </div>
        </div>
        <div className="card flex items-center gap-3 p-4">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-50 text-violet-700">
            <ShieldCheck size={17} />
          </span>
          <div>
            <p className="text-[11px] font-medium text-slate-400">Đang hiển thị</p>
            <p className="mt-0.5 text-xl font-bold leading-none tabular-nums text-ink-900">
              {compactNumber(result?.total ?? 0)}
              {activeFilterCount > 0 && (
                <span className="ml-2 text-[10px] font-medium text-slate-400">
                  {activeFilterCount} bộ lọc
                </span>
              )}
            </p>
          </div>
        </div>
      </div>

      <div className="card mb-4 p-4">
        <div className="grid gap-3 lg:grid-cols-[1.5fr_1fr_1fr_1fr_1fr_auto]">
          <div className="relative">
            <Search
              size={15}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              value={searchDraft}
              onChange={(event) => setSearchDraft(event.target.value)}
              placeholder="Tìm thương hiệu, slug, phân khúc..."
              className="input !py-2.5 !pl-9"
              aria-label="Tìm kiếm thương hiệu"
            />
          </div>
          <select
            className="input !py-2.5"
            value={filters.month}
            onChange={(event) => {
              setFilters({ ...filters, month: event.target.value });
              setPage(1);
            }}
            aria-label="Lọc theo tháng"
          >
            <option value="">Mọi kỳ</option>
            {(meta?.months || []).map((item) => (
              <option key={item.month} value={item.month}>
                {formatMonth(item.month)} ({item.count})
              </option>
            ))}
          </select>
          <select
            className="input !py-2.5"
            value={filters.status}
            onChange={(event) => {
              setFilters({ ...filters, status: event.target.value });
              setPage(1);
            }}
            aria-label="Lọc theo trạng thái"
          >
            <option value="">Mọi trạng thái</option>
            {Object.entries(BRAND_STATUS_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
          <select
            className="input !py-2.5"
            value={filters.industry}
            onChange={(event) => {
              setFilters({ ...filters, industry: event.target.value });
              setPage(1);
            }}
            aria-label="Lọc theo ngành"
          >
            <option value="">Mọi ngành</option>
            {Object.entries(INDUSTRY_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
          <select
            className="input !py-2.5"
            value={filters.assignedTo}
            onChange={(event) => {
              setFilters({ ...filters, assignedTo: event.target.value });
              setPage(1);
            }}
            aria-label="Lọc theo người phụ trách"
          >
            <option value="">Mọi phụ trách</option>
            {(meta?.users || []).map((item) => (
              <option key={item.id} value={item.id}>
                {item.fullName}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={clearFilters}
            disabled={activeFilterCount === 0}
            className="btn-secondary !px-3"
            aria-label="Xóa bộ lọc"
            title="Xóa bộ lọc"
          >
            <X size={16} />
          </button>
        </div>
      </div>

      <div className="card overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4 sm:px-6">
          <div className="flex items-center gap-2">
            <Filter size={14} className="text-slate-400" />
            <h2 className="text-[13px] font-bold text-ink-900">Danh sách làm việc</h2>
            {result && (
              <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-500">
                {result.total}
              </span>
            )}
          </div>
          <p className="hidden text-[11px] text-slate-400 md:block">
            Nhấn vào một dòng để xem hồ sơ, map nhà máy và ghi log
          </p>
        </div>

        {loading && !result ? (
          <Loader />
        ) : !result || result.items.length === 0 ? (
          <EmptyState
            icon={<Tags size={21} />}
            title="Không tìm thấy thương hiệu phù hợp"
            description="Thử xóa bộ lọc hoặc thêm thương hiệu mới vào pipeline."
            action={
              <button
                type="button"
                className="btn-primary"
                onClick={() => setCreateOpen(true)}
              >
                <Plus size={15} /> Thêm thương hiệu
              </button>
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1050px] text-left">
              <thead className="table-head">
                <tr>
                  <th>Thương hiệu</th>
                  <th>Ngành</th>
                  <th>Kỳ đầu tiên</th>
                  <th>Mạng lưới</th>
                  <th>Ưu tiên</th>
                  <th>Trạng thái</th>
                  <th>Phụ trách</th>
                  <th aria-label="Chi tiết" />
                </tr>
              </thead>
              <tbody>
                {result.items.map((brand) => (
                  <tr
                    key={brand.id}
                    className="table-row cursor-pointer"
                    onClick={() => openBrand(brand)}
                  >
                    <td>
                      <div className="flex items-center gap-3">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-ink-900 text-[11px] font-bold text-lime-300">
                          {brand.name.slice(0, 2).toUpperCase()}
                        </span>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <p className="truncate text-[13px] font-semibold text-ink-900">
                              {brand.name}
                            </p>
                            {brand.priorityApproved && (
                              <ShieldCheck size={12} className="shrink-0 text-moss-600" />
                            )}
                          </div>
                          <p className="truncate text-[10.5px] text-slate-400">
                            {brand.segment || 'Chưa phân khúc'}
                            {brand.country ? ` · ${brand.country}` : ''}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td>
                      <span className="text-[12px] text-slate-600">
                        {INDUSTRY_LABELS[brand.industry]}
                      </span>
                    </td>
                    <td>
                      <span className="whitespace-nowrap text-[12px] tabular-nums text-slate-600">
                        {formatMonth(brand.firstSeenMonth)}
                      </span>
                    </td>
                    <td>
                      <div className="flex items-center gap-2 text-[11.5px]">
                        <span
                          className={cn(
                            'inline-flex items-center gap-1 rounded-md px-2 py-0.5',
                            (brand._count?.factories || 0) > 0
                              ? 'bg-sky-50 text-sky-700'
                              : 'bg-slate-50 text-slate-400',
                          )}
                        >
                          <span className="font-semibold tabular-nums">
                            {brand._count?.factories || 0}
                          </span>{' '}
                          nhà máy
                        </span>
                        <span className="inline-flex items-center gap-1 rounded-md bg-violet-50 px-2 py-0.5 text-violet-700">
                          <span className="font-semibold tabular-nums">
                            {brand._count?.contacts || 0}
                          </span>{' '}
                          đầu mối
                        </span>
                      </div>
                    </td>
                    <td>
                      <Badge className={PRIORITY_STYLES[brand.priorityTrack]}>
                        {PRIORITY_SHORT[brand.priorityTrack]}
                      </Badge>
                    </td>
                    <td onClick={(event) => event.stopPropagation()}>
                      <select
                        value={brand.status}
                        disabled={updatingId === brand.id}
                        onChange={(event) => updateStatus(brand, event.target.value)}
                        aria-label={`Trạng thái ${brand.name}`}
                        className={cn(
                          'cursor-pointer appearance-none rounded-lg border-0 py-1.5 pl-2.5 pr-6 text-[11px] font-semibold focus:outline-none focus:ring-2 focus:ring-moss-500/30',
                          BRAND_STATUS_STYLES[brand.status],
                        )}
                        style={{
                          backgroundImage:
                            "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='2'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E\")",
                          backgroundRepeat: 'no-repeat',
                          backgroundPosition: 'right 6px center',
                        }}
                      >
                        {Object.entries(BRAND_STATUS_LABELS).map(([value, label]) => (
                          <option key={value} value={value}>
                            {label}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td onClick={(event) => event.stopPropagation()}>
                      {isAdmin ? (
                        <select
                          value={brand.assignedToId || ''}
                          disabled={updatingId === brand.id}
                          onChange={(event) => assign(brand, event.target.value)}
                          aria-label={`Phụ trách ${brand.name}`}
                          className="max-w-[150px] cursor-pointer rounded-lg border-0 bg-transparent py-1.5 text-[11.5px] font-medium text-slate-600 focus:outline-none focus:ring-2 focus:ring-moss-500/30"
                        >
                          <option value="">Chưa giao</option>
                          {(meta?.users || []).map((item) => (
                            <option key={item.id} value={item.id}>
                              {item.fullName}
                            </option>
                          ))}
                        </select>
                      ) : brand.assignedTo ? (
                        <div className="flex items-center gap-2">
                          <Avatar name={brand.assignedTo.fullName} size="sm" />
                          <span className="text-[11.5px] font-medium text-slate-600">
                            {brand.assignedTo.fullName.split(' ').slice(-1)[0]}
                          </span>
                        </div>
                      ) : (
                        <span className="text-[11.5px] text-slate-400">Chưa giao</span>
                      )}
                    </td>
                    <td>
                      <ChevronRight size={16} className="text-slate-300" />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {result && result.totalPages > 1 && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-5 py-4 sm:px-6">
            <p className="text-[11.5px] text-slate-400">
              Trang {result.page} / {result.totalPages} · hiển thị {result.items.length} trong{' '}
              {result.total}
            </p>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((value) => Math.max(1, value - 1))}
                className="btn-secondary !px-2.5 !py-2"
                aria-label="Trang trước"
              >
                <ChevronLeft size={15} />
              </button>
              {Array.from({ length: result.totalPages }, (_, index) => index + 1)
                .filter(
                  (item) =>
                    item === 1 ||
                    item === result.totalPages ||
                    Math.abs(item - page) <= 1,
                )
                .map((item, index, array) => (
                  <span key={item} className="flex items-center gap-1.5">
                    {index > 0 && array[index - 1] !== item - 1 && (
                      <span className="px-1 text-slate-300">…</span>
                    )}
                    <button
                      type="button"
                      onClick={() => setPage(item)}
                      className={cn(
                        'h-8 w-8 rounded-lg text-[12px] font-semibold transition',
                        item === page
                          ? 'bg-ink-900 text-white'
                          : 'text-slate-500 hover:bg-slate-100',
                      )}
                    >
                      {item}
                    </button>
                  </span>
                ))}
              <button
                type="button"
                disabled={page >= result.totalPages}
                onClick={() => setPage((value) => value + 1)}
                className="btn-secondary !px-2.5 !py-2"
                aria-label="Trang sau"
              >
                <ChevronRight size={15} />
              </button>
            </div>
          </div>
        )}
      </div>

      <div className="mt-5 flex items-center justify-between rounded-2xl border border-slate-200/70 bg-white/60 px-4 py-3 text-[11px] text-slate-400">
        <span>
          <CheckCircle2 size={12} className="mr-1 inline text-moss-600" />
          Slug là duy nhất. first_seen_month không bao giờ bị ghi đè khi tái import.
        </span>
        <Link href="/factories" className="hidden items-center gap-1 font-semibold text-moss-700 hover:underline sm:inline-flex">
          Quản lý nhà máy <ArrowUpRight size={12} />
        </Link>
      </div>

      <BrandCreateModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        users={meta?.users || []}
        defaultMonth={filters.month || undefined}
        onCreated={() => {
          void load();
          api<MetaResponse>('/brands/meta').then(setMeta).catch(() => undefined);
        }}
      />
      <BrandDrawer
        open={drawerOpen}
        brandId={selectedId}
        onClose={() => setDrawerOpen(false)}
        users={meta?.users || []}
        isAdmin={isAdmin}
        onChanged={() => {
          void load();
          api<MetaResponse>('/brands/meta').then(setMeta).catch(() => undefined);
        }}
      />
    </div>
  );
}
