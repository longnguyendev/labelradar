import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  BrandStatus,
  Channel,
  ContactConfidence,
  ImportStatus,
  ImportType,
  PriorityTrack,
  VnPresenceType,
} from '@prisma/client';
import { AuthUser } from '../auth/current-user.decorator';
import {
  currentMonth,
  csvEscape,
  isValidMonth,
  normalizeTaxCode,
  parseDate,
  slugify,
  splitList,
  toBool,
} from '../common/utils';
import { DashboardService } from '../dashboard/dashboard.service';
import { DEFAULT_CHECKLIST } from '../partners/partners.service';
import { PrismaService } from '../prisma/prisma.service';
import {
  parseImportSource,
  TEMPLATE_HEADERS,
} from './imports.parser';

type RowStatus = 'new' | 'duplicate' | 'update' | 'error';

interface StoredRow {
  sourceRow: number;
  status: RowStatus;
  messages: string[];
  data: Record<string, any>;
}

function inferIndustry(value: string): 'APPAREL' | 'FOOTWEAR' | 'BOTH' | undefined {
  if (!value) return undefined;
  const normalized = value.toLowerCase();
  if (normalized.includes('footwear') || normalized.includes('giay') || normalized.includes('shoe')) {
    return 'FOOTWEAR';
  }
  if (normalized.includes('both') || normalized.includes('ca hai')) return 'BOTH';
  if (normalized.includes('apparel') || normalized.includes('may') || normalized.includes('fashion')) {
    return 'APPAREL';
  }
  return undefined;
}

function inferPresence(value: string): VnPresenceType | undefined {
  if (!value) return undefined;
  const normalized = value.toLowerCase().replace(/[^a-z0-9]+/g, '_');
  if (normalized.includes('direct') || normalized.includes('truc_tiep')) {
    return 'DIRECT_FACTORY';
  }
  if (normalized.includes('oem') || normalized.includes('odm') || normalized.includes('outsourc')) {
    return 'OEM_ODM_OUTSOURCING';
  }
  if (normalized.includes('sourcing_office') || normalized.includes('van_phong')) {
    return 'SOURCING_OFFICE';
  }
  if (normalized.includes('unverified') || normalized.includes('chua')) return 'UNVERIFIED';
  return undefined;
}

function inferPriority(value: string): PriorityTrack | undefined {
  if (!value) return undefined;
  const normalized = value.toLowerCase().replace(/[^a-z0-9]+/g, '_');
  if (normalized.includes('direct') || normalized.includes('portal')) {
    return 'DIRECT_VENDOR_PORTAL';
  }
  if (normalized.includes('factory') || normalized.includes('pitch')) {
    return 'FACTORY_FIRST_PITCH';
  }
  if (normalized.includes('watch') || normalized.includes('theo_doi')) {
    return 'WATCHLIST';
  }
  return undefined;
}

function inferStatus(value: string): BrandStatus | undefined {
  if (!value) return undefined;
  const normalized = value.toLowerCase().replace(/[^a-z0-9]+/g, '_');
  if (normalized === 'new' || normalized.includes('moi')) return 'NEW';
  if (normalized === 'mapped' || normalized.includes('map')) return 'MAPPED';
  if (normalized === 'contacted' || normalized.includes('da_lien_he')) return 'CONTACTED';
  if (normalized === 'replied' || normalized.includes('phan_hoi')) return 'REPLIED';
  if (normalized === 'rfq' || normalized.includes('co_hoi')) return 'RFQ';
  if (normalized === 'won' || normalized.includes('chot')) return 'WON';
  if (normalized === 'paused' || normalized.includes('tam_dung')) return 'PAUSED';
  return undefined;
}

function inferConfidence(value: string): ContactConfidence | undefined {
  if (!value) return undefined;
  const normalized = value.toLowerCase();
  if (normalized.includes('high') || normalized.includes('cao')) return 'HIGH';
  if (normalized.includes('medium') || normalized.includes('trung')) return 'MEDIUM';
  if (normalized.includes('low') || normalized.includes('thap')) return 'LOW';
  return undefined;
}

function sameValue(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (a === null || a === undefined) return b === null || b === undefined || b === '';
  if (b === null || b === undefined) return a === '';
  if (Array.isArray(a) && Array.isArray(b)) {
    return JSON.stringify(a) === JSON.stringify(b);
  }
  return String(a).trim() === String(b).trim();
}

@Injectable()
export class ImportsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly dashboard: DashboardService,
  ) {}

  async preview(
    type: ImportType,
    rawMonth: string | undefined,
    text: string | undefined,
    file: Express.Multer.File | undefined,
    user: AuthUser,
  ) {
    if (!text?.trim() && !file) {
      throw new BadRequestException('Hãy tải lên file CSV/Excel hoặc dán dữ liệu.');
    }
    const month = isValidMonth(rawMonth) ? rawMonth : currentMonth();
    let parsed;
    try {
      parsed = parseImportSource(type, { text, file });
    } catch {
      throw new BadRequestException(
        'Không đọc được dữ liệu. Kiểm tra định dạng CSV/Excel hoặc dấu phân cách.',
      );
    }
    if (parsed.length === 0) {
      throw new BadRequestException('Không tìm thấy dòng dữ liệu hoặc dòng tiêu đề.');
    }
    if (parsed.length > 2000) {
      throw new BadRequestException('Mỗi lần import tối đa 2.000 dòng.');
    }

    let rows: StoredRow[];
    if (type === 'BRANDS') rows = await this.previewBrands(parsed, month);
    else if (type === 'FACTORIES') rows = await this.previewFactories(parsed);
    else rows = await this.previewContacts(parsed, month);

    const summary = {
      total: rows.length,
      new: rows.filter((row) => row.status === 'new').length,
      duplicate: rows.filter((row) => row.status === 'duplicate').length,
      update: rows.filter((row) => row.status === 'update').length,
      error: rows.filter((row) => row.status === 'error').length,
    };
    const batch = await this.prisma.importBatch.create({
      data: {
        type,
        month,
        fileName: file?.originalname || null,
        status: 'PREVIEWED',
        summary,
        rows: rows as any,
        rowCount: rows.length,
        createdById: user.id,
      },
    });
    return {
      id: batch.id,
      type,
      month,
      summary,
      rows: rows.map((row) => ({
        sourceRow: row.sourceRow,
        status: row.status,
        messages: row.messages,
        data:
          type === 'CONTACTS'
            ? {
                ...row.data,
                brandId: undefined,
                factoryId: undefined,
              }
            : row.data,
      })),
    };
  }

  async list(user: AuthUser) {
    return this.prisma.importBatch.findMany({
      where: user.role === 'ADMIN' ? {} : { createdById: user.id },
      select: {
        id: true,
        type: true,
        month: true,
        fileName: true,
        status: true,
        summary: true,
        rowCount: true,
        createdAt: true,
        committedAt: true,
        createdBy: { select: { id: true, fullName: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 30,
    });
  }

  async get(id: string, user: AuthUser) {
    const batch = await this.prisma.importBatch.findUnique({ where: { id } });
    if (!batch) throw new NotFoundException('Không tìm thấy lượt import.');
    if (user.role !== 'ADMIN' && batch.createdById !== user.id) {
      throw new ForbiddenException('Bạn không có quyền xem lượt import này.');
    }
    return {
      ...batch,
      rows: (batch.rows as any[]).map((row) => ({
        ...row,
        data:
          batch.type === 'CONTACTS'
            ? { ...row.data, brandId: undefined, factoryId: undefined }
            : row.data,
      })),
    };
  }

  async commit(id: string, user: AuthUser) {
    const batch = await this.prisma.importBatch.findUnique({ where: { id } });
    if (!batch) throw new NotFoundException('Không tìm thấy lượt import.');
    if (user.role !== 'ADMIN' && batch.createdById !== user.id) {
      throw new ForbiddenException('Bạn không có quyền commit lượt import này.');
    }
    if (batch.status !== 'PREVIEWED') {
      throw new BadRequestException('Lượt import này đã được xử lý.');
    }
    const rows = batch.rows as unknown as StoredRow[];
    let applied = 0;
    let failed = 0;
    for (const row of rows) {
      if (row.status === 'error') {
        failed += 1;
        continue;
      }
      try {
        if (batch.type === 'BRANDS') {
          await this.applyBrand(row, batch.month);
        } else if (batch.type === 'FACTORIES') {
          await this.applyFactory(row);
        } else {
          await this.applyContact(row, batch.month);
        }
        applied += 1;
      } catch (error) {
        failed += 1;
        row.status = 'error';
        row.messages = [
          ...(row.messages || []),
          `Không thể ghi: ${(error as Error).message?.slice(0, 180)}`,
        ];
      }
    }
    await this.prisma.importBatch.update({
      where: { id },
      data: {
        status: 'COMMITTED',
        committedAt: new Date(),
        rows: rows as any,
        summary: { ...(batch.summary as object), applied, failed },
      },
    });
    await this.dashboard.captureSnapshot(batch.month).catch(() => undefined);
    return {
      success: true,
      applied,
      failed,
      summary: { ...(batch.summary as object), applied, failed },
    };
  }

  async cancel(id: string, user: AuthUser) {
    const batch = await this.prisma.importBatch.findUnique({ where: { id } });
    if (!batch) throw new NotFoundException('Không tìm thấy lượt import.');
    if (user.role !== 'ADMIN' && batch.createdById !== user.id) {
      throw new ForbiddenException('Bạn không có quyền hủy lượt import này.');
    }
    if (batch.status !== 'PREVIEWED') {
      throw new BadRequestException('Lượt import này đã được xử lý.');
    }
    await this.prisma.importBatch.update({
      where: { id },
      data: { status: 'CANCELLED' },
    });
    return { success: true };
  }

  template(type: ImportType) {
    const examples: Record<ImportType, string[][]> = {
      BRANDS: [
        [
          'Ví dụ Brand',
          'vi-du-brand',
          'apparel',
          'Sportswear',
          'Hoa Kỳ',
          'OEM/ODM Outsourcing',
          'https://example.com/suppliers',
          currentMonth(),
          'https://example.com/source',
          'Factory-First Pitch',
          '',
          'Dữ liệu mẫu - hãy xóa trước khi import thật',
        ],
      ],
      FACTORIES: [
        [
          'Ví dụ Nhà máy',
          '',
          'Đồng Nai',
          'KCN Ví dụ',
          'BSCI; OEKO-TEX',
          'Tem dệt; Care label',
          'vi-du-brand',
          'https://example.com/source',
          '',
        ],
      ],
      CONTACTS: [
        [
          'BRAND',
          'vi-du-brand',
          'Ví dụ Đầu mối',
          'Sourcing Manager',
          '',
          '',
          '',
          'https://example.com/source',
          'Medium',
          'false',
          'Factory-First Pitch',
        ],
      ],
    };
    const headers = TEMPLATE_HEADERS[type];
    return '\uFEFF' + [headers, ...examples[type]].map((row) => row.map(csvEscape).join(',')).join('\r\n');
  }

  private async previewBrands(parsed: any[], month: string): Promise<StoredRow[]> {
    const [brands, users] = await Promise.all([
      this.prisma.brand.findMany({
        select: {
          id: true,
          slug: true,
          name: true,
          industry: true,
          segment: true,
          country: true,
          vnPresenceType: true,
          supplierPortalUrl: true,
          sourceUrl: true,
          firstSeenMonth: true,
          priorityTrack: true,
          status: true,
          assignedToId: true,
          notes: true,
        },
      }),
      this.prisma.user.findMany({ select: { id: true, email: true, fullName: true } }),
    ]);
    const bySlug = new Map(brands.map((brand) => [brand.slug, brand]));
    const rows: StoredRow[] = [];

    for (const parsedRow of parsed) {
      const v = parsedRow.values;
      const messages: string[] = [];
      const name = v.brand_name?.trim();
      if (!name) {
        rows.push({
          sourceRow: parsedRow.sourceRow,
          status: 'error',
          messages: ['Thiếu tên thương hiệu (brand_name).'],
          data: {},
        });
        continue;
      }
      const slug = slugify(v.brand_slug || name);
      if (!slug) {
        rows.push({
          sourceRow: parsedRow.sourceRow,
          status: 'error',
          messages: ['Không thể tạo slug hợp lệ.'],
          data: { name },
        });
        continue;
      }
      const existing = bySlug.get(slug);
      const industry = inferIndustry(v.industry || '') || inferIndustry(v.segment || '');
      const presence = inferPresence(v.vn_presence_type || '');
      const priority = inferPriority(v.priority_track || '');
      const status = inferStatus(v.status || '');
      const assignedUser = v.assigned_to
        ? users.find(
            (item) =>
              item.email.toLowerCase() === v.assigned_to.toLowerCase() ||
              item.fullName.toLowerCase() === v.assigned_to.toLowerCase(),
          )
        : undefined;
      if (v.assigned_to && !assignedUser) {
        messages.push(`Không tìm thấy nhân sự "${v.assigned_to}" — để trống phân công.`);
      }
      const sourceMonth = isValidMonth(v.first_seen_month)
        ? v.first_seen_month
        : month;
      const data: Record<string, any> = {
        name,
        slug,
        industry,
        segment: v.segment?.trim() || undefined,
        country: v.country?.trim() || undefined,
        vnPresenceType: presence,
        supplierPortalUrl: v.supplier_portal_url?.trim() || undefined,
        sourceUrl: v.source_url?.trim() || undefined,
        priorityTrack: priority,
        status,
        assignedToId: assignedUser?.id,
        notes: v.notes?.trim() || undefined,
        firstSeenMonth: existing ? existing.firstSeenMonth : sourceMonth,
        lastVerifiedMonth: month,
      };

      if (!existing) {
        rows.push({
          sourceRow: parsedRow.sourceRow,
          status: 'new',
          messages,
          data: {
            ...data,
            slug,
            industry: industry || 'APPAREL',
            vnPresenceType: presence || 'UNVERIFIED',
            priorityTrack: priority || 'WATCHLIST',
            status: 'NEW',
            firstSeenMonth: sourceMonth,
            isNewThisMonth: sourceMonth === month,
          },
        });
        continue;
      }

      const changes: string[] = [];
      const checks: [keyof typeof existing, any, string][] = [
        ['industry', industry, 'Ngành'],
        ['segment', v.segment || undefined, 'Phân khúc'],
        ['country', v.country || undefined, 'Quốc gia'],
        ['vnPresenceType', presence, 'Hình thức tại VN'],
        ['supplierPortalUrl', v.supplier_portal_url || undefined, 'Link portal'],
        ['sourceUrl', v.source_url || undefined, 'Nguồn'],
        ['priorityTrack', priority, 'Nhóm ưu tiên'],
        ['status', status, 'Trạng thái'],
        ['assignedToId', assignedUser?.id, 'Người phụ trách'],
        ['notes', v.notes || undefined, 'Ghi chú'],
      ];
      for (const [field, incoming, label] of checks) {
        if (incoming !== undefined && !sameValue(existing[field], incoming)) {
          changes.push(label);
          data[field] = incoming;
        }
      }
      const cleanData = Object.fromEntries(
        Object.entries(data).filter(([, value]) => value !== undefined),
      );
      rows.push({
        sourceRow: parsedRow.sourceRow,
        status: changes.length > 0 ? 'update' : 'duplicate',
        messages: changes.length
          ? [`Cập nhật: ${changes.join(', ')}.`]
          : ['Thương hiệu đã tồn tại, không có trường thay đổi.'],
        data: cleanData,
      });
    }
    return rows;
  }

  private async previewFactories(parsed: any[]): Promise<StoredRow[]> {
    const [factories, brands, links] = await Promise.all([
      this.prisma.factory.findMany({
        select: {
          id: true,
          slug: true,
          taxCode: true,
          name: true,
          province: true,
          industrialPark: true,
          certifications: true,
          labelTypesFit: true,
          sourceUrl: true,
          notes: true,
        },
      }),
      this.prisma.brand.findMany({ select: { id: true, slug: true, name: true } }),
      this.prisma.brandFactory.findMany({ select: { brandId: true, factoryId: true } }),
    ]);
    const bySlug = new Map(factories.map((factory) => [factory.slug, factory]));
    const byTax = new Map(
      factories.filter((factory) => factory.taxCode).map((factory) => [factory.taxCode!, factory]),
    );
    const brandByKey = new Map<string, { id: string; slug: string; name: string }>();
    for (const brand of brands) {
      brandByKey.set(brand.slug, brand);
      brandByKey.set(brand.name.toLowerCase(), brand);
    }
    const rows: StoredRow[] = [];

    for (const parsedRow of parsed) {
      const v = parsedRow.values;
      const messages: string[] = [];
      const name = v.factory_name?.trim();
      if (!name) {
        rows.push({
          sourceRow: parsedRow.sourceRow,
          status: 'error',
          messages: ['Thiếu tên nhà máy (factory_name).'],
          data: {},
        });
        continue;
      }
      const taxCode = normalizeTaxCode(v.tax_code);
      const slug = slugify(v.factory_slug || name);
      if (!slug) {
        rows.push({
          sourceRow: parsedRow.sourceRow,
          status: 'error',
          messages: ['Không thể tạo slug nhà máy.'],
          data: { name },
        });
        continue;
      }
      const existing = (taxCode && byTax.get(taxCode)) || bySlug.get(slug);
      const certifications = v.certifications ? splitList(v.certifications) : undefined;
      const labelTypesFit = v.label_types_fit ? splitList(v.label_types_fit) : undefined;
      const brandTokens = v.brands_served ? splitList(v.brands_served) : [];
      const brandIds: string[] = [];
      for (const token of brandTokens) {
        const brand = brandByKey.get(token.toLowerCase()) || brandByKey.get(slugify(token));
        if (!brand) {
          messages.push(`Không tìm thấy thương hiệu "${token}" để liên kết — bỏ qua.`);
          continue;
        }
        if (!brandIds.includes(brand.id)) brandIds.push(brand.id);
      }
      if (!existing) {
        if (!v.province?.trim()) {
          rows.push({
            sourceRow: parsedRow.sourceRow,
            status: 'error',
            messages: ['Nhà máy mới cần có province.'],
            data: { name, taxCode, province: v.province },
          });
          continue;
        }
        rows.push({
          sourceRow: parsedRow.sourceRow,
          status: 'new',
          messages,
          data: {
            name,
            slug,
            taxCode,
            province: v.province.trim(),
            industrialPark: v.industrial_park?.trim() || undefined,
            certifications: certifications || [],
            labelTypesFit: labelTypesFit || [],
            sourceUrl: v.source_url?.trim() || undefined,
            notes: v.notes?.trim() || undefined,
            brandIds,
          },
        });
        continue;
      }

      const changes: string[] = [];
      const data: Record<string, any> = {
        id: existing.id,
        name,
        slug,
        taxCode,
        province: v.province?.trim() || existing.province,
        lastVerifiedMonth: undefined,
      };
      const checks: [keyof typeof existing, any, string][] = [
        ['name', name, 'Tên'],
        ['province', v.province || undefined, 'Tỉnh/thành'],
        ['industrialPark', v.industrial_park || undefined, 'Khu công nghiệp'],
        ['certifications', certifications, 'Chứng chỉ'],
        ['labelTypesFit', labelTypesFit, 'Loại tem phù hợp'],
        ['sourceUrl', v.source_url || undefined, 'Nguồn'],
        ['notes', v.notes || undefined, 'Ghi chú'],
      ];
      for (const [field, incoming, label] of checks) {
        if (incoming !== undefined && !sameValue(existing[field], incoming)) {
          changes.push(label);
          data[field] = incoming;
        }
      }
      const currentLinks = new Set(
        links.filter((link) => link.factoryId === existing.id).map((link) => link.brandId),
      );
      const addedLinks = brandIds.filter((id) => !currentLinks.has(id));
      if (addedLinks.length) changes.push(`Liên kết thương hiệu (+${addedLinks.length})`);
      data.brandIds = brandIds;
      rows.push({
        sourceRow: parsedRow.sourceRow,
        status: changes.length ? 'update' : 'duplicate',
        messages: changes.length
          ? [`Cập nhật: ${changes.join(', ')}.`, ...messages]
          : ['Nhà máy đã tồn tại, không có trường thay đổi.', ...messages],
        data,
      });
    }
    return rows;
  }

  private async previewContacts(parsed: any[], month: string): Promise<StoredRow[]> {
    const [brands, factories, users] = await Promise.all([
      this.prisma.brand.findMany({ select: { id: true, slug: true, name: true } }),
      this.prisma.factory.findMany({ select: { id: true, slug: true, name: true } }),
      this.prisma.user.findMany({ select: { id: true, email: true, fullName: true } }),
    ]);
    const brandByKey = new Map<string, any>();
    const factoryByKey = new Map<string, any>();
    for (const brand of brands) {
      brandByKey.set(brand.slug, brand);
      brandByKey.set(brand.name.toLowerCase(), brand);
    }
    for (const factory of factories) {
      factoryByKey.set(factory.slug, factory);
      factoryByKey.set(factory.name.toLowerCase(), factory);
    }
    const rows: StoredRow[] = [];

    for (const parsedRow of parsed) {
      const v = parsedRow.values;
      const fullName = v.contact_name?.trim();
      if (!fullName) {
        rows.push({
          sourceRow: parsedRow.sourceRow,
          status: 'error',
          messages: ['Thiếu tên đầu mối (contact_name).'],
          data: {},
        });
        continue;
      }
      const messages: string[] = [];
      const entityType = (v.entity_type || '').toLowerCase();
      const token = v.entity_slug?.trim();
      let brand: any;
      let factory: any;
      if (token) {
        if (entityType.includes('factory') || entityType.includes('nha_may')) {
          factory = factoryByKey.get(token.toLowerCase()) || factoryByKey.get(slugify(token));
        } else if (entityType.includes('brand') || entityType.includes('thuong_hieu')) {
          brand = brandByKey.get(token.toLowerCase()) || brandByKey.get(slugify(token));
        } else {
          brand = brandByKey.get(token.toLowerCase()) || brandByKey.get(slugify(token));
          factory = brand
            ? undefined
            : factoryByKey.get(token.toLowerCase()) || factoryByKey.get(slugify(token));
        }
      }
      if (!brand && !factory) {
        rows.push({
          sourceRow: parsedRow.sourceRow,
          status: 'error',
          messages: [
            token
              ? `Không tìm thấy ${entityType || 'thương hiệu/nhà máy'} với mã "${token}".`
              : 'Thiếu entity_slug (thương hiệu hoặc nhà máy).',
          ],
          data: { fullName },
        });
        continue;
      }
      const confidence = inferConfidence(v.confidence_level || '') || undefined;
      const track = inferPriority(v.priority_track || '') || undefined;
      const email = v.email?.trim().toLowerCase() || null;
      const linkedinUrl = v.linkedin_url?.trim() || null;
      const phone = v.phone?.trim() || null;
      const role = v.role_title?.trim() || null;
      const sourceUrl = v.contact_source_url?.trim() || v.source_url?.trim() || null;
      const isVerified = v.is_verified ? toBool(v.is_verified, false) : undefined;

      const existing = await this.prisma.contact.findFirst({
        where: {
          AND: [
            { brandId: brand?.id || null },
            { factoryId: factory?.id || null },
            email
              ? { email }
              : linkedinUrl
                ? { linkedinUrl }
                : { fullName: { equals: fullName, mode: 'insensitive' } },
          ],
        },
      });
      const data: Record<string, any> = {
        fullName,
        brandId: brand?.id || null,
        factoryId: factory?.id || null,
        role,
        email,
        phone,
        linkedinUrl,
        sourceUrl,
        confidence,
        isVerified,
        track,
        verifiedDate:
          isVerified === true
            ? new Date().toISOString()
            : isVerified === false
              ? null
              : undefined,
      };
      if (!existing) {
        rows.push({
          sourceRow: parsedRow.sourceRow,
          status: 'new',
          messages,
          data: {
            ...data,
            confidence: confidence || 'LOW',
            isVerified: isVerified || false,
            track: track || 'WATCHLIST',
          },
        });
        continue;
      }
      const checks: [string, unknown, unknown][] = [
        ['role', role, existing.role],
        ['email', email, existing.email],
        ['phone', phone, existing.phone],
        ['linkedinUrl', linkedinUrl, existing.linkedinUrl],
        ['sourceUrl', sourceUrl, existing.sourceUrl],
        ['confidence', confidence, existing.confidence],
        ['isVerified', isVerified, existing.isVerified],
        ['track', track, existing.track],
      ];
      const changedLabels: string[] = [];
      for (const [key, incoming, current] of checks) {
        if (incoming !== undefined && incoming !== null && !sameValue(incoming, current)) {
          changedLabels.push(key);
        }
      }
      rows.push({
        sourceRow: parsedRow.sourceRow,
        status: changedLabels.length ? 'update' : 'duplicate',
        messages: changedLabels.length
          ? [`Cập nhật: ${changedLabels.join(', ')}.`, ...messages]
          : ['Đầu mối đã tồn tại, không có trường thay đổi.'],
        data: {
          ...Object.fromEntries(
            Object.entries(data).filter(([, value]) => value !== undefined),
          ),
          existingId: existing.id,
        },
      });
    }
    return rows;
  }

  private async applyBrand(row: StoredRow, month: string) {
    const data = row.data;
    const existing = await this.prisma.brand.findUnique({ where: { slug: data.slug } });
    if (!existing) {
      if (row.status !== 'new') return;
      const created = await this.prisma.brand.create({
        data: {
          slug: data.slug,
          name: data.name,
          industry: data.industry || 'APPAREL',
          segment: data.segment || null,
          country: data.country || null,
          vnPresenceType: data.vnPresenceType || 'UNVERIFIED',
          supplierPortalUrl: data.supplierPortalUrl || null,
          firstSeenMonth: data.firstSeenMonth || month,
          lastVerifiedMonth: month,
          sourceUrl: data.sourceUrl || null,
          priorityTrack: data.priorityTrack || 'WATCHLIST',
          status: data.status || 'NEW',
          assignedToId: data.assignedToId || null,
          notes: data.notes || null,
          isNewThisMonth: (data.firstSeenMonth || month) === month,
        },
      });
      if (created.supplierPortalUrl) {
        await this.prisma.partnerPortal.create({
          data: {
            brandId: created.id,
            portalUrl: created.supplierPortalUrl,
            checklist: DEFAULT_CHECKLIST,
          },
        });
      }
      return;
    }
    if (row.status === 'duplicate') {
      await this.prisma.brand.update({
        where: { id: existing.id },
        data: { lastVerifiedMonth: month },
      });
      return;
    }
    const update: Record<string, any> = {};
    for (const key of [
      'industry',
      'segment',
      'country',
      'vnPresenceType',
      'supplierPortalUrl',
      'sourceUrl',
      'priorityTrack',
      'status',
      'assignedToId',
      'notes',
    ]) {
      if (data[key] !== undefined) update[key] = data[key];
    }
    update.lastVerifiedMonth = month;
    await this.prisma.brand.update({ where: { id: existing.id }, data: update });
    if (data.supplierPortalUrl) {
      await this.prisma.partnerPortal.upsert({
        where: { brandId: existing.id },
        create: {
          brandId: existing.id,
          portalUrl: data.supplierPortalUrl,
          checklist: DEFAULT_CHECKLIST,
        },
        update: { portalUrl: data.supplierPortalUrl },
      });
    }
  }

  private async applyFactory(row: StoredRow) {
    const data = row.data;
    const existingById = data.id
      ? await this.prisma.factory.findUnique({ where: { id: data.id } })
      : null;
    const existing =
      existingById ||
      (data.taxCode
        ? await this.prisma.factory.findUnique({ where: { taxCode: data.taxCode } })
        : null) ||
      (data.slug
        ? await this.prisma.factory.findUnique({ where: { slug: data.slug } })
        : null);
    let factoryId: string;
    if (!existing) {
      if (row.status !== 'new') return;
      const created = await this.prisma.factory.create({
        data: {
          slug: data.slug,
          taxCode: data.taxCode || null,
          name: data.name,
          province: data.province,
          industrialPark: data.industrialPark || null,
          certifications: data.certifications || [],
          labelTypesFit: data.labelTypesFit || [],
          sourceUrl: data.sourceUrl || null,
          notes: data.notes || null,
        },
      });
      factoryId = created.id;
    } else {
      factoryId = existing.id;
      if (row.status !== 'duplicate') {
        const update: Record<string, any> = {};
        for (const key of [
          'name',
          'province',
          'industrialPark',
          'certifications',
          'labelTypesFit',
          'sourceUrl',
          'notes',
        ]) {
          if (data[key] !== undefined) update[key] = data[key];
        }
        if (data.taxCode && !existing.taxCode) update.taxCode = data.taxCode;
        await this.prisma.factory.update({ where: { id: factoryId }, data: update });
      }
    }
    if (Array.isArray(data.brandIds) && data.brandIds.length) {
      await this.prisma.brandFactory.createMany({
        data: data.brandIds.map((brandId: string) => ({
          brandId,
          factoryId,
          relationshipSourceUrl: data.sourceUrl || null,
        })),
        skipDuplicates: true,
      });
    }
  }

  private async applyContact(row: StoredRow, month: string) {
    const data = row.data;
    const existing = data.existingId
      ? await this.prisma.contact.findUnique({ where: { id: data.existingId } })
      : null;
    if (!existing) {
      if (row.status !== 'new') return;
      await this.prisma.contact.create({
        data: {
          brandId: data.brandId || null,
          factoryId: data.factoryId || null,
          fullName: data.fullName,
          role: data.role || null,
          email: data.email || null,
          phone: data.phone || null,
          linkedinUrl: data.linkedinUrl || null,
          sourceUrl: data.sourceUrl || null,
          confidence: data.confidence || 'LOW',
          isVerified: Boolean(data.isVerified),
          track: data.track || 'WATCHLIST',
          verifiedDate: data.verifiedDate ? new Date(data.verifiedDate) : null,
        },
      });
      return;
    }
    if (row.status === 'duplicate') return;
    const update: Record<string, any> = {};
    for (const key of [
      'role',
      'email',
      'phone',
      'linkedinUrl',
      'sourceUrl',
      'confidence',
      'isVerified',
      'track',
    ]) {
      if (data[key] !== undefined) update[key] = data[key];
    }
    if (data.isVerified === true) update.verifiedDate = new Date();
    if (data.isVerified === false) update.verifiedDate = null;
    await this.prisma.contact.update({ where: { id: existing.id }, data: update });
  }
}
