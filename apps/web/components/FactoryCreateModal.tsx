'use client';

import { FormEvent, useEffect, useState } from 'react';
import { Factory, Plus } from 'lucide-react';
import { api } from '@/lib/api';
import { Brand } from '@/lib/types';
import { useToast } from './Toast';
import { InlineAlert, Modal } from './ui';

const emptyForm = {
  name: '',
  taxCode: '',
  province: '',
  industrialPark: '',
  certifications: '',
  labelTypesFit: '',
  sourceUrl: '',
  notes: '',
};

export function FactoryCreateModal({
  open,
  onClose,
  brands,
  onCreated,
}: {
  open: boolean;
  onClose: () => void;
  brands: Brand[];
  onCreated: () => void;
}) {
  const { push } = useToast();
  const [form, setForm] = useState(emptyForm);
  const [brandIds, setBrandIds] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) {
      setForm(emptyForm);
      setBrandIds([]);
      setError('');
    }
  }, [open]);

  const toggleBrand = (id: string) => {
    setBrandIds((current) =>
      current.includes(id) ? current.filter((item) => item !== id) : [...current, id],
    );
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      await api('/factories', {
        method: 'POST',
        json: {
          name: form.name,
          taxCode: form.taxCode,
          province: form.province,
          industrialPark: form.industrialPark,
          certifications: form.certifications
            .split(/[,;]/)
            .map((item) => item.trim())
            .filter(Boolean),
          labelTypesFit: form.labelTypesFit
            .split(/[,;]/)
            .map((item) => item.trim())
            .filter(Boolean),
          sourceUrl: form.sourceUrl,
          notes: form.notes,
          brandIds,
        },
      });
      push({
        kind: 'success',
        title: 'Đã thêm nhà máy',
        message: 'Bạn có thể tiếp tục map thêm thương hiệu trong hồ sơ nhà máy.',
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
      title="Thêm nhà máy gia công"
      description="Mã số thuế và slug được kiểm tra trùng tự động. Bỏ trống MST nếu chưa xác minh."
      width="max-w-2xl"
      footer={
        <>
          <button type="button" onClick={onClose} className="btn-secondary">
            Hủy
          </button>
          <button
            type="submit"
            form="create-factory-form"
            disabled={submitting}
            className="btn-primary"
          >
            <Plus size={15} />
            {submitting ? 'Đang lưu...' : 'Thêm nhà máy'}
          </button>
        </>
      }
    >
      <form id="create-factory-form" onSubmit={submit} className="space-y-4">
        {error && <InlineAlert tone="danger">{error}</InlineAlert>}
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="label">Tên pháp nhân nhà máy *</label>
            <input
              required
              className="input"
              value={form.name}
              onChange={(event) => setForm({ ...form, name: event.target.value })}
              placeholder="Ví dụ: TKG Taekwang Vina"
            />
          </div>
          <div>
            <label className="label">Mã số thuế</label>
            <input
              className="input font-mono !text-[12px]"
              value={form.taxCode}
              onChange={(event) => setForm({ ...form, taxCode: event.target.value })}
              placeholder="Nếu có"
            />
          </div>
          <div>
            <label className="label">Tỉnh / thành phố *</label>
            <input
              required
              className="input"
              value={form.province}
              onChange={(event) => setForm({ ...form, province: event.target.value })}
              placeholder="Đồng Nai, Bình Dương..."
            />
          </div>
          <div className="sm:col-span-2">
            <label className="label">Khu công nghiệp</label>
            <input
              className="input"
              value={form.industrialPark}
              onChange={(event) =>
                setForm({ ...form, industrialPark: event.target.value })
              }
              placeholder="KCN Nhơn Trạch 3..."
            />
          </div>
          <div>
            <label className="label">Chứng chỉ (phân tách bằng phẩy)</label>
            <input
              className="input"
              value={form.certifications}
              onChange={(event) =>
                setForm({ ...form, certifications: event.target.value })
              }
              placeholder="BSCI, WRAP, OEKO-TEX"
            />
          </div>
          <div>
            <label className="label">Loại tem phù hợp</label>
            <input
              className="input"
              value={form.labelTypesFit}
              onChange={(event) =>
                setForm({ ...form, labelTypesFit: event.target.value })
              }
              placeholder="Tem dệt, Nhãn care, Hangtag"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="label">Nguồn xác nhận</label>
            <input
              type="url"
              className="input"
              value={form.sourceUrl}
              onChange={(event) => setForm({ ...form, sourceUrl: event.target.value })}
              placeholder="https://..."
            />
          </div>
          <div className="sm:col-span-2">
            <label className="label">Ghi chú</label>
            <textarea
              className="input min-h-[78px]"
              value={form.notes}
              onChange={(event) => setForm({ ...form, notes: event.target.value })}
              placeholder="Năng lực sản xuất, thông tin cần kiểm chứng..."
            />
          </div>
        </div>

        <div>
          <div className="mb-2 flex items-center justify-between">
            <label className="label !mb-0">Map với thương hiệu (tùy chọn)</label>
            <span className="text-[10.5px] text-slate-400">
              Đã chọn {brandIds.length}
            </span>
          </div>
          <div className="max-h-44 overflow-y-auto rounded-xl border border-slate-200 bg-slate-50/50 p-2">
            {brands.length === 0 && (
              <p className="px-2 py-3 text-[12px] text-slate-400">
                Chưa có thương hiệu trong hệ thống.
              </p>
            )}
            <div className="flex flex-wrap gap-1.5">
              {brands.map((brand) => {
                const selected = brandIds.includes(brand.id);
                return (
                  <button
                    key={brand.id}
                    type="button"
                    onClick={() => toggleBrand(brand.id)}
                    className={`rounded-lg border px-2.5 py-1.5 text-[11px] font-medium transition ${
                      selected
                        ? 'border-moss-500 bg-moss-100 text-moss-800'
                        : 'border-slate-200 bg-white text-slate-500 hover:border-slate-300'
                    }`}
                  >
                    {selected && <span className="mr-1">✓</span>}
                    {brand.name}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </form>
    </Modal>
  );
}
