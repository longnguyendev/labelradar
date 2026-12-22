import { parse as parseCsv } from 'csv-parse/sync';
import * as XLSX from 'xlsx';
import { ImportType } from '@prisma/client';
import { normalizeText } from '../common/utils';

const COMMON_ALIASES: Record<string, string[]> = {
  source_url: ['source_url', 'source', 'nguon', 'link_nguon', 'url_nguon'],
  priority_track: ['priority_track', 'outreach_track', 'track', 'nhom_uu_tien'],
  status: ['status', 'trang_thai'],
  notes: ['notes', 'note', 'ghi_chu', 'ghichu'],
};

const TYPE_ALIASES: Record<ImportType, Record<string, string[]>> = {
  BRANDS: {
    brand_name: ['brand_name', 'name', 'brand', 'ten_thuong_hieu', 'thuong_hieu', 'ten'],
    brand_slug: ['brand_slug', 'slug', 'ma_thuong_hieu'],
    industry: ['industry', 'category', 'nganh', 'nhom_nganh', 'linh_vuc'],
    segment: ['segment', 'phan_khuc'],
    country: ['country', 'quoc_gia', 'thi_truong'],
    vn_presence_type: ['vn_presence_type', 'vn_presence', 'presence', 'hinh_thuc_tai_vn', 'hinh_thuc'],
    supplier_portal_url: [
      'supplier_portal_url',
      'portal_url',
      'supplier_portal',
      'vendor_portal_url',
      'supplier_portal',
      'portal',
      'link_portal',
    ],
    first_seen_month: ['first_seen_month', 'ky', 'month', 'run_month'],
    last_verified_month: ['last_verified_month'],
    assigned_to: ['assigned_to', 'assignee', 'phu_trach', 'assigned_email', 'email_phu_trach'],
    ...COMMON_ALIASES,
  },
  FACTORIES: {
    factory_name: [
      'factory_name',
      'name',
      'factory',
      'ten_nha_may',
      'nha_may',
      'ten_phap_nhan',
      'ten',
    ],
    factory_slug: ['factory_slug', 'slug', 'ma_nha_may'],
    tax_code: ['tax_code', 'mst', 'ma_so_thue', 'ma_so_doanh_nghiep'],
    province: ['province', 'tinh', 'thanh_pho', 'tinh_thanh', 'dia_ban'],
    industrial_park: ['industrial_park', 'kcn', 'khu_cong_nghiep', 'cum_cong_nghiep'],
    certifications: ['certifications', 'certificates', 'chung_chi', 'chung_nhan'],
    label_types_fit: [
      'label_types_fit',
      'label_types',
      'label_opportunity',
      'loai_tem',
      'loai_tem_phu_hop',
    ],
    brands_served: ['brands_served', 'brands', 'brand_slugs', 'thuong_hieu', 'khach_hang'],
    ...COMMON_ALIASES,
  },
  CONTACTS: {
    contact_name: [
      'contact_name',
      'full_name',
      'name',
      'contact',
      'ho_ten',
      'ten_lien_he',
      'dau_moi',
      'ten',
    ],
    role_title: ['role_title', 'role', 'chuc_vu', 'vi_tri'],
    email: ['email', 'contact_email', 'mail', 'thu_dien_tu'],
    phone: ['phone', 'dien_thoai', 'so_dien_thoai', 'sdt'],
    linkedin_url: ['linkedin_url', 'linkedin', 'linkedin_profile'],
    contact_source_url: ['contact_source_url', 'source_url', 'source', 'nguon', 'link_nguon'],
    confidence_level: ['confidence_level', 'confidence', 'do_tin_cay'],
    is_verified: ['is_verified', 'verified', 'da_xac_minh'],
    entity_type: ['entity_type', 'loai_doi_tuong', 'doi_tuong'],
    entity_slug: ['entity_slug', 'slug_doi_tuong', 'brand_slug', 'factory_slug', 'brand', 'factory'],
    ...COMMON_ALIASES,
  },
};

export function normalizeHeader(value: unknown): string {
  return normalizeText(value)
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
}

export function canonicalHeader(
  header: unknown,
  type: ImportType,
): string | null {
  const normalized = normalizeHeader(header);
  if (!normalized) return null;
  for (const [canonical, aliases] of Object.entries(TYPE_ALIASES[type])) {
    if (aliases.includes(normalized)) return canonical;
  }
  return null;
}

function markdownTableToRows(text: string): string[][] {
  const lines = text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.startsWith('|'));
  const rows: string[][] = [];
  for (const line of lines) {
    const cells = line
      .replace(/^\|/, '')
      .replace(/\|$/, '')
      .split('|')
      .map((cell) => cell.trim());
    if (cells.every((cell) => /^:?-{2,}:?$/.test(cell))) continue;
    rows.push(cells);
  }
  return rows;
}

function delimitedToRows(text: string): string[][] {
  const trimmed = text.replace(/^\uFEFF/, '').trim();
  if (!trimmed) return [];
  if (trimmed.split(/\r?\n/).some((line) => line.trim().startsWith('|'))) {
    return markdownTableToRows(trimmed);
  }
  const lines = trimmed.split(/\r?\n/).slice(0, 20);
  const count = (char: string) =>
    lines.reduce((sum, line) => sum + (line.split(char).length - 1), 0);
  const delimiter = count('\t') > 0 ? '\t' : count(';') > count(',') ? ';' : ',';
  return parseCsv(trimmed, {
    delimiter,
    bom: true,
    skip_empty_lines: true,
    relax_column_count: true,
    relax_quotes: true,
    trim: true,
  }) as string[][];
}

export interface ParsedImportRow {
  sourceRow: number;
  values: Record<string, string>;
}

export function parseImportSource(
  type: ImportType,
  options: { text?: string; file?: { originalname: string; buffer: Buffer } },
): ParsedImportRow[] {
  let matrix: unknown[][] = [];
  const fileName = options.file?.originalname?.toLowerCase() || '';
  if (options.file) {
    if (fileName.endsWith('.xlsx') || fileName.endsWith('.xls')) {
      const workbook = XLSX.read(options.file.buffer, { type: 'buffer' });
      const sheet = workbook.Sheets[workbook.SheetNames[0]];
      if (!sheet) return [];
      matrix = XLSX.utils.sheet_to_json(sheet, {
        header: 1,
        defval: '',
        raw: false,
      }) as unknown[][];
    } else {
      matrix = delimitedToRows(options.file.buffer.toString('utf8'));
    }
  } else if (options.text) {
    matrix = delimitedToRows(options.text);
  }

  if (!matrix.length) return [];
  const headers = (matrix[0] as unknown[]).map((value) => canonicalHeader(value, type));
  const rows: ParsedImportRow[] = [];
  for (let index = 1; index < matrix.length; index += 1) {
    const source = matrix[index] as unknown[];
    if (!source || source.every((cell) => String(cell ?? '').trim() === '')) continue;
    const values: Record<string, string> = {};
    headers.forEach((header, column) => {
      if (!header) return;
      const raw = source[column];
      values[header] =
        raw instanceof Date
          ? raw.toISOString().slice(0, 10)
          : String(raw ?? '').trim();
    });
    rows.push({ sourceRow: index + 1, values });
  }
  return rows;
}

export const TEMPLATE_HEADERS: Record<ImportType, string[]> = {
  BRANDS: [
    'brand_name',
    'brand_slug',
    'industry',
    'segment',
    'country',
    'vn_presence_type',
    'supplier_portal_url',
    'first_seen_month',
    'source_url',
    'priority_track',
    'assigned_to',
    'notes',
  ],
  FACTORIES: [
    'factory_name',
    'tax_code',
    'province',
    'industrial_park',
    'certifications',
    'label_types_fit',
    'brands_served',
    'source_url',
    'notes',
  ],
  CONTACTS: [
    'entity_type',
    'entity_slug',
    'contact_name',
    'role_title',
    'email',
    'phone',
    'linkedin_url',
    'contact_source_url',
    'confidence_level',
    'is_verified',
    'priority_track',
  ],
};
