'use client';

import { FormEvent, useCallback, useEffect, useState } from 'react';
import {
  ArrowUpRight,
  Building2,
  CheckCircle2,
  Circle,
  Clock3,
  ExternalLink,
  Factory,
  Mail,
  MessageSquareText,
  Pencil,
  Phone,
  Plus,
  RefreshCw,
  ShieldCheck,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { api, cn, formatDate, formatMonth } from '@/lib/api';
import {
  ACTIVITY_STAGES,
  BRAND_STATUS_DOT,
  BRAND_STATUS_LABELS,
  BRAND_STATUS_STYLES,
  CHANNEL_LABELS,
  CHANNEL_STYLES,
  CONFIDENCE_LABELS,
  CONFIDENCE_STYLES,
  INDUSTRY_LABELS,
  PRESENCE_LABELS,
  PRIORITY_LABELS,
  PRIORITY_SHORT,
  PRIORITY_STYLES,
  STAGE_LABELS,
} from '@/lib/labels';
import { Brand, UserOption } from '@/lib/types';
import { useToast } from './Toast';
import { Avatar, Badge, Drawer, Loader } from './ui';

interface BrandDetail extends Brand {
  activities: NonNullable<Brand['activities']>;
}

interface EditForm {
  name: string;
  slug: string;
  industry: string;
  segment: string;
  country: string;
  vnPresenceType: string;
  supplierPortalUrl: string;
  sourceUrl: string;
  priorityTrack: string;
  notes: string;
}

export function BrandDrawer({
  brandId,
  open,
  onClose,
  users,
  isAdmin,
  onChanged,
}: {
  brandId: string | null;
  open: boolean;
  onClose: () => void;
  users: UserOption[];
  isAdmin: boolean;
  onChanged: () => void;
}) {
  const { push } = useToast();
  const [brand, setBrand] = useState<BrandDetail | null>(null);
  const [loading, setLoading] = useState(false);
  const [tab, setTab] = useState<'overview' | 'network' | 'activity'>('overview');
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState<EditForm | null>(null);
  const [busy, setBusy] = useState(false);
  const [activityForm, setActivityForm] = useState({
    channel: 'EMAIL',
    stage: 'FOLLOW_UP',
    note: '',
    nextFollowUpDate: '',
  });
  const [logging, setLogging] = useState(false);

  const load = useCallback(async () => {
    if (!brandId) return;
    setLoading(true);
    try {
      const detail = await api<BrandDetail>(`/brands/${brandId}`);
      setBrand(detail);
      setForm({
        name: detail.name,
        slug: detail.slug,
        industry: detail.industry,
        segment: detail.segment || '',
        country: detail.country || '',
        vnPresenceType: detail.vnPresenceType,
        supplierPortalUrl: detail.supplierPortalUrl || '',
        sourceUrl: detail.sourceUrl || '',
        priorityTrack: detail.priorityTrack,
        notes: detail.notes || '',
      });
    } catch (error) {
      push({
        kind: 'error',
        title: 'Không tải được thương hiệu',
        message: (error as Error).message,
      });
    } finally {
      setLoading(false);
    }
  }, [brandId, push]);

  useEffect(() => {
    if (open && brandId) {
      setTab('overview');
      setEditing(false);
      setBrand(null);
      void load();
    }
  }, [open, brandId, load]);

  if (!open) return null;

  const refresh = async () => {
    await load();
    onChanged();
  };

  const updateStatus = async (status: string) => {
    if (!brandId) return;
    setBusy(true);
    try {
      await api(`/brands/${brandId}`, { method: 'PATCH', json: { status } });
      push({ kind: 'success', title: 'Đã cập nhật trạng thái' });
      await refresh();
    } catch (error) {
      push({ kind: 'error', title: 'Không thể cập nhật', message: (error as Error).message });
    } finally {
      setBusy(false);
    }
  };

  const assign = async (assignedToId: string) => {
    if (!brandId) return;
    setBusy(true);
    try {
      await api(`/brands/${brandId}/assign`, {
        method: 'PATCH',
        json: { assignedToId: assignedToId || null },
      });
      push({ kind: 'success', title: 'Đã phân công phụ trách' });
      await refresh();
    } catch (error) {
      push({ kind: 'error', title: 'Không thể phân công', message: (error as Error).message });
    } finally {
      setBusy(false);
    }
  };

  const toggleApproval = async () => {
    if (!brandId || !brand) return;
    setBusy(true);
    try {
      await api(`/brands/${brandId}/priority-approval`, {
        method: 'PATCH',
        json: { approved: !brand.priorityApproved },
      });
      push({
        kind: 'success',
        title: brand.priorityApproved ? 'Đã thu hồi duyệt ưu tiên' : 'Đã duyệt lead ưu tiên',
      });
      await refresh();
    } catch (error) {
      push({ kind: 'error', title: 'Thao tác thất bại', message: (error as Error).message });
    } finally {
      setBusy(false);
    }
  };

  const saveEdit = async (event: FormEvent) => {
    event.preventDefault();
    if (!brandId || !form) return;
    setSaving(true);
    try {
      const payload: Record<string, unknown> = {
        industry: form.industry,
        segment: form.segment,
        country: form.country,
        vnPresenceType: form.vnPresenceType,
        supplierPortalUrl: form.supplierPortalUrl,
        sourceUrl: form.sourceUrl,
        priorityTrack: form.priorityTrack,
        notes: form.notes,
      };
      if (isAdmin) {
        payload.name = form.name;
        payload.slug = form.slug;
      }
      await api(`/brands/${brandId}`, { method: 'PATCH', json: payload });
      push({ kind: 'success', title: 'Đã lưu thay đổi' });
      setEditing(false);
      await refresh();
    } catch (error) {
      push({ kind: 'error', title: 'Không thể lưu', message: (error as Error).message });
    } finally {
      setSaving(false);
    }
  };

  const removeBrand = async () => {
    if (!brandId || !brand) return;
    if (
      !window.confirm(
        `Xóa vĩnh viễn "${brand.name}" cùng dữ liệu map nhà máy và hoạt động? Thao tác này không thể hoàn tác.`,
      )
    ) {
      return;
    }
    setBusy(true);
    try {
      await api(`/brands/${brandId}`, { method: 'DELETE' });
      push({ kind: 'success', title: 'Đã xóa thương hiệu' });
      onChanged();
      onClose();
    } catch (error) {
      push({ kind: 'error', title: 'Không thể xóa', message: (error as Error).message });
    } finally {
      setBusy(false);
    }
  };

  const submitActivity = async (event: FormEvent) => {
    event.preventDefault();
    if (!brandId || !activityForm.stage) return;
    setLogging(true);
    try {
      await api(`/brands/${brandId}/activities`, {
        method: 'POST',
        json: {
          channel: activityForm.channel,
          stage: activityForm.stage,
          note: activityForm.note,
          nextFollowUpDate: activityForm.nextFollowUpDate
            ? new Date(`${activityForm.nextFollowUpDate}T09:00:00`).toISOString()
            : null,
        },
      });
      push({
        kind: 'success',
        title: 'Đã ghi log tương tác',
        message: 'Trạng thái pipeline được cập nhật tự động khi phù hợp.',
      });
      setActivityForm({ channel: 'EMAIL', stage: 'FOLLOW_UP', note: '', nextFollowUpDate: '' });
      await refresh();
      setTab('activity');
    } catch (error) {
      push({ kind: 'error', title: 'Không thể ghi log', message: (error as Error).message });
    } finally {
      setLogging(false);
    }
  };

  const title = brand ? (
    <div>
      <div className="flex flex-wrap items-center gap-2">
        <h2 className="text-[23px] font-bold leading-tight tracking-[-0.03em] text-ink-950">
          {brand.name}
        </h2>
        <Badge className={BRAND_STATUS_STYLES[brand.status]} dot={BRAND_STATUS_DOT[brand.status]}>
          {BRAND_STATUS_LABELS[brand.status]}
        </Badge>
        {brand.priorityApproved && (
          <Badge className="bg-lime-100 text-moss-800">
            <ShieldCheck size={11} /> Đã duyệt ưu tiên
          </Badge>
        )}
      </div>
      <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] text-slate-500">
        <span className="font-mono text-slate-400">{brand.slug}</span>
        <span className="text-slate-300">·</span>
        <span>{INDUSTRY_LABELS[brand.industry]}</span>
        {brand.country && (
          <>
            <span className="text-slate-300">·</span>
            <span>{brand.country}</span>
          </>
        )}
        <span className="text-slate-300">·</span>
        <span>Xuất hiện {formatMonth(brand.firstSeenMonth)}</span>
      </p>
    </div>
  ) : (
    'Đang tải...'
  );

  return (
    <Drawer open={open} onClose={onClose} title={title} width="max-w-3xl">
      {loading && !brand ? (
        <Loader label="Đang tải hồ sơ thương hiệu..." />
      ) : !brand ? null : (
        <div className="space-y-5">
          <div className="grid gap-3 rounded-2xl border border-slate-100 bg-slate-50/70 p-4 sm:grid-cols-2">
            <div>
              <label className="label">Trạng thái pipeline</label>
              <select
                value={brand.status}
                disabled={busy}
                onChange={(event) => updateStatus(event.target.value)}
                className="input !bg-white !py-2"
              >
                {Object.entries(BRAND_STATUS_LABELS).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">Nhân sự phụ trách</label>
              {isAdmin ? (
                <select
                  value={brand.assignedToId || ''}
                  disabled={busy}
                  onChange={(event) => assign(event.target.value)}
                  className="input !bg-white !py-2"
                >
                  <option value="">Chưa phân công</option>
                  {users.map((user) => (
                    <option key={user.id} value={user.id}>
                      {user.fullName} · {user.email}
                    </option>
                  ))}
                </select>
              ) : (
                <div className="flex h-[42px] items-center gap-2 rounded-xl border border-slate-200 bg-white px-3">
                  {brand.assignedTo ? (
                    <>
                      <Avatar name={brand.assignedTo.fullName} size="sm" />
                      <span className="text-[13px] font-medium text-slate-700">
                        {brand.assignedTo.fullName}
                      </span>
                    </>
                  ) : (
                    <span className="text-[13px] text-slate-400">Chưa phân công</span>
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {isAdmin && (
              <button
                type="button"
                onClick={toggleApproval}
                disabled={busy}
                className={cn(
                  'btn-secondary !py-2 !text-[12px]',
                  !brand.priorityApproved && '!border-lime-300 !bg-lime-50',
                )}
              >
                <ShieldCheck size={14} />
                {brand.priorityApproved ? 'Thu hồi duyệt ưu tiên' : 'Duyệt lead ưu tiên'}
              </button>
            )}
            <button
              type="button"
              onClick={() => setEditing((value) => !value)}
              className="btn-secondary !py-2 !text-[12px]"
            >
              <Pencil size={14} />
              {editing ? 'Đóng chỉnh sửa' : 'Chỉnh sửa thông tin'}
            </button>
            {brand.supplierPortalUrl && (
              <a
                href={brand.supplierPortalUrl}
                target="_blank"
                rel="noreferrer"
                className="btn-secondary !py-2 !text-[12px]"
              >
                <ExternalLink size={14} />
                Mở cổng nhà cung cấp
              </a>
            )}
            {isAdmin && (
              <button
                type="button"
                onClick={removeBrand}
                disabled={busy}
                className="btn-danger !ml-auto !py-2 !text-[12px]"
              >
                <Trash2 size={14} />
                Xóa
              </button>
            )}
          </div>

          <div className="flex gap-1 border-b border-slate-100">
            {[
              { id: 'overview', label: 'Tổng quan' },
              {
                id: 'network',
                label: `Nhà máy & đầu mối (${brand._count?.factories || 0}/${brand._count?.contacts || 0})`,
              },
              { id: 'activity', label: `Hoạt động (${brand.activities?.length || 0})` },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id as typeof tab)}
                className={cn(
                  '-mb-px border-b-2 px-3 py-2.5 text-[12.5px] font-semibold transition',
                  tab === item.id
                    ? 'border-ink-900 text-ink-900'
                    : 'border-transparent text-slate-400 hover:text-slate-600',
                )}
              >
                {item.label}
              </button>
            ))}
          </div>

          {tab === 'overview' && (
            <div className="space-y-5">
              {editing && form && (
                <form
                  onSubmit={saveEdit}
                  className="rounded-2xl border border-moss-200 bg-moss-50/40 p-4 sm:p-5"
                >
                  <div className="mb-4 flex items-center gap-2 text-[12px] font-semibold text-moss-800">
                    <Pencil size={13} />
                    {isAdmin ? 'Chỉnh sửa hồ sơ thương hiệu' : 'Bổ sung thông tin thị trường'}
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    {isAdmin && (
                      <>
                        <div>
                          <label className="label">Tên thương hiệu</label>
                          <input
                            className="input !bg-white"
                            value={form.name}
                            onChange={(event) =>
                              setForm({ ...form, name: event.target.value })
                            }
                            required
                          />
                        </div>
                        <div>
                          <label className="label">Slug định danh</label>
                          <input
                            className="input !bg-white font-mono !text-[12px]"
                            value={form.slug}
                            onChange={(event) =>
                              setForm({ ...form, slug: event.target.value })
                            }
                            required
                          />
                        </div>
                      </>
                    )}
                    <div>
                      <label className="label">Ngành</label>
                      <select
                        className="input !bg-white"
                        value={form.industry}
                        onChange={(event) =>
                          setForm({ ...form, industry: event.target.value })
                        }
                      >
                        {Object.entries(INDUSTRY_LABELS).map(([value, label]) => (
                          <option key={value} value={value}>
                            {label}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="label">Phân khúc</label>
                      <input
                        className="input !bg-white"
                        value={form.segment}
                        onChange={(event) =>
                          setForm({ ...form, segment: event.target.value })
                        }
                        placeholder="Sportswear, Fast Fashion..."
                      />
                    </div>
                    <div>
                      <label className="label">Quốc gia / thị trường</label>
                      <input
                        className="input !bg-white"
                        value={form.country}
                        onChange={(event) =>
                          setForm({ ...form, country: event.target.value })
                        }
                      />
                    </div>
                    <div>
                      <label className="label">Hình thức hiện diện tại Việt Nam</label>
                      <select
                        className="input !bg-white"
                        value={form.vnPresenceType}
                        onChange={(event) =>
                          setForm({ ...form, vnPresenceType: event.target.value })
                        }
                      >
                        {Object.entries(PRESENCE_LABELS).map(([value, label]) => (
                          <option key={value} value={value}>
                            {label}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="label">Nhóm ưu tiên</label>
                      <select
                        className="input !bg-white"
                        value={form.priorityTrack}
                        onChange={(event) =>
                          setForm({ ...form, priorityTrack: event.target.value })
                        }
                      >
                        {Object.entries(PRIORITY_LABELS).map(([value, label]) => (
                          <option key={value} value={value}>
                            {label}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="sm:col-span-2">
                      <label className="label">Link cổng nhà cung cấp</label>
                      <input
                        className="input !bg-white"
                        type="url"
                        value={form.supplierPortalUrl}
                        onChange={(event) =>
                          setForm({ ...form, supplierPortalUrl: event.target.value })
                        }
                        placeholder="https://..."
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="label">Nguồn xác nhận</label>
                      <input
                        className="input !bg-white"
                        type="url"
                        value={form.sourceUrl}
                        onChange={(event) =>
                          setForm({ ...form, sourceUrl: event.target.value })
                        }
                        placeholder="https://..."
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="label">Ghi chú nội bộ</label>
                      <textarea
                        className="input min-h-[88px] !bg-white"
                        value={form.notes}
                        onChange={(event) =>
                          setForm({ ...form, notes: event.target.value })
                        }
                      />
                    </div>
                  </div>
                  <div className="mt-4 flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setEditing(false)}
                      className="btn-secondary !py-2 !text-[12px]"
                    >
                      Hủy
                    </button>
                    <button
                      type="submit"
                      disabled={saving}
                      className="btn-primary !py-2 !text-[12px]"
                    >
                      {saving ? 'Đang lưu...' : 'Lưu thay đổi'}
                    </button>
                  </div>
                </form>
              )}

              <div className="grid gap-3 sm:grid-cols-2">
                {[
                  ['Phân khúc', brand.segment || '—'],
                  ['Quốc gia', brand.country || '—'],
                  ['Hiện diện tại VN', PRESENCE_LABELS[brand.vnPresenceType]],
                  ['Nhóm ưu tiên', PRIORITY_LABELS[brand.priorityTrack]],
                  ['Kiểm tra gần nhất', formatMonth(brand.lastVerifiedMonth)],
                  ['Ngày tạo', formatDate(brand.createdAt)],
                ].map(([label, value]) => (
                  <div
                    key={label}
                    className="rounded-xl border border-slate-100 bg-white px-4 py-3"
                  >
                    <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-400">
                      {label}
                    </p>
                    <p className="mt-1 text-[13px] font-medium text-ink-900">{value}</p>
                  </div>
                ))}
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-slate-100 p-4">
                  <div className="mb-3 flex items-center gap-2 text-[12.5px] font-semibold text-ink-900">
                    <Factory size={15} className="text-slate-400" /> Nhà máy đã map
                  </div>
                  {brand.factories?.length ? (
                    <div className="space-y-2">
                      {brand.factories.slice(0, 3).map((link) => (
                        <div key={link.id} className="flex items-center gap-2.5">
                          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-sky-50 text-sky-600">
                            <Building2 size={14} />
                          </span>
                          <div className="min-w-0">
                            <p className="truncate text-[12px] font-semibold text-ink-900">
                              {link.factory.name}
                            </p>
                            <p className="truncate text-[10.5px] text-slate-400">
                              {link.factory.province} · {link.role.replace('_', ' ')}
                            </p>
                          </div>
                        </div>
                      ))}
                      {brand.factories.length > 3 && (
                        <button
                          type="button"
                          onClick={() => setTab('network')}
                          className="text-[11px] font-semibold text-moss-700"
                        >
                          +{brand.factories.length - 3} nhà máy khác
                        </button>
                      )}
                    </div>
                  ) : (
                    <p className="text-[12px] text-slate-400">
                      Chưa có nhà máy nào được map.
                    </p>
                  )}
                </div>
                <div className="rounded-xl border border-slate-100 p-4">
                  <div className="mb-3 flex items-center gap-2 text-[12.5px] font-semibold text-ink-900">
                    <Users size={15} className="text-slate-400" /> Đầu mối liên hệ
                  </div>
                  {brand.contacts?.length ? (
                    <div className="space-y-2">
                      {brand.contacts.slice(0, 2).map((contact) => (
                        <div key={contact.id} className="flex items-start gap-2.5">
                          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-violet-50 text-violet-600">
                            <Users size={14} />
                          </span>
                          <div className="min-w-0">
                            <p className="truncate text-[12px] font-semibold text-ink-900">
                              {contact.fullName}
                            </p>
                            <div className="mt-1 flex flex-wrap items-center gap-1.5">
                              <Badge className={CONFIDENCE_STYLES[contact.confidence]}>
                                {CONFIDENCE_LABELS[contact.confidence]}
                              </Badge>
                              {contact.isVerified && (
                                <span className="inline-flex items-center gap-1 text-[10px] font-medium text-moss-700">
                                  <CheckCircle2 size={10} /> Đã xác minh
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-[12px] text-slate-400">
                      Chưa có đầu mối được gắn.
                    </p>
                  )}
                </div>
              </div>

              {brand.notes && (
                <div className="rounded-xl border border-amber-100 bg-amber-50/50 p-4">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-amber-700">
                    Ghi chú nội bộ
                  </p>
                  <p className="mt-1.5 text-[13px] leading-relaxed text-amber-900/80">
                    {brand.notes}
                  </p>
                </div>
              )}

              <form
                onSubmit={submitActivity}
                className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5"
              >
                <div className="mb-4 flex items-center gap-2">
                  <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-lime-100 text-moss-800">
                    <MessageSquareText size={15} />
                  </span>
                  <div>
                    <p className="text-[13px] font-bold text-ink-900">Ghi log tương tác</p>
                    <p className="text-[11px] text-slate-400">
                      Ghi lại cuộc gọi, email, portal hoặc LinkedIn ngay tại đây.
                    </p>
                  </div>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="label">Kênh</label>
                    <select
                      className="input !py-2.5"
                      value={activityForm.channel}
                      onChange={(event) =>
                        setActivityForm({ ...activityForm, channel: event.target.value })
                      }
                    >
                      {Object.entries(CHANNEL_LABELS).map(([value, label]) => (
                        <option key={value} value={value}>
                          {label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="label">Giai đoạn</label>
                    <select
                      className="input !py-2.5"
                      value={activityForm.stage}
                      onChange={(event) =>
                        setActivityForm({ ...activityForm, stage: event.target.value })
                      }
                    >
                      {ACTIVITY_STAGES.map((stage) => (
                        <option key={stage} value={stage}>
                          {STAGE_LABELS[stage] || stage}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="sm:col-span-2">
                    <label className="label">Nội dung trao đổi</label>
                    <textarea
                      className="input min-h-[80px]"
                      value={activityForm.note}
                      onChange={(event) =>
                        setActivityForm({ ...activityForm, note: event.target.value })
                      }
                      placeholder="Đã trao đổi với ai, nội dung gì, bước tiếp theo..."
                      required
                    />
                  </div>
                  <div>
                    <label className="label">Ngày follow-up tiếp theo</label>
                    <input
                      type="date"
                      className="input !py-2.5"
                      value={activityForm.nextFollowUpDate}
                      onChange={(event) =>
                        setActivityForm({
                          ...activityForm,
                          nextFollowUpDate: event.target.value,
                        })
                      }
                    />
                  </div>
                  <div className="flex items-end justify-end">
                    <button
                      type="submit"
                      disabled={logging}
                      className="btn-primary w-full !py-2.5 sm:w-auto"
                    >
                      <Plus size={15} />
                      {logging ? 'Đang ghi...' : 'Ghi log'}
                    </button>
                  </div>
                </div>
              </form>
            </div>
          )}

          {tab === 'network' && (
            <div className="space-y-5">
              <div>
                <h3 className="mb-3 flex items-center gap-2 text-[13px] font-bold text-ink-900">
                  <Factory size={15} className="text-slate-400" />
                  Nhà máy đã map ({brand.factories?.length || 0})
                </h3>
                {brand.factories?.length ? (
                  <div className="space-y-2">
                    {brand.factories.map((link) => (
                      <div
                        key={link.id}
                        className="rounded-xl border border-slate-100 bg-white p-4"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div>
                            <p className="text-[13px] font-semibold text-ink-900">
                              {link.factory.name}
                            </p>
                            <p className="mt-0.5 text-[11.5px] text-slate-400">
                              {link.factory.province}
                              {link.factory.industrialPark
                                ? ` · ${link.factory.industrialPark}`
                                : ''}
                            </p>
                          </div>
                          <Badge className="bg-sky-50 text-sky-700">
                            {link.role === 'TIER_1' ? 'Tier 1' : 'Tier 2'}
                          </Badge>
                        </div>
                        <div className="mt-3 flex flex-wrap gap-1.5">
                          {link.factory.certifications.map((cert) => (
                            <span
                              key={cert}
                              className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600"
                            >
                              {cert}
                            </span>
                          ))}
                        </div>
                        {link.labelOpportunity && (
                          <p className="mt-2.5 text-[11.5px] leading-relaxed text-slate-500">
                            <span className="font-semibold text-slate-600">Cơ hội tem nhãn:</span>{' '}
                            {link.labelOpportunity}
                          </p>
                        )}
                        {link.relationshipSourceUrl && (
                          <a
                            href={link.relationshipSourceUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="mt-2 inline-flex items-center gap-1 text-[11px] font-medium text-moss-700 hover:underline"
                          >
                            Nguồn quan hệ <ArrowUpRight size={11} />
                          </a>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="rounded-xl border border-dashed border-slate-200 p-6 text-center text-[12.5px] text-slate-400">
                    Chưa map nhà máy. Vào mục Nhà máy để liên kết thương hiệu với nhà máy gia công.
                  </div>
                )}
              </div>

              <div>
                <h3 className="mb-3 flex items-center gap-2 text-[13px] font-bold text-ink-900">
                  <Users size={15} className="text-slate-400" />
                  Đầu mối ({brand.contacts?.length || 0})
                </h3>
                {brand.contacts?.length ? (
                  <div className="space-y-2">
                    {brand.contacts.map((contact) => (
                      <div
                        key={contact.id}
                        className="rounded-xl border border-slate-100 bg-white p-4"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <p className="text-[13px] font-semibold text-ink-900">
                              {contact.fullName}
                            </p>
                            <p className="mt-0.5 text-[11.5px] text-slate-400">
                              {contact.role || 'Chưa rõ chức vụ'}
                            </p>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <Badge className={CONFIDENCE_STYLES[contact.confidence]}>
                              {CONFIDENCE_LABELS[contact.confidence]}
                            </Badge>
                            {contact.isVerified && (
                              <Badge className="bg-moss-50 text-moss-700">
                                <CheckCircle2 size={10} /> Xác minh
                              </Badge>
                            )}
                          </div>
                        </div>
                        <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-[11.5px] text-slate-600">
                          {contact.email && (
                            <a
                              href={`mailto:${contact.email}`}
                              className="inline-flex items-center gap-1.5 hover:text-moss-700"
                            >
                              <Mail size={12} /> {contact.email}
                            </a>
                          )}
                          {contact.phone && (
                            <span className="inline-flex items-center gap-1.5">
                              <Phone size={12} /> {contact.phone}
                            </span>
                          )}
                          {contact.linkedinUrl && (
                            <a
                              href={contact.linkedinUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1.5 text-sky-700 hover:underline"
                            >
                              LinkedIn <ArrowUpRight size={11} />
                            </a>
                          )}
                      {contact.sourceUrl && (
                            <a
                              href={contact.sourceUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1.5 text-slate-500 hover:text-moss-700"
                            >
                              Nguồn <ExternalLink size={11} />
                            </a>
                          )}
                          {!contact.email &&
                            !contact.phone &&
                            !contact.linkedinUrl && (
                              <span className="text-slate-400">Chưa có kênh liên hệ trực tiếp</span>
                            )}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="rounded-xl border border-dashed border-slate-200 p-6 text-center text-[12.5px] text-slate-400">
                    Chưa có đầu mối. Thêm tại trang Đầu mối hoặc import file.
                  </div>
                )}
              </div>
            </div>
          )}

          {tab === 'activity' && (
            <div>
              {brand.activities?.length ? (
                <div className="relative space-y-4 before:absolute before:bottom-2 before:left-[15px] before:top-2 before:w-px before:bg-slate-200">
                  {brand.activities.map((activity) => {
                    const overdue =
                      activity.nextFollowUpDate &&
                      new Date(activity.nextFollowUpDate).getTime() < Date.now();
                    return (
                      <div key={activity.id} className="relative flex gap-4 pl-0">
                        <span
                          className={cn(
                            'relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[9px] font-bold ring-4 ring-white',
                            CHANNEL_STYLES[activity.channel],
                          )}
                        >
                          {CHANNEL_LABELS[activity.channel]?.slice(0, 2).toUpperCase()}
                        </span>
                        <div className="min-w-0 flex-1 rounded-xl border border-slate-100 bg-white p-4">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-2">
                              <Badge className="bg-slate-100 text-slate-600">
                                {STAGE_LABELS[activity.stage] || activity.stage}
                              </Badge>
                              <span className="text-[11px] font-medium text-slate-400">
                                {CHANNEL_LABELS[activity.channel]}
                              </span>
                            </div>
                            <span className="text-[10.5px] text-slate-400">
                              {formatDate(activity.createdAt, true)}
                            </span>
                          </div>
                          {activity.note && (
                            <p className="mt-2.5 text-[12.5px] leading-relaxed text-slate-600">
                              {activity.note}
                            </p>
                          )}
                          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[10.5px] text-slate-400">
                            <span className="inline-flex items-center gap-1.5">
                              <Avatar name={activity.user?.fullName} size="sm" className="!h-5 !w-5 !text-[8px]" />
                              {activity.user?.fullName}
                            </span>
                            {activity.nextFollowUpDate && (
                              <span
                                className={cn(
                                  'inline-flex items-center gap-1 font-medium',
                                  overdue ? 'text-red-600' : 'text-slate-500',
                                )}
                              >
                                <Clock3 size={11} />
                                Follow-up {formatDate(activity.nextFollowUpDate)}
                                {overdue ? ' · quá hạn' : ''}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="rounded-xl border border-dashed border-slate-200 p-8 text-center text-[12.5px] text-slate-400">
                  Chưa có hoạt động nào. Dùng form ghi log ở tab Tổng quan để bắt đầu.
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </Drawer>
  );
}
