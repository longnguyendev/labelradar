'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  BadgeCheck,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Linkedin,
  Mail,
  Pencil,
  Phone,
  Plus,
  Search,
  Trash2,
  UserRound,
  Users,
  X,
} from 'lucide-react';
import { api, cn, compactNumber } from '@/lib/api';
import {
  CONFIDENCE_LABELS,
  CONFIDENCE_STYLES,
  PRIORITY_LABELS,
  PRIORITY_SHORT,
  PRIORITY_STYLES,
} from '@/lib/labels';
import { Brand, Contact, Factory, UserOption } from '@/lib/types';
import { useAuth } from '@/components/AuthProvider';
import { ContactFormModal } from '@/components/ContactFormModal';
import { useToast } from '@/components/Toast';
import {
  Avatar,
  Badge,
  EmptyState,
  Loader,
  PageHeader,
} from '@/components/ui';

interface ContactListResponse {
  items: Contact[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  stats: { confidence: string; count: number }[];
  verifiedCount: number;
  totalAll: number;
}

export default function ContactsPage() {
  const { isAdmin } = useAuth();
  const { push } = useToast();
  const [filters, setFilters] = useState({
    search: '',
    entity: '',
    confidence: '',
    verified: '',
  });
  const [searchDraft, setSearchDraft] = useState('');
  const [page, setPage] = useState(1);
  const [result, setResult] = useState<ContactListResponse | null>(null);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [factories, setFactories] = useState<Factory[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Contact | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    api<{ items: Brand[] }>('/brands?limit=100')
      .then((data) => setBrands(data.items))
      .catch(() => undefined);
    api<{ items: Factory[] }>('/factories?limit=100')
      .then((data) => setFactories(data.items))
      .catch(() => undefined);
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
      const params = new URLSearchParams({ page: String(page), limit: '15' });
      if (filters.search) params.set('search', filters.search);
      if (filters.entity) params.set('entity', filters.entity);
      if (filters.confidence) params.set('confidence', filters.confidence);
      if (filters.verified) params.set('verified', filters.verified);
      setResult(await api<ContactListResponse>(`/contacts?${params.toString()}`));
    } catch (error) {
      push({
        kind: 'error',
        title: 'Không tải được danh sách đầu mối',
        message: (error as Error).message,
      });
    } finally {
      setLoading(false);
    }
  }, [filters, page, push]);

  useEffect(() => {
    void load();
  }, [load]);

  const toggleVerified = async (contact: Contact) => {
    setBusyId(contact.id);
    try {
      await api(`/contacts/${contact.id}`, {
        method: 'PATCH',
        json: { isVerified: !contact.isVerified },
      });
      push({
        kind: 'success',
        title: contact.isVerified ? 'Đã bỏ đánh dấu xác minh' : 'Đã xác minh đầu mối',
      });
      await load();
    } catch (error) {
      push({ kind: 'error', title: 'Không thể cập nhật', message: (error as Error).message });
    } finally {
      setBusyId(null);
    }
  };

  const remove = async (contact: Contact) => {
    if (!window.confirm(`Xóa đầu mối "${contact.fullName}"?`)) return;
    setBusyId(contact.id);
    try {
      await api(`/contacts/${contact.id}`, { method: 'DELETE' });
      push({ kind: 'success', title: 'Đã xóa đầu mối' });
      await load();
    } catch (error) {
      push({ kind: 'error', title: 'Không thể xóa', message: (error as Error).message });
    } finally {
      setBusyId(null);
    }
  };

  const highCount =
    result?.stats.find((item) => item.confidence === 'HIGH')?.count || 0;
  const lowCount = result?.stats.find((item) => item.confidence === 'LOW')?.count || 0;
  const allCount = useMemo(
    () => result?.stats.reduce((sum, item) => sum + item.count, 0) || 0,
    [result],
  );

  return (
    <div className="animate-enter">
      <PageHeader
        eyebrow="Tầng 3 · Kênh hợp tác"
        title="Đầu mối & nhà cung cấp"
        description="Người phụ trách mua hàng, sourcing, trim & packaging hoặc đại diện nhà máy — mỗi đầu mối gắn bằng chứng nguồn và mức độ tin cậy."
        actions={
          <>
            <Link href="/import" className="btn-secondary">
              Import đầu mối
            </Link>
            <button
              type="button"
              className="btn-primary"
              onClick={() => {
                setEditing(null);
                setModalOpen(true);
              }}
            >
              <Plus size={16} />
              Thêm đầu mối
            </button>
          </>
        }
      />

      <div className="mb-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: 'Tổng đầu mối', value: result?.totalAll ?? allCount, icon: Users, cls: 'bg-ink-900 text-lime-300' },
          { label: 'Đã xác minh', value: result?.verifiedCount || 0, icon: BadgeCheck, cls: 'bg-moss-100 text-moss-800' },
          { label: 'Độ tin cậy cao', value: highCount, icon: UserRound, cls: 'bg-violet-50 text-violet-700' },
          { label: 'Cần xác minh / độ tin cậy thấp', value: lowCount, icon: Search, cls: 'bg-amber-50 text-amber-700' },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <div key={item.label} className="card flex items-center gap-3 p-4">
              <span className={cn('flex h-10 w-10 items-center justify-center rounded-xl', item.cls)}>
                <Icon size={17} />
              </span>
              <div className="min-w-0">
                <p className="truncate text-[11px] font-medium text-slate-400">{item.label}</p>
                <p className="mt-0.5 text-xl font-bold leading-none tabular-nums text-ink-900">
                  {compactNumber(item.value)}
                </p>
              </div>
            </div>
          );
        })}
      </div>

      <div className="card mb-4 p-4">
        <div className="grid gap-3 md:grid-cols-[1.5fr_1fr_1fr_1fr_auto]">
          <div className="relative">
            <Search size={15} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              value={searchDraft}
              onChange={(event) => setSearchDraft(event.target.value)}
              className="input !py-2.5 !pl-9"
              placeholder="Tìm tên, chức vụ, email, thương hiệu, nhà máy..."
            />
          </div>
          <select
            className="input !py-2.5"
            value={filters.entity}
            onChange={(event) => {
              setFilters({ ...filters, entity: event.target.value });
              setPage(1);
            }}
          >
            <option value="">Mọi đối tượng</option>
            <option value="brand">Gắn thương hiệu</option>
            <option value="factory">Gắn nhà máy</option>
          </select>
          <select
            className="input !py-2.5"
            value={filters.confidence}
            onChange={(event) => {
              setFilters({ ...filters, confidence: event.target.value });
              setPage(1);
            }}
          >
            <option value="">Mọi độ tin cậy</option>
            {Object.entries(CONFIDENCE_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
          <select
            className="input !py-2.5"
            value={filters.verified}
            onChange={(event) => {
              setFilters({ ...filters, verified: event.target.value });
              setPage(1);
            }}
          >
            <option value="">Xác minh: tất cả</option>
            <option value="true">Đã xác minh</option>
            <option value="false">Chưa xác minh</option>
          </select>
          <button
            type="button"
            onClick={() => {
              setSearchDraft('');
              setFilters({ search: '', entity: '', confidence: '', verified: '' });
              setPage(1);
            }}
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
            <h2 className="text-[13px] font-bold text-ink-900">Danh bạ đầu mối</h2>
            {result && (
              <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-500">
                {result.total}
              </span>
            )}
          </div>
          <p className="hidden text-[11px] text-slate-400 md:block">
            Chỉ quản lý được đánh dấu xác minh và xóa
          </p>
        </div>
        {loading && !result ? (
          <Loader />
        ) : !result || result.items.length === 0 ? (
          <EmptyState
            icon={<Users size={21} />}
            title="Chưa có đầu mối phù hợp"
            description="Thêm đầu mối mới hoặc import danh sách đầu mối từ agent/CSV."
            action={
              <button
                type="button"
                className="btn-primary"
                onClick={() => {
                  setEditing(null);
                  setModalOpen(true);
                }}
              >
                <Plus size={15} /> Thêm đầu mối
              </button>
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1080px] text-left">
              <thead className="table-head">
                <tr>
                  <th>Đầu mối</th>
                  <th>Thuộc về</th>
                  <th>Kênh liên hệ</th>
                  <th>Độ tin cậy</th>
                  <th>Nhóm tiếp cận</th>
                  <th>Xác minh</th>
                  <th aria-label="Thao tác" />
                </tr>
              </thead>
              <tbody>
                {result.items.map((contact) => (
                  <tr key={contact.id} className="table-row">
                    <td>
                      <div className="flex items-center gap-3">
                        <Avatar name={contact.fullName} size="md" />
                        <div className="min-w-0">
                          <p className="max-w-[210px] truncate text-[12.5px] font-semibold text-ink-900">
                            {contact.fullName}
                          </p>
                          <p className="max-w-[210px] truncate text-[10.5px] text-slate-400">
                            {contact.role || 'Chưa rõ chức vụ'}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td>
                      <div className="flex items-center gap-1.5">
                        <span
                          className={cn(
                            'rounded-md px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider',
                            contact.brand ? 'bg-ink-900 text-lime-300' : 'bg-sky-100 text-sky-700',
                          )}
                        >
                          {contact.brand ? 'Brand' : 'Factory'}
                        </span>
                        <span className="max-w-[160px] truncate text-[12px] font-medium text-slate-600">
                          {contact.brand?.name || contact.factory?.name || '—'}
                        </span>
                      </div>
                      {contact.sourceUrl && (
                        <a
                          href={contact.sourceUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="mt-1 inline-flex items-center gap-1 text-[10px] font-medium text-moss-700 hover:underline"
                        >
                          Bằng chứng <ExternalLink size={9} />
                        </a>
                      )}
                    </td>
                    <td>
                      <div className="flex flex-col gap-1.5">
                        <div className="flex items-center gap-1.5">
                          {contact.email && (
                            <a
                              href={`mailto:${contact.email}`}
                              className="flex h-7 w-7 items-center justify-center rounded-lg bg-sky-50 text-sky-700 transition hover:bg-sky-100"
                              title={contact.email}
                            >
                              <Mail size={12} />
                            </a>
                          )}
                          {contact.phone && (
                            <a
                              href={`tel:${contact.phone}`}
                              className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700 transition hover:bg-emerald-100"
                              title={contact.phone}
                            >
                              <Phone size={12} />
                            </a>
                          )}
                          {contact.linkedinUrl && (
                            <a
                              href={contact.linkedinUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="flex h-7 w-7 items-center justify-center rounded-lg bg-blue-50 text-blue-700 transition hover:bg-blue-100"
                              title="LinkedIn"
                            >
                              <Linkedin size={12} />
                            </a>
                          )}
                          {!contact.email && !contact.phone && !contact.linkedinUrl && (
                            <span className="whitespace-nowrap text-[10.5px] italic text-slate-400">
                              Chưa có kênh trực tiếp
                            </span>
                          )}
                        </div>
                        {contact.email && (
                          <span className="max-w-[170px] truncate text-[10px] text-slate-400">
                            {contact.email}
                          </span>
                        )}
                      </div>
                    </td>
                    <td>
                      <Badge className={CONFIDENCE_STYLES[contact.confidence]}>
                        {CONFIDENCE_LABELS[contact.confidence]}
                      </Badge>
                    </td>
                    <td>
                      <Badge className={PRIORITY_STYLES[contact.track]}>
                        {PRIORITY_SHORT[contact.track] || contact.track}
                      </Badge>
                    </td>
                    <td>
                      {contact.isVerified ? (
                        <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-moss-700">
                          <BadgeCheck size={15} /> Đã xác minh
                        </span>
                      ) : (
                        <span className="text-[11px] font-medium text-slate-400">Chưa xác minh</span>
                      )}
                    </td>
                    <td>
                      <div className="flex items-center justify-end gap-1">
                        {isAdmin && (
                          <button
                            type="button"
                            disabled={busyId === contact.id}
                            onClick={() => toggleVerified(contact)}
                            className={cn(
                              'rounded-lg px-2 py-1.5 text-[10px] font-semibold transition',
                              contact.isVerified
                                ? 'text-slate-400 hover:bg-slate-100'
                                : 'bg-moss-50 text-moss-700 hover:bg-moss-100',
                            )}
                          >
                            {contact.isVerified ? 'Bỏ xác minh' : 'Xác minh'}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            setEditing(contact);
                            setModalOpen(true);
                          }}
                          className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-ink-900"
                          aria-label="Sửa đầu mối"
                          title="Sửa đầu mối"
                        >
                          <Pencil size={14} />
                        </button>
                        {isAdmin && (
                          <button
                            type="button"
                            disabled={busyId === contact.id}
                            onClick={() => remove(contact)}
                            className="rounded-lg p-1.5 text-slate-300 transition hover:bg-red-50 hover:text-red-500"
                            aria-label="Xóa đầu mối"
                            title="Xóa đầu mối"
                          >
                            <Trash2 size={14} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {result && result.totalPages > 1 && (
          <div className="flex items-center justify-between border-t border-slate-100 px-5 py-4 sm:px-6">
            <p className="text-[11.5px] text-slate-400">
              Trang {result.page} / {result.totalPages}
            </p>
            <div className="flex gap-1.5">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((value) => Math.max(1, value - 1))}
                className="btn-secondary !px-2.5 !py-2"
              >
                <ChevronLeft size={15} />
              </button>
              <button
                type="button"
                disabled={page >= result.totalPages}
                onClick={() => setPage((value) => value + 1)}
                className="btn-secondary !px-2.5 !py-2"
              >
                <ChevronRight size={15} />
              </button>
            </div>
          </div>
        )}
      </div>

      <ContactFormModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        contact={editing}
        brands={brands}
        factories={factories}
        isAdmin={isAdmin}
        onSaved={() => void load()}
      />
    </div>
  );
}
