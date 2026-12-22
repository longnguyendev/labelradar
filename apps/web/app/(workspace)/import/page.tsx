'use client';

import { DragEvent, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock3,
  Download,
  FileSpreadsheet,
  FileUp,
  History,
  Loader2,
  RotateCcw,
  Sparkles,
  Upload,
  X,
} from 'lucide-react';
import { api, cn, formatDate, formatMonth, monthOptions } from '@/lib/api';
import { useToast } from '@/components/Toast';
import {
  Badge,
  EmptyState,
  InlineAlert,
  PageHeader,
  ProgressBar,
} from '@/components/ui';

type ImportType = 'BRANDS' | 'FACTORIES' | 'CONTACTS';

interface PreviewRow {
  sourceRow: number;
  status: 'new' | 'duplicate' | 'update' | 'error';
  messages: string[];
  data: Record<string, any>;
}

interface PreviewResult {
  id: string;
  type: ImportType;
  month: string;
  summary: { total: number; new: number; duplicate: number; update: number; error: number };
  rows: PreviewRow[];
}

interface ImportBatch {
  id: string;
  type: ImportType;
  month: string;
  fileName?: string | null;
  status: string;
  summary: Record<string, number>;
  rowCount: number;
  createdAt: string;
  committedAt?: string | null;
  createdBy?: { id: string; fullName: string };
}

const TYPE_LABELS: Record<ImportType, string> = {
  BRANDS: 'Thương hiệu',
  FACTORIES: 'Nhà máy',
  CONTACTS: 'Đầu mối',
};

const STATUS_META: Record<string, { label: string; className: string; icon: any }> = {
  new: { label: 'Mới', className: 'bg-lime-100 text-moss-800', icon: Sparkles },
  duplicate: { label: 'Trùng', className: 'bg-slate-100 text-slate-600', icon: CheckCircle2 },
  update: { label: 'Cập nhật', className: 'bg-amber-50 text-amber-700', icon: RotateCcw },
  error: { label: 'Lỗi', className: 'bg-red-50 text-red-600', icon: AlertCircle },
};

const TEMPLATE_HINT: Record<ImportType, string> = {
  BRANDS:
    'brand_name,brand_slug,industry,segment,country,vn_presence_type,supplier_portal_url,first_seen_month,source_url,priority_track',
  FACTORIES:
    'factory_name,tax_code,province,industrial_park,certifications,label_types_fit,brands_served,source_url',
  CONTACTS:
    'entity_type,entity_slug,contact_name,role_title,email,phone,linkedin_url,contact_source_url,confidence_level,is_verified',
};

const SAMPLES: Record<ImportType, string> = {
  BRANDS: `brand_name,industry,segment,country,vn_presence_type,supplier_portal_url,source_url,priority_track
Nike,footwear,Sportswear,Hoa Kỳ,OEM/ODM Outsourcing,https://www.nike.com/suppliers,https://www.nike.com/suppliers,Direct Vendor Portal
Acme Activewear,apparel,Activewear,Việt Nam,Direct Factory,https://example.com/suppliers,https://example.com/source,Factory-First Pitch`,
  FACTORIES: `factory_name,tax_code,province,industrial_park,certifications,label_types_fit,brands_served,source_url
TKG Taekwang Vina,,Đồng Nai,KCN Nhơn Trạch 3,"BSCI; ISO 9001; LWG","Tem dệt; Tem in nhiệt; Nhãn care",nike;adidas,https://example.com/source
Nhà Máy Mẫu Mới,0312345678,Bình Dương,KCN VSIP II,"WRAP; OEKO-TEX","Tem dệt; Hangtag",acme-activewear,https://example.com/factory`,
  CONTACTS: `entity_type,entity_slug,contact_name,role_title,email,phone,linkedin_url,contact_source_url,confidence_level,is_verified,priority_track
BRAND,acme-activewear,Ví dụ Đầu Mối,Sourcing Manager,contact@example.com,,https://www.linkedin.com/in/example,https://example.com/source,Medium,false,Factory-First Pitch
FACTORY,tkg-taekwang-vina,Phòng Thu Mua,Procurement,,,https://www.linkedin.com/company/example,https://example.com/source,Low,false,Factory-First Pitch`,
};

export default function ImportPage() {
  const { push } = useToast();
  const [type, setType] = useState<ImportType>('BRANDS');
  const [month, setMonth] = useState(monthOptions(1)[0].value);
  const [file, setFile] = useState<File | null>(null);
  const [text, setText] = useState('');
  const [dragging, setDragging] = useState(false);
  const [preview, setPreview] = useState<PreviewResult | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [committing, setCommitting] = useState(false);
  const [history, setHistory] = useState<ImportBatch[]>([]);
  const [historyLoading, setHistoryLoading] = useState(true);
  const inputRef = useRef<HTMLInputElement>(null);

  const loadHistory = async () => {
    setHistoryLoading(true);
    try {
      setHistory(await api<ImportBatch[]>('/imports'));
    } catch {
      // Không chặn thao tác import nếu lịch sử lỗi.
    } finally {
      setHistoryLoading(false);
    }
  };

  useEffect(() => {
    void loadHistory();
  }, []);

  const resetFile = () => {
    setFile(null);
    if (inputRef.current) inputRef.current.value = '';
  };

  const onDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setDragging(false);
    const dropped = event.dataTransfer.files?.[0];
    if (dropped) {
      setFile(dropped);
      setPreview(null);
    }
  };

  const analyze = async () => {
    if (!file && !text.trim()) {
      push({
        kind: 'error',
        title: 'Chưa có dữ liệu',
        message: 'Hãy chọn file CSV/Excel hoặc dán danh sách vào ô văn bản.',
      });
      return;
    }
    setAnalyzing(true);
    try {
      const form = new FormData();
      form.set('type', type);
      form.set('month', month);
      if (file) form.set('file', file);
      if (text.trim()) form.set('text', text);
      const result = await api<PreviewResult>('/imports/preview', {
        method: 'POST',
        body: form,
      });
      setPreview(result);
      push({
        kind: 'success',
        title: 'Đã phân tích xong',
        message: `${result.summary.new} mới · ${result.summary.duplicate} trùng · ${result.summary.update} cần cập nhật · ${result.summary.error} lỗi.`,
      });
      await loadHistory();
    } catch (error) {
      push({
        kind: 'error',
        title: 'Không thể phân tích dữ liệu',
        message: (error as Error).message,
      });
    } finally {
      setAnalyzing(false);
    }
  };

  const commit = async () => {
    if (!preview) return;
    setCommitting(true);
    try {
      const result = await api<{
        success: boolean;
        applied: number;
        failed: number;
      }>(`/imports/${preview.id}/commit`, { method: 'POST' });
      push({
        kind: result.failed > 0 ? 'info' : 'success',
        title: 'Đã ghi dữ liệu vào hệ thống',
        message: `${result.applied} dòng được áp dụng${result.failed ? `, ${result.failed} dòng lỗi` : ''}.`,
      });
      setPreview(null);
      setText('');
      resetFile();
      await loadHistory();
    } catch (error) {
      push({
        kind: 'error',
        title: 'Không thể ghi dữ liệu',
        message: (error as Error).message,
      });
    } finally {
      setCommitting(false);
    }
  };

  const cancelPreview = async () => {
    if (!preview) return;
    try {
      await api(`/imports/${preview.id}/cancel`, { method: 'POST' });
    } catch {
      // ignore
    }
    setPreview(null);
    await loadHistory();
  };

  const renderCell = (row: PreviewRow) => {
    const data = row.data;
    if (type === 'BRANDS') {
      return (
        <div>
          <p className="text-[12.5px] font-semibold text-ink-900">
            {data.name || '—'}
          </p>
          <p className="mt-0.5 font-mono text-[10px] text-slate-400">{data.slug || '—'}</p>
        </div>
      );
    }
    if (type === 'FACTORIES') {
      return (
        <div>
          <p className="text-[12.5px] font-semibold text-ink-900">
            {data.name || '—'}
          </p>
          <p className="mt-0.5 text-[10px] text-slate-400">
            {data.province || '—'}
            {data.taxCode ? ` · MST ${data.taxCode}` : ' · Chưa có MST'}
          </p>
        </div>
      );
    }
    return (
      <div>
        <p className="text-[12.5px] font-semibold text-ink-900">
          {data.fullName || '—'}
        </p>
        <p className="mt-0.5 truncate text-[10px] text-slate-400">
          {data.role || 'Chưa có chức vụ'}
          {data.email ? ` · ${data.email}` : ''}
        </p>
      </div>
    );
  };

  return (
    <div className="animate-enter">
      <PageHeader
        eyebrow="Import & Monthly Diffing"
        title="Nhập liệu & so khớp"
        description="Tải file CSV/Excel hoặc dán danh sách từ agent. Hệ thống chuẩn hóa slug, tax_code, báo rõ dòng mới / trùng / cần cập nhật trước khi ghi."
        actions={
          <a
            href={`/api/imports/template?type=${type}`}
            className="btn-secondary"
          >
            <Download size={15} />
            Tải file mẫu {TYPE_LABELS[type].toLowerCase()}
          </a>
        }
      />

      <div className="mb-5 flex flex-wrap items-center gap-2 rounded-2xl border border-slate-200/80 bg-white px-4 py-3 text-[11px] font-medium text-slate-400 shadow-card">
        {[
          ['1', 'Dán / tải dữ liệu'],
          ['2', 'Xem diff'],
          ['3', 'Ghi vào hệ thống'],
        ].map(([step, label], index) => (
          <span key={step} className="flex items-center gap-2">
            {index > 0 && <span className="mx-1 text-slate-200">→</span>}
            <span
              className={cn(
                'flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-bold',
                preview && step === '3'
                  ? 'bg-moss-600 text-white'
                  : preview
                    ? 'bg-lime-300 text-ink-950'
                    : step === '1'
                      ? 'bg-ink-900 text-white'
                      : 'bg-slate-100 text-slate-400',
              )}
            >
              {step}
            </span>
            <span className={cn(step === '1' || preview ? 'text-slate-600' : '')}>
              {label}
            </span>
          </span>
        ))}
      </div>

      <div className="grid gap-5 xl:grid-cols-[1.55fr_0.85fr]">
        <div className="space-y-5">
          <div className="card-pad">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-[15px] font-bold tracking-[-0.01em] text-ink-900">
                  Nguồn dữ liệu
                </h2>
                <p className="mt-1 text-xs text-slate-400">
                  Chọn loại dữ liệu và kỳ báo cáo trước khi phân tích.
                </p>
              </div>
              <div className="flex rounded-xl bg-slate-100 p-1">
                {(Object.keys(TYPE_LABELS) as ImportType[]).map((item) => (
                  <button
                    key={item}
                    type="button"
                    onClick={() => {
                      setType(item);
                      setPreview(null);
                      resetFile();
                      setText('');
                    }}
                    className={cn(
                      'rounded-lg px-3.5 py-2 text-[11.5px] font-semibold transition',
                      type === item
                        ? 'bg-white text-ink-900 shadow-sm'
                        : 'text-slate-400 hover:text-slate-600',
                    )}
                  >
                    {TYPE_LABELS[item]}
                  </button>
                ))}
              </div>
            </div>

            <div className="mb-4 grid gap-3 sm:grid-cols-2">
              <div>
                <label className="label">Kỳ báo cáo (run_month)</label>
                <select
                  className="input !py-2.5"
                  value={month}
                  onChange={(event) => setMonth(event.target.value)}
                >
                  {monthOptions().map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="label">Định dạng hỗ trợ</label>
                <div className="flex h-[42px] items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-[11.5px] text-slate-500">
                  CSV · Excel (.xlsx/.xls) · Markdown table
                </div>
              </div>
            </div>

            <div
              onDragOver={(event) => {
                event.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={onDrop}
              className={cn(
                'relative flex flex-col items-center justify-center rounded-2xl border-2 border-dashed px-5 py-8 text-center transition',
                dragging
                  ? 'border-moss-500 bg-moss-50'
                  : file
                    ? 'border-moss-300 bg-moss-50/60'
                    : 'border-slate-200 bg-slate-50/60 hover:border-slate-300',
              )}
            >
              <input
                ref={inputRef}
                type="file"
                accept=".csv,.xlsx,.xls,.txt"
                className="hidden"
                onChange={(event) => {
                  const selected = event.target.files?.[0];
                  if (selected) {
                    setFile(selected);
                    setPreview(null);
                  }
                }}
              />
              {file ? (
                <>
                  <span className="mb-3 flex h-11 w-11 items-center justify-center rounded-2xl bg-white text-moss-700 shadow-sm">
                    <FileSpreadsheet size={21} />
                  </span>
                  <p className="text-[13px] font-semibold text-ink-900">{file.name}</p>
                  <p className="mt-1 text-[11px] text-slate-500">
                    {(file.size / 1024).toFixed(1)} KB ·{' '}
                    {file.name.toLowerCase().endsWith('.xlsx')
                      ? 'Excel workbook'
                      : 'Tệp phân tách'}
                  </p>
                  <div className="mt-3 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => inputRef.current?.click()}
                      className="text-[11px] font-semibold text-moss-700 hover:underline"
                    >
                      Chọn file khác
                    </button>
                    <span className="text-slate-300">·</span>
                    <button
                      type="button"
                      onClick={resetFile}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-400 hover:text-red-500"
                    >
                      <X size={11} /> Bỏ file
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <span className="mb-3 flex h-11 w-11 items-center justify-center rounded-2xl bg-white text-slate-500 shadow-sm">
                    <Upload size={20} />
                  </span>
                  <p className="text-[13px] font-semibold text-ink-900">
                    Kéo thả file vào đây hoặc{' '}
                    <button
                      type="button"
                      onClick={() => inputRef.current?.click()}
                      className="text-moss-700 underline decoration-moss-300 underline-offset-2"
                    >
                      chọn từ máy
                    </button>
                  </p>
                  <p className="mt-1 text-[11px] text-slate-400">
                    Tối đa 2.000 dòng mỗi lần · dòng tiêu đề nằm ở dòng đầu tiên
                  </p>
                </>
              )}
            </div>

            <div className="my-4 flex items-center gap-3">
              <span className="h-px flex-1 bg-slate-100" />
              <span className="text-[10px] font-semibold uppercase tracking-[0.15em] text-slate-300">
                hoặc dán danh sách
              </span>
              <span className="h-px flex-1 bg-slate-100" />
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <label className="label !mb-0">Dán CSV / TSV / bảng Markdown</label>
                <button
                  type="button"
                  onClick={() => {
                    setText(SAMPLES[type]);
                    resetFile();
                    setPreview(null);
                  }}
                  className="inline-flex items-center gap-1 text-[10.5px] font-semibold text-moss-700 hover:underline"
                >
                  <Sparkles size={11} /> Điền ví dụ
                </button>
              </div>
              <textarea
                value={text}
                onChange={(event) => {
                  setText(event.target.value);
                  setPreview(null);
                }}
                className="input min-h-[160px] resize-y font-mono !text-[11px] leading-relaxed"
                placeholder={`${TEMPLATE_HINT[type]}\n...`}
                spellCheck={false}
              />
              <p className="mt-1.5 text-[10.5px] leading-relaxed text-slate-400">
                Hỗ trợ header tiếng Việt không dấu (tên thương hiệu, mã số thuế, tỉnh...).
                Nếu có cả file và văn bản, hệ thống ưu tiên file.
              </p>
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setText('');
                  resetFile();
                  setPreview(null);
                }}
                className="btn-secondary"
                disabled={!file && !text && !preview}
              >
                Xóa nội dung
              </button>
              <button
                type="button"
                onClick={analyze}
                disabled={analyzing || (!file && !text.trim())}
                className="btn-primary"
              >
                {analyzing ? (
                  <Loader2 size={15} className="animate-spin" />
                ) : (
                  <FileUp size={15} />
                )}
                {analyzing ? 'Đang phân tích...' : 'Phân tích & so khớp'}
              </button>
            </div>
          </div>

          {preview && (
            <div className="card overflow-hidden">
              <div className="border-b border-slate-100 px-5 py-5 sm:px-6">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="text-[15px] font-bold tracking-[-0.01em] text-ink-900">
                      Kết quả so khớp
                    </h2>
                    <p className="mt-1 text-xs text-slate-400">
                      {TYPE_LABELS[preview.type]} · {formatMonth(preview.month)} ·{' '}
                      {preview.summary.total} dòng
                    </p>
                  </div>
                  <Badge className="bg-sky-50 text-sky-700">
                    Chưa ghi vào hệ thống
                  </Badge>
                </div>
                <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-5">
                  {(
                    [
                      { label: 'Tổng', value: preview.summary.total, cls: 'bg-slate-50 text-ink-900' },
                      { label: 'Mới', value: preview.summary.new, cls: 'bg-lime-50 text-moss-800' },
                      { label: 'Trùng', value: preview.summary.duplicate, cls: 'bg-slate-50 text-slate-600' },
                      { label: 'Cập nhật', value: preview.summary.update, cls: 'bg-amber-50 text-amber-700' },
                      { label: 'Lỗi', value: preview.summary.error, cls: 'bg-red-50 text-red-600' },
                    ] as { label: string; value: number; cls: string }[]
                  ).map(({ label, value, cls }) => (
                    <div key={label} className={cn('rounded-xl px-3 py-2.5', cls)}>
                      <p className="text-[10px] font-semibold uppercase tracking-wider opacity-60">
                        {label}
                      </p>
                      <p className="mt-0.5 text-lg font-bold leading-none tabular-nums">
                        {value}
                      </p>
                    </div>
                  ))}
                </div>
                <div className="mt-4">
                  <ProgressBar
                    value={
                      preview.summary.total
                        ? ((preview.summary.new + preview.summary.update) /
                            preview.summary.total) *
                          100
                        : 0
                    }
                    barClassName="bg-moss-600"
                  />
                  <p className="mt-1.5 text-[10.5px] text-slate-400">
                    {preview.summary.new + preview.summary.update} dòng sẽ được ghi{' '}
                    {preview.summary.duplicate > 0 &&
                      `· ${preview.summary.duplicate} dòng trùng được giữ nguyên (riêng thương hiệu vẫn cập nhật last_verified_month)`}
                    {preview.summary.error > 0 &&
                      ` · ${preview.summary.error} dòng lỗi sẽ bị bỏ qua`}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 bg-slate-50/60 px-5 py-3 sm:px-6">
                <p className="text-[11px] text-slate-500">
                  Kiểm tra kỹ các dòng <strong>Cập nhật</strong> trước khi ghi.
                </p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={cancelPreview}
                    className="btn-secondary !py-2 !text-[12px]"
                  >
                    Hủy lượt này
                  </button>
                  <button
                    type="button"
                    onClick={commit}
                    disabled={
                      committing ||
                      preview.summary.new + preview.summary.update + preview.summary.duplicate ===
                        0
                    }
                    className="btn-primary !py-2 !text-[12px]"
                  >
                    {committing ? (
                      <Loader2 size={14} className="animate-spin" />
                    ) : (
                      <CheckCircle2 size={14} />
                    )}
                    {committing
                      ? 'Đang ghi...'
                      : `Ghi ${preview.summary.new + preview.summary.update} dòng mới/cập nhật`}
                  </button>
                </div>
              </div>

              <div className="max-h-[520px] overflow-auto">
                <table className="w-full min-w-[720px] text-left">
                  <thead className="table-head sticky top-0 z-10">
                    <tr>
                      <th className="w-16">Dòng</th>
                      <th className="w-28">Kết quả</th>
                      <th>Dữ liệu chuẩn hóa</th>
                      <th>Ghi chú</th>
                    </tr>
                  </thead>
                  <tbody>
                    {preview.rows.map((row) => {
                      const meta = STATUS_META[row.status];
                      const Icon = meta.icon;
                      return (
                        <tr key={row.sourceRow} className="table-row">
                          <td className="font-mono text-[11px] text-slate-400">
                            #{row.sourceRow}
                          </td>
                          <td>
                            <Badge className={meta.className}>
                              <Icon size={10} />
                              {meta.label}
                            </Badge>
                          </td>
                          <td>{renderCell(row)}</td>
                          <td>
                            <div className="space-y-1">
                              {row.messages.length ? (
                                row.messages.map((message, index) => (
                                  <p
                                    key={index}
                                    className={cn(
                                      'text-[10.5px] leading-relaxed',
                                      row.status === 'error'
                                        ? 'text-red-600'
                                        : 'text-slate-500',
                                    )}
                                  >
                                    {message}
                                  </p>
                                ))
                              ) : (
                                <span className="text-[10.5px] text-slate-300">—</span>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        <div className="space-y-5">
          <div className="card-pad">
            <div className="mb-3 flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-lime-100 text-moss-800">
                <Sparkles size={15} />
              </span>
              <h2 className="text-[13.5px] font-bold text-ink-900">Quy tắc so khớp</h2>
            </div>
            <ul className="space-y-3 text-[11.5px] leading-relaxed text-slate-500">
              <li className="flex gap-2">
                <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-moss-500" />
                <span>
                  <strong className="font-semibold text-slate-600">Thương hiệu:</strong>{' '}
                  slug được chuẩn hóa, bỏ hậu tố pháp lý (AG, Group, Vietnam, Co., Ltd...).
                  Trùng slug → cập nhật, không tạo mới.
                </span>
              </li>
              <li className="flex gap-2">
                <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-moss-500" />
                <span>
                  <strong className="font-semibold text-slate-600">first_seen_month</strong>{' '}
                  của thương hiệu cũ không bao giờ bị ghi đè. Dòng mới lấy kỳ báo cáo đang chọn.
                </span>
              </li>
              <li className="flex gap-2">
                <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-moss-500" />
                <span>
                  <strong className="font-semibold text-slate-600">Nhà máy:</strong> so khớp
                  theo mã số thuế trước, sau đó theo slug tên pháp nhân. Cột brands_served tạo
                  liên kết N–N, bỏ qua thương hiệu chưa tồn tại.
                </span>
              </li>
              <li className="flex gap-2">
                <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-moss-500" />
                <span>
                  <strong className="font-semibold text-slate-600">Đầu mối:</strong> so khớp
                  theo email, LinkedIn hoặc tên + đối tượng. Không tự bịa email.
                </span>
              </li>
            </ul>
            <InlineAlert tone="warning" className="mt-4 !text-[11px]">
              Số thương hiệu mới được đếm theo <code>first_seen_month</code>. Không xóa thương
              hiệu vắng mặt trong kỳ — giữ lại để kiểm chứng ở kỳ sau.
            </InlineAlert>
          </div>

          <div className="card overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
              <div className="flex items-center gap-2">
                <History size={15} className="text-slate-400" />
                <h2 className="text-[13.5px] font-bold text-ink-900">Lịch sử import</h2>
              </div>
              {history.length > 0 && (
                <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-500">
                  {history.length}
                </span>
              )}
            </div>
            {historyLoading ? (
              <div className="flex items-center justify-center gap-2 py-8 text-xs text-slate-400">
                <Loader2 size={14} className="animate-spin" /> Đang tải...
              </div>
            ) : history.length === 0 ? (
              <EmptyState
                icon={<FileUp size={19} />}
                title="Chưa có lượt import nào"
                description="Lượt phân tích đầu tiên sẽ xuất hiện tại đây."
              />
            ) : (
              <div className="max-h-[420px] divide-y divide-slate-100 overflow-y-auto">
                {history.map((batch) => {
                  const committed = batch.status === 'COMMITTED';
                  const cancelled = batch.status === 'CANCELLED';
                  return (
                    <div key={batch.id} className="px-5 py-3.5">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-[12px] font-semibold text-ink-900">
                            {TYPE_LABELS[batch.type] || batch.type}
                            <span className="ml-2 font-normal text-slate-400">
                              {formatMonth(batch.month)}
                            </span>
                          </p>
                          <p className="mt-0.5 truncate text-[10.5px] text-slate-400">
                            {batch.fileName || 'Dữ liệu dán'} · {batch.rowCount} dòng ·{' '}
                            {batch.createdBy?.fullName || '—'}
                          </p>
                        </div>
                        <span
                          className={cn(
                            'shrink-0 rounded-full px-2 py-0.5 text-[9.5px] font-semibold',
                            committed
                              ? 'bg-moss-100 text-moss-800'
                              : cancelled
                                ? 'bg-slate-100 text-slate-500'
                                : 'bg-amber-50 text-amber-700',
                          )}
                        >
                          {committed ? 'Đã ghi' : cancelled ? 'Đã hủy' : 'Chờ xử lý'}
                        </span>
                      </div>
                      <div className="mt-2 flex items-center gap-3 text-[10px] text-slate-400">
                        <span className="text-moss-700">
                          +{batch.summary?.new ?? 0} mới
                        </span>
                        <span>↻ {batch.summary?.update ?? 0} cập nhật</span>
                        <span>= {batch.summary?.duplicate ?? 0} trùng</span>
                        {(batch.summary?.error ?? 0) > 0 && (
                          <span className="text-red-500">! {batch.summary.error} lỗi</span>
                        )}
                        <span className="ml-auto inline-flex items-center gap-1">
                          <Clock3 size={9} /> {formatDate(batch.createdAt)}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-slate-200/70 bg-white/60 p-4 text-[11px] leading-relaxed text-slate-400">
            <p className="mb-1 font-semibold text-slate-600">Mẹo từ agent</p>
            Dán trực tiếp bảng Markdown hoặc CSV do agent tạo. Cột nào không nhận diện được sẽ
            được bỏ qua an toàn; dòng thiếu tên hoặc khóa bắt buộc sẽ báo lỗi và không ghi.
          </div>
        </div>
      </div>
    </div>
  );
}
