const LEGAL_SUFFIXES = new Set([
  'ag',
  'inc',
  'incorporated',
  'corp',
  'corporation',
  'group',
  'company',
  'co',
  'ltd',
  'limited',
  'llc',
  'plc',
  'jsc',
  'holdings',
  'holding',
  'vietnam',
  'vn',
]);

export function normalizeText(value: unknown): string {
  return String(value ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

export function slugify(value: unknown, stripSuffixes = true): string {
  let text = normalizeText(value)
    .replace(/&/g, ' and ')
    .replace(/['’"`]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  if (stripSuffixes) {
    const parts = text.split('-').filter(Boolean);
    while (parts.length > 1 && LEGAL_SUFFIXES.has(parts[parts.length - 1])) {
      parts.pop();
    }
    // Common "Brand Vietnam" / "Brand VN" forms
    if (
      parts.length > 1 &&
      (parts[parts.length - 1] === 'vietnam' || parts[parts.length - 1] === 'vn')
    ) {
      parts.pop();
    }
    text = parts.join('-');
  }
  return text;
}

export function normalizeTaxCode(value: unknown): string | null {
  const digits = String(value ?? '').replace(/[^0-9]/g, '');
  return digits.length >= 8 ? digits : null;
}

export function splitList(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value.map((item) => String(item).trim()).filter(Boolean);
  }
  return String(value ?? '')
    .split(/[;,|\n]/)
    .map((item) => item.trim())
    .filter(Boolean)
    .filter((item, index, array) => array.indexOf(item) === index);
}

export function toBool(value: unknown, fallback = false): boolean {
  if (typeof value === 'boolean') return value;
  const text = normalizeText(value);
  if (['true', '1', 'yes', 'y', 'co', 'có', 'x'].includes(text)) return true;
  if (['false', '0', 'no', 'n', 'khong', 'không'].includes(text)) return false;
  return fallback;
}

export function parseDate(value: unknown): Date | null {
  if (!value) return null;
  if (value instanceof Date && !Number.isNaN(value.getTime())) return value;
  const text = String(value).trim();
  if (!text) return null;
  const date = new Date(text);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function currentMonth(now = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Ho_Chi_Minh',
    year: 'numeric',
    month: '2-digit',
  })
    .format(now)
    .slice(0, 7);
}

export function isValidMonth(value: unknown): value is string {
  return typeof value === 'string' && /^\d{4}-(0[1-9]|1[0-2])$/.test(value);
}

export function monthRange(month: string): { start: Date; end: Date } {
  const [year, mon] = month.split('-').map(Number);
  return {
    start: new Date(Date.UTC(year, mon - 1, 1, 0, 0, 0, 0)),
    end: new Date(Date.UTC(year, mon, 1, 0, 0, 0, 0)),
  };
}

export function shiftMonth(month: string, delta: number): string {
  const [year, mon] = month.split('-').map(Number);
  const date = new Date(Date.UTC(year, mon - 1 + delta, 1));
  return date.toISOString().slice(0, 7);
}

export function monthEndDate(month: string): Date {
  const { end } = monthRange(month);
  return new Date(end.getTime() - 1);
}

export function shortMonth(month: string): string {
  return month.slice(5, 7) + '/' + month.slice(2, 4);
}

export function pickString(value: unknown, max = 2000): string | null {
  if (value === null || value === undefined) return null;
  const text = String(value).trim();
  if (!text) return null;
  return text.slice(0, max);
}

export function isHttpUrl(value: unknown): boolean {
  if (!value) return false;
  try {
    const url = new URL(String(value));
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
}

export function csvEscape(value: unknown): string {
  const text =
    value === null || value === undefined
      ? ''
      : value instanceof Date
        ? value.toISOString()
        : String(value);
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}
