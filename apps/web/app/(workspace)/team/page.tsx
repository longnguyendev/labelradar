'use client';

import { FormEvent, useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  KeyRound,
  Lock,
  Pencil,
  ShieldCheck,
  UserPlus,
  Users,
} from 'lucide-react';
import { api, cn, formatDate } from '@/lib/api';
import { ROLE_LABELS } from '@/lib/labels';
import { UserOption } from '@/lib/types';
import { useAuth } from '@/components/AuthProvider';
import { useToast } from '@/components/Toast';
import {
  Avatar,
  Badge,
  EmptyState,
  InlineAlert,
  Loader,
  Modal,
  PageHeader,
} from '@/components/ui';

const emptyForm = {
  email: '',
  fullName: '',
  role: 'EXECUTIVE',
  password: '',
  isActive: true,
};

export default function TeamPage() {
  const { user, isAdmin } = useAuth();
  const { push } = useToast();
  const [items, setItems] = useState<UserOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<UserOption | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    if (!isAdmin) return;
    setLoading(true);
    try {
      setItems(await api<UserOption[]>('/users'));
    } catch (err) {
      push({
        kind: 'error',
        title: 'Không tải được danh sách nhân sự',
        message: (err as Error).message,
      });
    } finally {
      setLoading(false);
    }
  }, [isAdmin, push]);

  useEffect(() => {
    void load();
  }, [load]);

  const openCreate = () => {
    setEditing(null);
    setForm(emptyForm);
    setError('');
    setModalOpen(true);
  };

  const openEdit = (member: UserOption) => {
    setEditing(member);
    setForm({
      email: member.email,
      fullName: member.fullName,
      role: member.role,
      password: '',
      isActive: member.isActive !== false,
    });
    setError('');
    setModalOpen(true);
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      if (editing) {
        const payload: Record<string, unknown> = {
          fullName: form.fullName,
          role: form.role,
          isActive: form.isActive,
        };
        if (form.password.trim()) payload.password = form.password;
        await api(`/users/${editing.id}`, { method: 'PATCH', json: payload });
        push({ kind: 'success', title: 'Đã cập nhật tài khoản' });
      } else {
        await api('/users', {
          method: 'POST',
          json: {
            email: form.email,
            fullName: form.fullName,
            role: form.role,
            password: form.password,
          },
        });
        push({
          kind: 'success',
          title: 'Đã tạo tài khoản',
          message: `${form.fullName} có thể đăng nhập bằng mật khẩu vừa đặt.`,
        });
      }
      setModalOpen(false);
      await load();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const stats = useMemo(
    () => ({
      total: items.length,
      active: items.filter((item) => item.isActive !== false).length,
      admins: items.filter((item) => item.role === 'ADMIN').length,
      executives: items.filter((item) => item.role === 'EXECUTIVE').length,
    }),
    [items],
  );

  if (!isAdmin) {
    return (
      <div className="card">
        <EmptyState
          icon={<Lock size={21} />}
          title="Trang này dành cho quản lý"
          description="Chỉ quản trị viên được tạo tài khoản và thay đổi phân quyền."
          action={
            <Link href="/" className="btn-primary">
              Về Tổng quan
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className="animate-enter">
      <PageHeader
        eyebrow="Tài khoản & phân quyền"
        title="Đội ngũ"
        description="Quản lý tài khoản Marketing, phân vai trò quản lý / nhân viên, giao việc và vô hiệu hóa khi cần."
        actions={
          <button type="button" onClick={openCreate} className="btn-primary">
            <UserPlus size={16} />
            Thêm nhân sự
          </button>
        }
      />

      <div className="mb-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: 'Tổng tài khoản', value: stats.total, icon: Users },
          { label: 'Đang hoạt động', value: stats.active, icon: ShieldCheck },
          { label: 'Quản lý', value: stats.admins, icon: Lock },
          { label: 'Nhân viên', value: stats.executives, icon: Users },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <div key={item.label} className="card flex items-center gap-3 p-4">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-moss-50 text-moss-700">
                <Icon size={17} />
              </span>
              <div>
                <p className="text-[11px] font-medium text-slate-400">{item.label}</p>
                <p className="mt-0.5 text-xl font-bold leading-none tabular-nums text-ink-900">
                  {item.value}
                </p>
              </div>
            </div>
          );
        })}
      </div>

      <InlineAlert tone="info" className="mb-4">
        Quản lý có toàn quyền: giao việc, duyệt lead ưu tiên, sửa/xóa dữ liệu gốc, quản lý
        tài khoản và xuất báo cáo. Nhân viên chỉ được cập nhật trạng thái, ghi log, bổ sung
        thông tin thị trường và tạo bản ghi mới; không được xóa hoặc sửa trường gốc.
      </InlineAlert>

      <div className="card overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4 sm:px-6">
          <h2 className="text-[13px] font-bold text-ink-900">Thành viên không gian làm việc</h2>
          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-500">
            {items.length}
          </span>
        </div>
        {loading && items.length === 0 ? (
          <Loader />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-left">
              <thead className="table-head">
                <tr>
                  <th>Thành viên</th>
                  <th>Vai trò</th>
                  <th>Trạng thái</th>
                  <th className="!text-right">Thương hiệu được giao</th>
                  <th className="!text-right">Hoạt động</th>
                  <th>Ngày tạo</th>
                  <th aria-label="Sửa" />
                </tr>
              </thead>
              <tbody>
                {items.map((member) => (
                  <tr key={member.id} className="table-row">
                    <td>
                      <div className="flex items-center gap-3">
                        <Avatar name={member.fullName} size="md" />
                        <div>
                          <div className="flex items-center gap-2">
                            <p className="text-[12.5px] font-semibold text-ink-900">
                              {member.fullName}
                            </p>
                            {member.id === user?.id && (
                              <span className="rounded-md bg-lime-100 px-1.5 py-0.5 text-[9px] font-bold text-moss-800">
                                BẠN
                              </span>
                            )}
                          </div>
                          <p className="text-[10.5px] text-slate-400">{member.email}</p>
                        </div>
                      </div>
                    </td>
                    <td>
                      <Badge
                        className={
                          member.role === 'ADMIN'
                            ? 'bg-ink-900 text-lime-300'
                            : 'bg-slate-100 text-slate-600'
                        }
                      >
                        {ROLE_LABELS[member.role]}
                      </Badge>
                    </td>
                    <td>
                      <span
                        className={cn(
                          'inline-flex items-center gap-1.5 text-[11.5px] font-medium',
                          member.isActive !== false ? 'text-moss-700' : 'text-slate-400',
                        )}
                      >
                        <span
                          className={cn(
                            'h-1.5 w-1.5 rounded-full',
                            member.isActive !== false ? 'bg-moss-500' : 'bg-slate-300',
                          )}
                        />
                        {member.isActive !== false ? 'Đang hoạt động' : 'Đã khóa'}
                      </span>
                    </td>
                    <td className="!text-right tabular-nums text-slate-600">
                      {member._count?.assignedBrands ?? 0}
                    </td>
                    <td className="!text-right tabular-nums text-slate-600">
                      {member._count?.activities ?? 0}
                    </td>
                    <td className="text-[11.5px] text-slate-400">
                      {formatDate(member.createdAt)}
                    </td>
                    <td>
                      <button
                        type="button"
                        onClick={() => openEdit(member)}
                        className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-ink-900"
                        aria-label={`Sửa ${member.fullName}`}
                      >
                        <Pencil size={14} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Chỉnh sửa tài khoản' : 'Thêm nhân sự'}
        description={
          editing
            ? 'Thay đổi vai trò, trạng thái hoạt động hoặc đặt lại mật khẩu.'
            : 'Tài khoản mới có thể đăng nhập ngay bằng email và mật khẩu này.'
        }
        width="max-w-lg"
        footer={
          <>
            <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">
              Hủy
            </button>
            <button
              type="submit"
              form="team-form"
              disabled={submitting}
              className="btn-primary"
            >
              {submitting ? 'Đang lưu...' : editing ? 'Lưu thay đổi' : 'Tạo tài khoản'}
            </button>
          </>
        }
      >
        <form id="team-form" onSubmit={submit} className="space-y-4">
          {error && <InlineAlert tone="danger">{error}</InlineAlert>}
          <div>
            <label className="label">Họ tên *</label>
            <input
              required
              className="input"
              value={form.fullName}
              onChange={(event) => setForm({ ...form, fullName: event.target.value })}
              placeholder="Nguyễn Văn A"
            />
          </div>
          <div>
            <label className="label">Email công việc *</label>
            <input
              required
              type="email"
              disabled={Boolean(editing)}
              className="input disabled:bg-slate-50 disabled:text-slate-400"
              value={form.email}
              onChange={(event) => setForm({ ...form, email: event.target.value })}
              placeholder="ten@congty.vn"
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label">Vai trò</label>
              <select
                className="input"
                value={form.role}
                onChange={(event) => setForm({ ...form, role: event.target.value })}
              >
                <option value="EXECUTIVE">Nhân viên Marketing / B2B Sales</option>
                <option value="ADMIN">Quản lý / Trưởng phòng</option>
              </select>
            </div>
            <div>
              <label className="label">
                {editing ? 'Mật khẩu mới (để trống nếu không đổi)' : 'Mật khẩu *'}
              </label>
              <input
                type="password"
                required={!editing}
                minLength={8}
                className="input"
                value={form.password}
                onChange={(event) => setForm({ ...form, password: event.target.value })}
                placeholder="Ít nhất 8 ký tự"
              />
            </div>
          </div>
          {editing && (
            <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 text-[12.5px] font-medium text-slate-600">
              <input
                type="checkbox"
                checked={form.isActive}
                onChange={(event) => setForm({ ...form, isActive: event.target.checked })}
                className="h-4 w-4 rounded border-slate-300 accent-moss-600"
              />
              Tài khoản đang hoạt động
              <span className="ml-auto text-[10.5px] font-normal text-slate-400">
                Bỏ chọn để khóa đăng nhập
              </span>
            </label>
          )}
          <p className="flex gap-2 rounded-xl bg-slate-50 px-3.5 py-3 text-[11px] leading-relaxed text-slate-400">
            <KeyRound size={13} className="mt-0.5 shrink-0" />
            Hệ thống cần ít nhất một quản trị viên đang hoạt động. Bạn không thể tự khóa hoặc
            tự hạ quyền tài khoản của mình.
          </p>
        </form>
      </Modal>
    </div>
  );
}
