import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  BrandStatus,
  Channel,
  Prisma,
  TargetType,
} from '@prisma/client';
import {
  currentMonth,
  isValidMonth,
  parseDate,
  pickString,
  slugify,
} from '../common/utils';
import { AuthUser } from '../auth/current-user.decorator';
import { PrismaService } from '../prisma/prisma.service';
import { DEFAULT_CHECKLIST } from '../partners/partners.service';
import {
  AssignBrandDto,
  CreateActivityDto,
  CreateBrandDto,
  UpdateBrandDto,
} from './brands.dto';

const brandInclude = {
  assignedTo: { select: { id: true, fullName: true, email: true } },
  portal: true,
  _count: { select: { factories: true, contacts: true } },
} satisfies Prisma.BrandInclude;

const ADMIN_ONLY_FIELDS: (keyof UpdateBrandDto)[] = [
  'slug',
  'name',
  'firstSeenMonth' as keyof UpdateBrandDto,
  'assignedToId',
];

@Injectable()
export class BrandsService {
  constructor(private readonly prisma: PrismaService) {}

  async list(query: Record<string, string | undefined>) {
    const page = Math.max(1, Number(query.page || 1));
    const limit = Math.min(100, Math.max(1, Number(query.limit || 20)));
    const where: Prisma.BrandWhereInput = {};

    if (query.month && isValidMonth(query.month)) {
      where.firstSeenMonth = query.month;
    }
    if (query.status) where.status = query.status as BrandStatus;
    if (query.priorityTrack) where.priorityTrack = query.priorityTrack as any;
    if (query.assignedTo) where.assignedToId = query.assignedTo;
    if (query.industry) where.industry = query.industry as any;
    if (query.search) {
      const search = query.search.trim();
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { slug: { contains: search, mode: 'insensitive' } },
        { segment: { contains: search, mode: 'insensitive' } },
        { country: { contains: search, mode: 'insensitive' } },
      ];
    }

    const [items, total] = await this.prisma.$transaction([
      this.prisma.brand.findMany({
        where,
        include: brandInclude,
        orderBy: [{ firstSeenMonth: 'desc' }, { name: 'asc' }],
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.brand.count({ where }),
    ]);
    return { items, total, page, limit, totalPages: Math.ceil(total / limit) };
  }

  async meta() {
    const [allBrands, users] = await this.prisma.$transaction([
      this.prisma.brand.findMany({
        select: { firstSeenMonth: true, status: true },
      }),
      this.prisma.user.findMany({
        where: { isActive: true },
        select: { id: true, fullName: true, email: true, role: true },
        orderBy: { fullName: 'asc' },
      }),
    ]);
    const monthCounts = new Map<string, number>();
    const statusCounts = new Map<string, number>();
    for (const brand of allBrands) {
      monthCounts.set(
        brand.firstSeenMonth,
        (monthCounts.get(brand.firstSeenMonth) || 0) + 1,
      );
      statusCounts.set(brand.status, (statusCounts.get(brand.status) || 0) + 1);
    }
    return {
      months: Array.from(monthCounts.entries())
        .map(([month, count]) => ({ month, count }))
        .sort((a, b) => b.month.localeCompare(a.month)),
      users,
      statuses: Array.from(statusCounts.entries()).map(([status, count]) => ({
        status,
        count,
      })),
    };
  }

  async get(id: string) {
    const brand = await this.prisma.brand.findUnique({
      where: { id },
      include: {
        assignedTo: { select: { id: true, fullName: true, email: true } },
        portal: true,
        factories: {
          include: { factory: true },
          orderBy: { createdAt: 'desc' },
        },
        contacts: {
          orderBy: [{ confidence: 'asc' }, { createdAt: 'desc' }],
        },
        _count: { select: { factories: true, contacts: true } },
      },
    });
    if (!brand) throw new NotFoundException('Không tìm thấy thương hiệu.');

    const activities = await this.prisma.activity.findMany({
      where: { targetType: TargetType.BRAND, targetId: id },
      include: { user: { select: { id: true, fullName: true } } },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
    return { ...brand, activities };
  }

  async create(dto: CreateBrandDto) {
    const name = dto.name.trim();
    const slug = slugify(dto.slug || name);
    if (!slug) throw new BadRequestException('Không thể tạo slug từ tên thương hiệu.');
    const existing = await this.prisma.brand.findUnique({ where: { slug } });
    if (existing) {
      throw new BadRequestException(
        `Thương hiệu "${existing.name}" đã tồn tại (slug: ${slug}).`,
      );
    }
    if (dto.assignedToId) {
      const user = await this.prisma.user.findUnique({ where: { id: dto.assignedToId } });
      if (!user) throw new BadRequestException('Nhân sự phụ trách không tồn tại.');
    }
    const month = isValidMonth(dto.firstSeenMonth) ? dto.firstSeenMonth : currentMonth();
    const created = await this.prisma.brand.create({
      data: {
        slug,
        name,
        industry: dto.industry || 'APPAREL',
        segment: pickString(dto.segment, 120),
        country: pickString(dto.country, 120),
        vnPresenceType: dto.vnPresenceType || 'UNVERIFIED',
        supplierPortalUrl: pickString(dto.supplierPortalUrl, 500),
        firstSeenMonth: month,
        lastVerifiedMonth: month,
        sourceUrl: pickString(dto.sourceUrl, 500),
        priorityTrack: dto.priorityTrack || 'WATCHLIST',
        status: dto.status || 'NEW',
        assignedToId: dto.assignedToId || null,
        notes: pickString(dto.notes, 4000),
        isNewThisMonth: true,
      },
      include: brandInclude,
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
    return this.get(created.id);
  }

  async update(id: string, dto: UpdateBrandDto, user: AuthUser) {
    const existing = await this.prisma.brand.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Không tìm thấy thương hiệu.');

    if (user.role !== 'ADMIN') {
      const blocked = ADMIN_ONLY_FIELDS.filter(
        (field) => dto[field as keyof UpdateBrandDto] !== undefined,
      );
      if (blocked.length > 0) {
        throw new ForbiddenException(
          'Nhân viên không được sửa tên, slug, kỳ đầu tiên hoặc người phụ trách. Hãy liên hệ quản lý.',
        );
      }
    }

    const data: Prisma.BrandUpdateInput = {};
    if (dto.name !== undefined) data.name = dto.name.trim();
    if (dto.slug !== undefined) {
      const slug = slugify(dto.slug);
      if (!slug) throw new BadRequestException('Slug không hợp lệ.');
      const duplicate = await this.prisma.brand.findFirst({
        where: { slug, NOT: { id } },
      });
      if (duplicate) {
        throw new BadRequestException(`Slug "${slug}" đã được sử dụng.`);
      }
      data.slug = slug;
    }
    if (dto.industry !== undefined) data.industry = dto.industry;
    if (dto.segment !== undefined) data.segment = pickString(dto.segment, 120);
    if (dto.country !== undefined) data.country = pickString(dto.country, 120);
    if (dto.vnPresenceType !== undefined) data.vnPresenceType = dto.vnPresenceType;
    if (dto.supplierPortalUrl !== undefined) {
      data.supplierPortalUrl = pickString(dto.supplierPortalUrl, 500);
    }
    if (dto.sourceUrl !== undefined) data.sourceUrl = pickString(dto.sourceUrl, 500);
    if (dto.priorityTrack !== undefined) data.priorityTrack = dto.priorityTrack;
    if (dto.status !== undefined) data.status = dto.status;
    if (dto.notes !== undefined) data.notes = pickString(dto.notes, 4000);
    if (dto.lastVerifiedMonth !== undefined) {
      data.lastVerifiedMonth = dto.lastVerifiedMonth;
    }
    if (dto.assignedToId !== undefined) {
      if (dto.assignedToId) {
        const assignee = await this.prisma.user.findUnique({
          where: { id: dto.assignedToId },
        });
        if (!assignee) throw new BadRequestException('Nhân sự phụ trách không tồn tại.');
        data.assignedTo = { connect: { id: dto.assignedToId } };
      } else {
        data.assignedTo = { disconnect: true };
      }
    }

    const updated = await this.prisma.brand.update({
      where: { id },
      data,
      include: brandInclude,
    });
    if (dto.supplierPortalUrl) {
      await this.prisma.partnerPortal.upsert({
        where: { brandId: id },
        create: {
          brandId: id,
          portalUrl: dto.supplierPortalUrl,
          checklist: DEFAULT_CHECKLIST,
        },
        update: { portalUrl: dto.supplierPortalUrl },
      });
    }
    return updated;
  }

  async assign(id: string, dto: AssignBrandDto) {
    const existing = await this.prisma.brand.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Không tìm thấy thương hiệu.');
    if (dto.assignedToId) {
      const user = await this.prisma.user.findUnique({ where: { id: dto.assignedToId } });
      if (!user) throw new BadRequestException('Nhân sự phụ trách không tồn tại.');
    }
    return this.prisma.brand.update({
      where: { id },
      data: { assignedToId: dto.assignedToId || null },
      include: brandInclude,
    });
  }

  async setPriorityApproval(id: string, approved: boolean) {
    const existing = await this.prisma.brand.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Không tìm thấy thương hiệu.');
    return this.prisma.brand.update({
      where: { id },
      data: {
        priorityApproved: approved,
        priorityApprovedAt: approved ? new Date() : null,
      },
      include: brandInclude,
    });
  }

  async remove(id: string) {
    const existing = await this.prisma.brand.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Không tìm thấy thương hiệu.');
    await this.prisma.$transaction([
      this.prisma.activity.deleteMany({
        where: { targetType: TargetType.BRAND, targetId: id },
      }),
      this.prisma.brand.delete({ where: { id } }),
    ]);
    return { success: true };
  }

  async addActivity(id: string, dto: CreateActivityDto, user: AuthUser) {
    const brand = await this.prisma.brand.findUnique({ where: { id } });
    if (!brand) throw new NotFoundException('Không tìm thấy thương hiệu.');
    if (
      user.role !== 'ADMIN' &&
      brand.assignedToId &&
      brand.assignedToId !== user.id
    ) {
      throw new ForbiddenException(
        'Thương hiệu này đang do nhân sự khác phụ trách. Bạn chỉ có thể ghi chú trên lead chưa được giao hoặc được giao cho mình.',
      );
    }

    const nextFollowUpDate = dto.nextFollowUpDate
      ? parseDate(dto.nextFollowUpDate)
      : null;
    const activity = await this.prisma.activity.create({
      data: {
        targetType: TargetType.BRAND,
        targetId: id,
        userId: user.id,
        channel: dto.channel as Channel,
        stage: dto.stage,
        note: pickString(dto.note, 4000),
        nextFollowUpDate,
      },
      include: { user: { select: { id: true, fullName: true } } },
    });

    const stage = dto.stage.toUpperCase();
    const statusMap: Record<string, BrandStatus> = {
      CONTACTED: 'CONTACTED',
      REPLIED: 'REPLIED',
      MEETING_BOOKED: 'REPLIED',
      RFQ_SENT: 'RFQ',
      SAMPLE_SENT: 'RFQ',
      WON: 'WON',
      LOST: 'PAUSED',
    };
    const nextStatus = statusMap[stage];
    const rank: Record<BrandStatus, number> = {
      NEW: 0,
      MAPPED: 1,
      CONTACTED: 2,
      REPLIED: 3,
      RFQ: 4,
      WON: 5,
      PAUSED: -1,
    };
    if (nextStatus && rank[nextStatus] > rank[brand.status]) {
      await this.prisma.brand.update({
        where: { id },
        data: { status: nextStatus },
      });
    }
    return activity;
  }

  async removeActivity(brandId: string, activityId: string) {
    const activity = await this.prisma.activity.findFirst({
      where: { id: activityId, targetType: 'BRAND', targetId: brandId },
    });
    if (!activity) throw new NotFoundException('Không tìm thấy hoạt động.');
    await this.prisma.activity.delete({ where: { id: activityId } });
    return { success: true };
  }
}
