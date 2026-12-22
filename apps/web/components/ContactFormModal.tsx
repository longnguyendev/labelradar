'use client';

import { FormEvent, useEffect, useState } from 'react';
import { Plus, Save } from 'lucide-react';
import { api } from '@/lib/api';
import {
  CONFIDENCE_LABELS,
  PRIORITY_LABELS,
} from '@/lib/labels';
import { Brand, Contact, Factory } from '@/lib/types';
import { useToast } from './Toast';
import { InlineAlert, Modal } from './ui';

const baseForm = {
  entityType: 'BRAND' as 'BRAND' | 'FACTORY',
  entityId: '',
  fullName: '',
  role: '',
  email: '',
  phone: '',
  linkedinUrl: '',
  sourceUrl: '',
  confidence: 'LOW',
  track: 'WATCHLIST',
  isVerified: false,
};

export function ContactFormModal({
  open,
  onClose,
  contact,
  brands,
  factories,
  isAdmin,
  onSaved,
}: {
  open: boolean;
  onClose: () => void;
  contact: Contact | null;
  brands: Brand[];
  factories: Factory[];
  isAdmin: boolean;
  onSaved: () => void;
}) {
  const { push } = useToast();
  const [form, setForm] = useState(baseForm);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    if (contact) {
      setForm({
        entityType: contact.factoryId ? 'FACTORY' : 'BRAND',
        entityId: contact.factoryId || contact.brandId || '',
        fullName: contact.fullName,
        role: contact.role || '',
        email: contact.email || '',
        phone: contact.phone || '',
        linkedinUrl: contact.linkedinUrl || '',
        sourceUrl: contact.sourceUrl || '',
        confidence: contact.confidence,
        track: contact.track || 'WATCHLIST',
        isVerified: contact.isVerified,
      });
    } else {
      setForm(baseForm);
    }
    setError('');
  }, [open, contact]);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!form.entityId) {
      setError('Hãy chọn thương hiệu hoặc nhà máy cho đầu mối này.');
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      const payload: Record<string, unknown> = {
        fullName: form.fullName,
        role: form.role,
        email: form.email || undefined,
        phone: form.phone,
        linkedinUrl: form.linkedinUrl,
        sourceUrl: form.sourceUrl,
        confidence: form.confidence,
        track: form.track,
        brandId: form.entityType === 'BRAND' ? form.entityId : null,
        factoryId: form.entityType === 'FACTORY' ? form.entityId : null,
      };
      if (isAdmin) payload.isVerified = form.isVerified;
      if (contact) {
        await api(`/contacts/${contact.id}`, { method: 'PATCH', json: payload });
        push({ kind: 'success', title: 'Đã cập nhật đầu mối' });
      } else {
        payload.isVerified = isAdmin ? form.isVerified : false;
        await api('/contacts', { method: 'POST', json: payload });
        push({ kind: 'success', title: 'Đã thêm đầu mối' });
      }
      onSaved();
      onClose();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const options =
    form.entityType === 'BRAND'
      ? brands.map((brand) => ({ id: brand.id, name: brand.name }))
      : factories.map((factory) => ({ id: factory.id, name: factory.name }));

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={contact ? 'Chỉnh sửa đầu mối' : 'Thêm đầu mối liên hệ'}
      description="Chỉ ghi thông tin liên hệ có nguồn thật. Không suy đoán email cá nhân."
      width="max-w-2xl"
      footer={
        <>
          <button type="button" onClick={onClose} className="btn-secondary">
            Hủy
          </button>
          <button
            type="submit"
            form="contact-form"
            disabled={submitting}
            className="btn-primary"
          >
            {contact ? <Save size={15} /> : <Plus size={15} />}
            {submitting ? 'Đang lưu...' : contact ? 'Lưu thay đổi' : 'Thêm đầu mối'}
          </button>
        </>
      }
    >
      <form id="contact-form" onSubmit={submit} className="space-y-4">
        {error && <InlineAlert tone="danger">{error}</InlineAlert>}
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label">Gắn với</label>
            <div className="grid grid-cols-2 gap-2">
              {[
                { value: 'BRAND', label: 'Thương hiệu' },
                { value: 'FACTORY', label: 'Nhà máy' },
              ].map((item) => (
                <button
                  key={item.value}
                  type="button"
                  onClick={() => setForm({ ...form, entityType: item.value as 'BRAND' | 'FACTORY', entityId: '' })}
                  className={`rounded-xl border px-3 py-2.5 text-[12px] font-semibold transition ${
                    form.entityType === item.value
                      ? 'border-ink-900 bg-ink-900 text-white'
                      : 'border-slate-200 bg-white text-slate-500 hover:border-slate-300'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="label">Đối tượng *</label>
            <select
              required
              className="input"
              value={form.entityId}
              onChange={(event) => setForm({ ...form, entityId: event.target.value })}
            >
              <option value="">
                {form.entityType === 'BRAND' ? 'Chọn thương hiệu...' : 'Chọn nhà máy...'}
              </option>
              {options.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label">Họ tên / tên đầu mối *</label>
            <input
              required
              className="input"
              value={form.fullName}
              onChange={(event) => setForm({ ...form, fullName: event.target.value })}
              placeholder="Ví dụ: Sourcing Manager..."
            />
          </div>
          <div>
            <label className="label">Chức vụ</label>
            <input
              className="input"
              value={form.role}
              onChange={(event) => setForm({ ...form, role: event.target.value })}
              placeholder="Head of Procurement..."
            />
          </div>
          <div>
            <label className="label">Email doanh nghiệp</label>
            <input
              type="email"
              className="input"
              value={form.email}
              onChange={(event) => setForm({ ...form, email: event.target.value })}
              placeholder="Để trống nếu chưa xác minh"
            />
          </div>
          <div>
            <label className="label">Số điện thoại</label>
            <input
              className="input"
              value={form.phone}
              onChange={(event) => setForm({ ...form, phone: event.target.value })}
              placeholder="Nếu có"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="label">LinkedIn / kênh liên hệ</label>
            <input
              type="url"
              className="input"
              value={form.linkedinUrl}
              onChange={(event) => setForm({ ...form, linkedinUrl: event.target.value })}
              placeholder="https://linkedin.com/in/..."
            />
          </div>
          <div className="sm:col-span-2">
            <label className="label">Nguồn trích xuất / bằng chứng</label>
            <input
              type="url"
              className="input"
              value={form.sourceUrl}
              onChange={(event) => setForm({ ...form, sourceUrl: event.target.value })}
              placeholder="https://..."
            />
          </div>
          <div>
            <label className="label">Độ tin cậy</label>
            <select
              className="input"
              value={form.confidence}
              onChange={(event) => setForm({ ...form, confidence: event.target.value })}
            >
              {Object.entries(CONFIDENCE_LABELS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label">Nhóm tiếp cận</label>
            <select
              className="input"
              value={form.track}
              onChange={(event) => setForm({ ...form, track: event.target.value })}
            >
              {Object.entries(PRIORITY_LABELS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </div>
          {isAdmin && (
            <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 text-[12.5px] font-medium text-slate-600 sm:col-span-2">
              <input
                type="checkbox"
                checked={form.isVerified}
                onChange={(event) =>
                  setForm({ ...form, isVerified: event.target.checked })
                }
                className="h-4 w-4 rounded border-slate-300 accent-moss-600"
              />
              Đánh dấu đầu mối đã được xác minh
              <span className="ml-auto text-[10.5px] font-normal text-slate-400">
                Chỉ quản lý có quyền này
              </span>
            </label>
          )}
        </div>
      </form>
    </Modal>
  );
}
