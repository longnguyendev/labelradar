'use client';

import { FormEvent, useCallback, useEffect, useState } from 'react';
import {
  ArrowUpRight,
  Building2,
  Factory,
  Link2,
  MapPin,
  Plus,
  ShieldCheck,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { api, formatDate } from '@/lib/api';
import {
  CONFIDENCE_LABELS,
  CONFIDENCE_STYLES,
  FACTORY_STATUS_LABELS,
} from '@/lib/labels';
import { Brand, Factory as FactoryType } from '@/lib/types';
import { useToast } from './Toast';
import { Badge, Drawer, Loader } from './ui';

export function FactoryDrawer({
  factoryId,
  open,
  onClose,
  brands,
  isAdmin,
  onChanged,
}: {
  factoryId: string | null;
  open: boolean;
  onClose: () => void;
  brands: Brand[];
  isAdmin: boolean;
  onChanged: () => void;
}) {
  const { push } = useToast();
  const [factory, setFactory] = useState<FactoryType | null>(null);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [linkForm, setLinkForm] = useState({
    brandId: '',
    role: 'TIER_1',
    labelOpportunity: '',
    relationshipSourceUrl: '',
  });

  const load = useCallback(async () => {
    if (!factoryId) return;
    setLoading(true);
    try {
      setFactory(await api<FactoryType>(`/factories/${factoryId}`));
    } catch (error) {
      push({
        kind: 'error',
        title: 'Không tải được nhà máy',
        message: (error as Error).message,
      });
    } finally {
      setLoading(false);
    }
  }, [factoryId, push]);

  useEffect(() => {
    if (open && factoryId) {
      setFactory(null);
      setLinkForm({
        brandId: '',
        role: 'TIER_1',
        labelOpportunity: '',
        relationshipSourceUrl: '',
      });
      void load();
    }
  }, [open, factoryId, load]);

  if (!open) return null;

  const linkedIds = new Set((factory?.brands || []).map((link) => link.brand.id));
  const availableBrands = brands.filter((brand) => !linkedIds.has(brand.id));

  const linkBrand = async (event: FormEvent) => {
    event.preventDefault();
    if (!factoryId || !linkForm.brandId) return;
    setBusy(true);
    try {
      await api(`/factories/${factoryId}/brands`, {
        method: 'POST',
        json: {
          brandId: linkForm.brandId,
          role: linkForm.role,
          labelOpportunity: linkForm.labelOpportunity,
          relationshipSourceUrl: linkForm.relationshipSourceUrl,
        },
      });
      push({ kind: 'success', title: 'Đã map thương hiệu với nhà máy' });
      setLinkForm({
        brandId: '',
        role: 'TIER_1',
        labelOpportunity: '',
        relationshipSourceUrl: '',
      });
      await load();
      onChanged();
    } catch (error) {
      push({ kind: 'error', title: 'Không thể map', message: (error as Error).message });
    } finally {
      setBusy(false);
    }
  };

  const unlink = async (brand: Brand) => {
    if (!factoryId) return;
    if (!window.confirm(`Bỏ liên kết "${brand.name}" khỏi nhà máy này?`)) return;
    setBusy(true);
    try {
      await api(`/factories/${factoryId}/brands/${brand.id}`, { method: 'DELETE' });
      push({ kind: 'success', title: 'Đã bỏ liên kết' });
      await load();
      onChanged();
    } catch (error) {
      push({ kind: 'error', title: 'Không thể bỏ liên kết', message: (error as Error).message });
    } finally {
      setBusy(false);
    }
  };

  const removeFactory = async () => {
    if (!factory || !factoryId) return;
    if (
      !window.confirm(
        `Xóa nhà máy "${factory.name}"? Các liên kết thương hiệu và đầu mối của nhà máy cũng sẽ bị ảnh hưởng.`,
      )
    ) {
      return;
    }
    setBusy(true);
    try {
      await api(`/factories/${factoryId}`, { method: 'DELETE' });
      push({ kind: 'success', title: 'Đã xóa nhà máy' });
      onChanged();
      onClose();
    } catch (error) {
      push({ kind: 'error', title: 'Không thể xóa', message: (error as Error).message });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Drawer
      open={open}
      onClose={onClose}
      width="max-w-3xl"
      title={
        factory ? (
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-[22px] font-bold leading-tight tracking-[-0.03em] text-ink-950">
                {factory.name}
              </h2>
              <Badge
                className={
                  factory.status === 'ACTIVE'
                    ? 'bg-moss-100 text-moss-800'
                    : 'bg-amber-50 text-amber-700'
                }
              >
                {FACTORY_STATUS_LABELS[factory.status]}
              </Badge>
            </div>
            <p className="mt-2 flex flex-wrap items-center gap-x-2 text-[12px] text-slate-500">
              <MapPin size={12} />
              {factory.province}
              {factory.industrialPark ? ` · ${factory.industrialPark}` : ''}
              {factory.taxCode && (
                <>
                  <span className="text-slate-300">·</span>
                  <span className="font-mono text-[11px]">MST {factory.taxCode}</span>
                </>
              )}
            </p>
          </div>
        ) : (
          'Đang tải...'
        )
      }
    >
      {loading && !factory ? (
        <Loader label="Đang tải hồ sơ nhà máy..." />
      ) : !factory ? null : (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center gap-2">
            {factory.sourceUrl && (
              <a
                href={factory.sourceUrl}
                target="_blank"
                rel="noreferrer"
                className="btn-secondary !py-2 !text-[12px]"
              >
                <ArrowUpRight size={14} /> Nguồn công bố
              </a>
            )}
            {isAdmin && (
              <button
                type="button"
                onClick={removeFactory}
                disabled={busy}
                className="btn-danger !ml-auto !py-2 !text-[12px]"
              >
                <Trash2 size={14} /> Xóa nhà máy
              </button>
            )}
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-slate-100 p-4">
              <p className="flex items-center gap-2 text-[12px] font-bold text-ink-900">
                <ShieldCheck size={15} className="text-moss-600" /> Chứng chỉ
              </p>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {factory.certifications.length ? (
                  factory.certifications.map((item) => (
                    <span
                      key={item}
                      className="rounded-lg bg-moss-50 px-2 py-1 text-[10.5px] font-semibold text-moss-800"
                    >
                      {item}
                    </span>
                  ))
                ) : (
                  <span className="text-[12px] text-slate-400">Chưa cập nhật</span>
                )}
              </div>
            </div>
            <div className="rounded-xl border border-slate-100 p-4">
              <p className="flex items-center gap-2 text-[12px] font-bold text-ink-900">
                <Factory size={15} className="text-sky-600" /> Loại tem phù hợp
              </p>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {factory.labelTypesFit.length ? (
                  factory.labelTypesFit.map((item) => (
                    <span
                      key={item}
                      className="rounded-lg bg-sky-50 px-2 py-1 text-[10.5px] font-semibold text-sky-700"
                    >
                      {item}
                    </span>
                  ))
                ) : (
                  <span className="text-[12px] text-slate-400">Chưa cập nhật</span>
                )}
              </div>
            </div>
          </div>

          {factory.notes && (
            <div className="rounded-xl border border-amber-100 bg-amber-50/50 p-4 text-[12.5px] leading-relaxed text-amber-900/80">
              {factory.notes}
            </div>
          )}

          <div>
            <h3 className="mb-3 flex items-center gap-2 text-[13px] font-bold text-ink-900">
              <Link2 size={15} className="text-slate-400" />
              Thương hiệu đang gia công ({factory.brands?.length || 0})
            </h3>
            {factory.brands?.length ? (
              <div className="space-y-2">
                {factory.brands.map((link) => (
                  <div
                    key={link.id}
                    className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-slate-100 bg-white p-3.5"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-ink-900 text-[10px] font-bold text-lime-300">
                          {link.brand.name.slice(0, 2).toUpperCase()}
                        </span>
                        <p className="text-[12.5px] font-semibold text-ink-900">
                          {link.brand.name}
                        </p>
                        <Badge className="bg-slate-100 text-slate-600">
                          {link.role === 'TIER_1' ? 'Tier 1' : 'Tier 2'}
                        </Badge>
                      </div>
                      {link.labelOpportunity && (
                        <p className="mt-2 text-[11.5px] leading-relaxed text-slate-500">
                          {link.labelOpportunity}
                        </p>
                      )}
                      {link.relationshipSourceUrl && (
                        <a
                          href={link.relationshipSourceUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-medium text-moss-700 hover:underline"
                        >
                          Nguồn quan hệ <ArrowUpRight size={11} />
                        </a>
                      )}
                    </div>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => unlink(link.brand)}
                      className="rounded-lg p-1.5 text-slate-300 transition hover:bg-red-50 hover:text-red-500"
                      aria-label={`Bỏ liên kết ${link.brand.name}`}
                      title="Bỏ liên kết"
                    >
                      <X size={15} />
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-slate-200 p-5 text-center text-[12px] text-slate-400">
                Nhà máy chưa được map với thương hiệu nào.
              </div>
            )}
          </div>

          <form
            onSubmit={linkBrand}
            className="rounded-2xl border border-slate-200 bg-slate-50/60 p-4"
          >
            <div className="mb-3 flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-sky-50 text-sky-700">
                <Link2 size={14} />
              </span>
              <div>
                <p className="text-[12.5px] font-bold text-ink-900">Map thêm thương hiệu</p>
                <p className="text-[10.5px] text-slate-400">
                  Một nhà máy có thể gia công nhiều thương hiệu.
                </p>
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="label">Thương hiệu</label>
                <select
                  className="input !bg-white !py-2.5"
                  value={linkForm.brandId}
                  onChange={(event) =>
                    setLinkForm({ ...linkForm, brandId: event.target.value })
                  }
                  required
                >
                  <option value="">Chọn thương hiệu...</option>
                  {availableBrands.map((brand) => (
                    <option key={brand.id} value={brand.id}>
                      {brand.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="label">Cấp quan hệ</label>
                <select
                  className="input !bg-white !py-2.5"
                  value={linkForm.role}
                  onChange={(event) =>
                    setLinkForm({ ...linkForm, role: event.target.value })
                  }
                >
                  <option value="TIER_1">Tier 1 — gia công trực tiếp</option>
                  <option value="TIER_2">Tier 2 — nhà cung cấp phụ</option>
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="label">Cơ hội tem nhãn</label>
                <input
                  className="input !bg-white !py-2.5"
                  value={linkForm.labelOpportunity}
                  onChange={(event) =>
                    setLinkForm({ ...linkForm, labelOpportunity: event.target.value })
                  }
                  placeholder="Tem dệt, nhãn care xuất EU, hangtag tái chế..."
                />
              </div>
              <div className="sm:col-span-2">
                <label className="label">Nguồn xác nhận quan hệ</label>
                <input
                  type="url"
                  className="input !bg-white !py-2.5"
                  value={linkForm.relationshipSourceUrl}
                  onChange={(event) =>
                    setLinkForm({
                      ...linkForm,
                      relationshipSourceUrl: event.target.value,
                    })
                  }
                  placeholder="https://..."
                />
              </div>
            </div>
            <div className="mt-3 flex justify-end">
              <button
                type="submit"
                disabled={busy || !linkForm.brandId}
                className="btn-primary !py-2.5 !text-[12px]"
              >
                <Plus size={14} /> Map thương hiệu
              </button>
            </div>
          </form>

          <div>
            <h3 className="mb-3 flex items-center gap-2 text-[13px] font-bold text-ink-900">
              <Users size={15} className="text-slate-400" />
              Đầu mối tại nhà máy ({factory.contacts?.length || 0})
            </h3>
            {factory.contacts?.length ? (
              <div className="space-y-2">
                {factory.contacts.map((contact) => (
                  <div
                    key={contact.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-100 px-3.5 py-3"
                  >
                    <div>
                      <p className="text-[12.5px] font-semibold text-ink-900">
                        {contact.fullName}
                      </p>
                      <p className="mt-0.5 text-[11px] text-slate-400">
                        {contact.role || 'Chưa rõ chức vụ'} ·{' '}
                        {contact.isVerified ? 'Đã xác minh' : 'Chưa xác minh'}
                      </p>
                    </div>
                    <Badge className={CONFIDENCE_STYLES[contact.confidence]}>
                      {CONFIDENCE_LABELS[contact.confidence]}
                    </Badge>
                  </div>
                ))}
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-slate-200 p-5 text-center text-[12px] text-slate-400">
                Chưa có đầu mối tại nhà máy.
              </div>
            )}
          </div>

          <p className="text-[10.5px] text-slate-400">
            <Building2 size={11} className="mr-1 inline" />
            Tạo lúc {formatDate(factory.createdAt)}
          </p>
        </div>
      )}
    </Drawer>
  );
}
