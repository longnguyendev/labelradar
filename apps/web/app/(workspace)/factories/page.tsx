'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ChevronRight,
  Factory,
  MapPin,
  Plus,
  Search,
  ShieldCheck,
  X,
} from 'lucide-react';
import { api, cn, compactNumber } from '@/lib/api';
import { FACTORY_STATUS_LABELS } from '@/lib/labels';
import { Brand, Factory as FactoryType } from '@/lib/types';
import { useAuth } from '@/components/AuthProvider';
import { FactoryCreateModal } from '@/components/FactoryCreateModal';
import { FactoryDrawer } from '@/components/FactoryDrawer';
import { useToast } from '@/components/Toast';
import {
  Badge,
  EmptyState,
  Loader,
  PageHeader,
} from '@/components/ui';

interface FactoryListResponse {
  items: FactoryType[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  provinces: string[];
}

export default function FactoriesPage() {
  const { isAdmin } = useAuth();
  const { push } = useToast();
  const [filters, setFilters] = useState({ search: '', province: '', status: '' });
  const [searchDraft, setSearchDraft] = useState('');
  const [result, setResult] = useState<FactoryListResponse | null>(null);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [loading, setLoading] = useState(true);
  const [createOpen, setCreateOpen] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    api<{ items: Brand[] }>('/brands?limit=100')
      .then((data) => setBrands(data.items))
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      setFilters((current) =>
        current.search === searchDraft ? current : { ...current, search: searchDraft },
      );
    }, 300);
    return () => clearTimeout(timer);
  }, [searchDraft]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ limit: '50' });
      if (filters.search) params.set('search', filters.search);
      if (filters.province) params.set('province', filters.province);
      if (filters.status) params.set('status', filters.status);
      setResult(await api<FactoryListResponse>(`/factories?${params.toString()}`));
    } catch (error) {
      push({
        kind: 'error',
        title: 'Không tải được danh sách nhà máy',
        message: (error as Error).message,
      });
    } finally {
      setLoading(false);
    }
  }, [filters, push]);

  useEffect(() => {
    void load();
  }, [load]);

  const mappedBrands = useMemo(
    () => brands.filter((brand) => (brand._count?.factories || 0) > 0).length,
    [brands],
  );
  const activeFilterCount = Object.values(filters).filter(Boolean).length;

  return (
    <div className="animate-enter">
      <PageHeader
        eyebrow="Tầng 2 · Năng lực sản xuất"
        title="Nhà máy gia công"
        description="Danh bạ pháp nhân OEM/ODM tại Việt Nam. Một nhà máy phục vụ nhiều thương hiệu — không tạo bản ghi trùng khi cùng mã số thuế hoặc tên pháp nhân."
        actions={
          <>
            <Link href="/import" className="btn-secondary">
              Import nhà máy
            </Link>
            <button type="button" className="btn-primary" onClick={() => setCreateOpen(true)}>
              <Plus size={16} />
              Thêm nhà máy
            </button>
          </>
        }
      />

      <div className="mb-5 grid gap-3 sm:grid-cols-3">
        <div className="card flex items-center gap-3 p-4">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-50 text-sky-700">
            <Factory size={17} />
          </span>
          <div>
            <p className="text-[11px] font-medium text-slate-400">Nhà máy đang theo dõi</p>
            <p className="mt-0.5 text-xl font-bold leading-none tabular-nums text-ink-900">
              {compactNumber(result?.total ?? 0)}
            </p>
          </div>
        </div>
        <div className="card flex items-center gap-3 p-4">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-50 text-orange-700">
            <MapPin size={17} />
          </span>
          <div>
            <p className="text-[11px] font-medium text-slate-400">Tỉnh / thành phố</p>
            <p className="mt-0.5 text-xl font-bold leading-none tabular-nums text-ink-900">
              {compactNumber(result?.provinces.length ?? 0)}
            </p>
          </div>
        </div>
        <div className="card flex items-center gap-3 p-4">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-lime-100 text-moss-800">
            <ShieldCheck size={17} />
          </span>
          <div>
            <p className="text-[11px] font-medium text-slate-400">Thương hiệu đã có nhà máy</p>
            <p className="mt-0.5 text-xl font-bold leading-none tabular-nums text-ink-900">
              {compactNumber(mappedBrands)}
            </p>
          </div>
        </div>
      </div>

      <div className="card mb-4 p-4">
        <div className="grid gap-3 md:grid-cols-[1.6fr_1fr_1fr_auto]">
          <div className="relative">
            <Search
              size={15}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              value={searchDraft}
              onChange={(event) => setSearchDraft(event.target.value)}
              className="input !py-2.5 !pl-9"
              placeholder="Tìm tên nhà máy, tỉnh, KCN, mã số thuế..."
              aria-label="Tìm kiếm nhà máy"
            />
          </div>
          <select
            className="input !py-2.5"
            value={filters.province}
            onChange={(event) => setFilters({ ...filters, province: event.target.value })}
            aria-label="Lọc theo tỉnh thành"
          >
            <option value="">Mọi địa bàn</option>
            {(result?.provinces || []).map((province) => (
              <option key={province} value={province}>
                {province}
              </option>
            ))}
          </select>
          <select
            className="input !py-2.5"
            value={filters.status}
            onChange={(event) => setFilters({ ...filters, status: event.target.value })}
            aria-label="Lọc theo trạng thái"
          >
            <option value="">Mọi trạng thái</option>
            {Object.entries(FACTORY_STATUS_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => {
              setSearchDraft('');
              setFilters({ search: '', province: '', status: '' });
            }}
            disabled={activeFilterCount === 0}
            className="btn-secondary !px-3"
            aria-label="Xóa bộ lọc"
          >
            <X size={16} />
          </button>
        </div>
      </div>

      <div className="card overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4 sm:px-6">
          <div className="flex items-center gap-2">
            <h2 className="text-[13px] font-bold text-ink-900">Danh sách nhà máy</h2>
            {result && (
              <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-500">
                {result.total}
              </span>
            )}
          </div>
          <p className="hidden text-[11px] text-slate-400 md:block">
            Nhấn vào nhà máy để xem chứng chỉ, thương hiệu đang gia công và map thêm
          </p>
        </div>
        {loading && !result ? (
          <Loader />
        ) : !result || result.items.length === 0 ? (
          <EmptyState
            icon={<Factory size={21} />}
            title="Chưa có nhà máy phù hợp"
            description="Thêm nhà máy thủ công hoặc import danh sách từ file CSV/Excel."
            action={
              <button type="button" className="btn-primary" onClick={() => setCreateOpen(true)}>
                <Plus size={15} /> Thêm nhà máy
              </button>
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1050px] text-left">
              <thead className="table-head">
                <tr>
                  <th>Nhà máy</th>
                  <th>Địa bàn</th>
                  <th>Chứng chỉ</th>
                  <th>Loại tem phù hợp</th>
                  <th>Thương hiệu</th>
                  <th>Đầu mối</th>
                  <th>Trạng thái</th>
                  <th aria-label="Chi tiết" />
                </tr>
              </thead>
              <tbody>
                {result.items.map((factory) => (
                  <tr
                    key={factory.id}
                    className="table-row cursor-pointer"
                    onClick={() => {
                      setSelectedId(factory.id);
                      setDrawerOpen(true);
                    }}
                  >
                    <td>
                      <div className="flex items-center gap-3">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-700">
                          <Factory size={16} />
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-[13px] font-semibold text-ink-900">
                            {factory.name}
                          </p>
                          <p className="truncate font-mono text-[10px] text-slate-400">
                            {factory.taxCode ? `MST ${factory.taxCode}` : 'Chưa có MST'}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td>
                      <p className="text-[12px] font-medium text-slate-600">{factory.province}</p>
                      <p className="mt-0.5 max-w-[180px] truncate text-[10.5px] text-slate-400">
                        {factory.industrialPark || '—'}
                      </p>
                    </td>
                    <td>
                      <div className="flex max-w-[180px] flex-wrap gap-1">
                        {factory.certifications.slice(0, 3).map((cert) => (
                          <span
                            key={cert}
                            className="rounded-md bg-moss-50 px-1.5 py-0.5 text-[9.5px] font-semibold text-moss-800"
                          >
                            {cert}
                          </span>
                        ))}
                        {factory.certifications.length > 3 && (
                          <span className="text-[10px] text-slate-400">
                            +{factory.certifications.length - 3}
                          </span>
                        )}
                        {factory.certifications.length === 0 && (
                          <span className="text-[11px] text-slate-400">—</span>
                        )}
                      </div>
                    </td>
                    <td>
                      <div className="flex max-w-[190px] flex-wrap gap-1">
                        {factory.labelTypesFit.slice(0, 2).map((label) => (
                          <span
                            key={label}
                            className="rounded-md bg-sky-50 px-1.5 py-0.5 text-[9.5px] font-semibold text-sky-700"
                          >
                            {label}
                          </span>
                        ))}
                        {factory.labelTypesFit.length > 2 && (
                          <span className="text-[10px] text-slate-400">
                            +{factory.labelTypesFit.length - 2}
                          </span>
                        )}
                        {factory.labelTypesFit.length === 0 && (
                          <span className="text-[11px] text-slate-400">—</span>
                        )}
                      </div>
                    </td>
                    <td>
                      <div className="flex items-center gap-1">
                        {(factory.brands || []).slice(0, 5).map((link) => (
                          <span
                            key={link.id}
                            title={link.brand.name}
                            className="flex h-7 w-7 items-center justify-center rounded-full bg-ink-900 text-[9px] font-bold text-lime-300 ring-2 ring-white"
                          >
                            {link.brand.name.slice(0, 2).toUpperCase()}
                          </span>
                        ))}
                        {(factory.brands?.length || 0) > 5 && (
                          <span className="ml-1 text-[10.5px] font-semibold text-slate-400">
                            +{(factory.brands?.length || 0) - 5}
                          </span>
                        )}
                        {(factory.brands?.length || 0) === 0 && (
                          <span className="text-[11px] text-slate-400">Chưa map</span>
                        )}
                      </div>
                    </td>
                    <td>
                      <span
                        className={cn(
                          'inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-2 py-1 text-[11px] font-semibold',
                          (factory._count?.contacts || 0) > 0
                            ? 'bg-violet-50 text-violet-700'
                            : 'bg-slate-50 text-slate-400',
                        )}
                      >
                        {factory._count?.contacts || 0} đầu mối
                      </span>
                    </td>
                    <td>
                      <Badge
                        className={
                          factory.status === 'ACTIVE'
                            ? 'bg-moss-100 text-moss-800'
                            : factory.status === 'VERIFYING'
                              ? 'bg-amber-50 text-amber-700'
                              : 'bg-slate-100 text-slate-600'
                        }
                        dot={
                          factory.status === 'ACTIVE'
                            ? 'bg-moss-500'
                            : factory.status === 'VERIFYING'
                              ? 'bg-amber-500'
                              : 'bg-slate-400'
                        }
                      >
                        {FACTORY_STATUS_LABELS[factory.status]}
                      </Badge>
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
      </div>

      <FactoryCreateModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        brands={brands}
        onCreated={() => {
          void load();
          api<{ items: Brand[] }>('/brands?limit=100')
            .then((data) => setBrands(data.items))
            .catch(() => undefined);
        }}
      />
      <FactoryDrawer
        open={drawerOpen}
        factoryId={selectedId}
        onClose={() => setDrawerOpen(false)}
        brands={brands}
        isAdmin={isAdmin}
        onChanged={() => void load()}
      />
    </div>
  );
}
