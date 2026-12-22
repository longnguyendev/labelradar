'use client';

import { FormEvent, useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import { api, currentMonthValue, monthOptions } from '@/lib/api';
import {
  INDUSTRY_LABELS,
  PRESENCE_LABELS,
  PRIORITY_LABELS,
} from '@/lib/labels';
import { UserOption } from '@/lib/types';
import { useToast } from './Toast';
import { InlineAlert, Modal } from './ui';

const initialForm = () => ({
  name: '',
  slug: '',
  industry: 'APPAREL',
  segment: '',
  country: '',
  vnPresenceType: 'UNVERIFIED',
  supplierPortalUrl: '',
  firstSeenMonth: currentMonthValue(),
  sourceUrl: '',
  priorityTrack: 'WATCHLIST',
  assignedToId: '',
  notes: '',
});

export function BrandCreateModal({
  open,
  onClose,
  users,
  onCreated,
  defaultMonth,
}: {
  open: boolean;
  onClose: () => void;
  users: UserOption[];
  onCreated: () => void;
  defaultMonth?: string;
}) {
  const { push } = useToast();
  const [form, setForm] = useState(initialForm());
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) {
      setForm({ ...initialForm(), firstSeenMonth: defaultMonth || currentMonthValue() });
      setError('');
    }
  }, [open, defaultMonth]);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      const payload: Record<string, unknown> = {
        name: form.name,
        industry: form.industry,
        segment: form.segment,
        country: form.country,
        vnPresenceType: form.vnPresenceType,
        supplierPortalUrl: form.supplierPortalUrl,
        firstSeenMonth: form.firstSeenMonth,
        sourceUrl: form.sourceUrl,
        priorityTrack: form.priorityTrack,
        notes: form.notes,
      };
      if (form.slug.trim()) payload.slug = form.slug.trim();
      if (form.assignedToId) payload.assignedToId = form.assignedToId;
      await api('/brands', { method: 'POST', json: payload });
      push({
        kind: 'success',
        title: 'Đã thêm thương hiệu',
        message: `"${form.name}" đã được chuẩn hóa slug và đưa vào pipeline.`,
      });
      onCreated();
      onClose();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Thêm thương hiệu mới"
      description="Hệ thống tự chuẩn hóa slug để tránh trùng lặp. Nếu trùng, bạn sẽ được cảnh báo ngay."
      width="max-w-2xl"
      footer={
        <>
          <button type="button" onClick={onClose} className="btn-secondary">
            Hủy
          </button>
          <button
            type="submit"
            form="create-brand-form"
            disabled={submitting}
            className="btn-primary"
          >
            <Plus size={15} />
            {submitting ? 'Đang lưu...' : 'Thêm vào pipeline'}
          </button>
        </>
      }
    >
      <form id="create-brand-form" onSubmit={submit} className="space-y-4">
        {error && <InlineAlert tone="danger">{error}</InlineAlert>}
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="label">Tên thương hiệu *</label>
            <input
              className="input"
              required
              value={form.name}
              onChange={(event) => setForm({ ...form, name: event.target.value })}
              placeholder="Ví dụ: Adidas AG"
            />
            <p className="mt-1.5 text-[11px] text-slate-400">
              Slug sẽ được tạo tự động và chuẩn hóa (Adidas AG → adidas).
            </p>
          </div>
          <div>
            <label className="label">Slug tùy chỉnh</label>
            <input
              className="input font-mono !text-[12px]"
              value={form.slug}
              onChange={(event) => setForm({ ...form, slug: event.target.value })}
              placeholder="Để trống để tự tạo"
            />
          </div>
          <div>
            <label className="label">Kỳ xuất hiện</label>
            <select
              className="input"
              value={form.firstSeenMonth}
              onChange={(event) =>
                setForm({ ...form, firstSeenMonth: event.target.value })
              }
            >
              {monthOptions().map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label">Ngành</label>
            <select
              className="input"
              value={form.industry}
              onChange={(event) => setForm({ ...form, industry: event.target.value })}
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
              className="input"
              value={form.segment}
              onChange={(event) => setForm({ ...form, segment: event.target.value })}
              placeholder="Sportswear, Fast Fashion, Outdoor..."
            />
          </div>
          <div>
            <label className="label">Quốc gia / thị trường</label>
            <input
              className="input"
              value={form.country}
              onChange={(event) => setForm({ ...form, country: event.target.value })}
              placeholder="Hoa Kỳ, Đức, Nhật Bản..."
            />
          </div>
          <div>
            <label className="label">Hiện diện tại Việt Nam</label>
            <select
              className="input"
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
              className="input"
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
          <div>
            <label className="label">Giao cho</label>
            <select
              className="input"
              value={form.assignedToId}
              onChange={(event) =>
                setForm({ ...form, assignedToId: event.target.value })
              }
            >
              <option value="">Chưa phân công</option>
              {users.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.fullName} ({item.role === 'ADMIN' ? 'Quản lý' : 'Nhân viên'})
                </option>
              ))}
            </select>
          </div>
          <div className="sm:col-span-2">
            <label className="label">Link cổng nhà cung cấp</label>
            <input
              className="input"
              type="url"
              value={form.supplierPortalUrl}
              onChange={(event) =>
                setForm({ ...form, supplierPortalUrl: event.target.value })
              }
              placeholder="https://brand.com/suppliers"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="label">Nguồn xác nhận</label>
            <input
              className="input"
              type="url"
              value={form.sourceUrl}
              onChange={(event) => setForm({ ...form, sourceUrl: event.target.value })}
              placeholder="https://..."
            />
          </div>
          <div className="sm:col-span-2">
            <label className="label">Ghi chú</label>
            <textarea
              className="input min-h-[80px]"
              value={form.notes}
              onChange={(event) => setForm({ ...form, notes: event.target.value })}
              placeholder="Thông tin nền, tín hiệu mở rộng chuỗi cung ứng..."
            />
          </div>
        </div>
      </form>
    </Modal>
  );
}
