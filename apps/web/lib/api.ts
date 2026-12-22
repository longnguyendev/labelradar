export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

export async function api<T = any>(
  path: string,
  options: RequestInit & { json?: unknown } = {},
): Promise<T> {
  const { json, headers, ...rest } = options;
  const isForm = typeof FormData !== 'undefined' && rest.body instanceof FormData;
  const url = path.startsWith('/api') ? path : `/api${path}`;
  const response = await fetch(url, {
    credentials: 'include',
    ...rest,
    headers: {
      ...(json !== undefined && !isForm ? { 'Content-Type': 'application/json' } : {}),
      ...(headers || {}),
    },
    body:
      json !== undefined
        ? JSON.stringify(json)
        : rest.body,
  });
  let data: any = null;
  const text = await response.text();
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = text;
  }
  if (!response.ok) {
    if (
      response.status === 401 &&
      typeof window !== 'undefined' &&
      window.location.pathname !== '/login'
    ) {
      window.location.href = '/login';
    }
    const message = Array.isArray(data?.message)
      ? data.message.join(' ')
      : data?.message || `Yêu cầu thất bại (${response.status})`;
    throw new ApiError(message, response.status);
  }
  return data as T;
}

export function cn(...classes: (string | false | null | undefined)[]) {
  return classes.filter(Boolean).join(' ');
}

export function formatDate(value?: string | Date | null, withTime = false) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    ...(withTime ? { hour: '2-digit', minute: '2-digit' } : {}),
  }).format(date);
}

export function formatMonth(month?: string | null) {
  if (!month) return '—';
  const [year, mon] = month.split('-');
  return `Tháng ${Number(mon)}/${year}`;
}

export function monthOptions(count = 18) {
  const options: { value: string; label: string }[] = [];
  const now = new Date();
  for (let index = 0; index < count; index += 1) {
    const date = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - index, 1));
    const value = date.toISOString().slice(0, 7);
    options.push({ value, label: formatMonth(value) });
  }
  return options;
}

export function currentMonthValue() {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Ho_Chi_Minh',
    year: 'numeric',
    month: '2-digit',
  })
    .format(new Date())
    .slice(0, 7);
}

export function initials(name?: string | null) {
  if (!name) return '?';
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(-2)
    .map((part) => part[0])
    .join('')
    .toUpperCase();
}

export function compactNumber(value: number | undefined | null) {
  if (value === null || value === undefined) return '0';
  return new Intl.NumberFormat('vi-VN').format(value);
}
