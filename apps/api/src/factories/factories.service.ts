import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { FactoryStatus, Prisma } from '@prisma/client';
import {
  normalizeTaxCode,
  pickString,
  slugify,
  splitList,
} from '../common/utils';
import { PrismaService } from '../prisma/prisma.service';
import {
  CreateFactoryDto,
  LinkFactoryBrandDto,
  UpdateFactoryDto,
} from './factories.dto';

const factoryInclude = {
  brands: {
    include: { brand: { select: { id: true, name: true, slug: true, status: true } } },
    orderBy: { createdAt: 'desc' },
  },
  _count: { select: { contacts: true } },
} satisfies Prisma.FactoryInclude;

@Injectable()
export class FactoriesService {
  constructor(private readonly prisma: PrismaService) {}

  async list(query: Record<string, string | undefined>) {
    const page = Math.max(1, Number(query.page || 1));
    const limit = Math.min(100, Math.max(1, Number(query.limit || 20)));
    const where: Prisma.FactoryWhereInput = {};
    if (query.search) {
      const search = query.search.trim();
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { province: { contains: search, mode: 'insensitive' } },
        { taxCode: { contains: search, mode: 'insensitive' } },
        { industrialPark: { contains: search, mode: 'insensitive' } },
      ];
    }
    if (query.province) where.province = query.province;
    if (query.status) where.status = query.status as FactoryStatus;
    if (query.brandId) where.brands = { some: { brandId: query.brandId } };
    if (query.labelType) {
      where.labelTypesFit = { has: query.labelType };
    }

    const [items, total, provinces] = await this.prisma.$transaction([
      this.prisma.factory.findMany({
        where,
        include: factoryInclude,
        orderBy: [{ name: 'asc' }],
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.factory.count({ where }),
      this.prisma.factory.findMany({
        select: { province: true },
        distinct: ['province'],
        orderBy: { province: 'asc' },
      }),
    ]);
    return {
      items,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
      provinces: provinces.map((item) => item.province),
    };
  }

  async get(id: string) {
    const factory = await this.prisma.factory.findUnique({
      where: { id },
      include: {
        brands: { include: { brand: true } },
        contacts: { orderBy: [{ confidence: 'asc' }, { createdAt: 'desc' }] },
      },
    });
    if (!factory) throw new NotFoundException('Không tìm thấy nhà máy.');
    const activities = await this.prisma.activity.findMany({
      where: { targetType: 'FACTORY', targetId: id },
      include: { user: { select: { id: true, fullName: true } } },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
    return { ...factory, activities };
  }

  async create(dto: CreateFactoryDto) {
    const taxCode = normalizeTaxCode(dto.taxCode) || null;
    const slug = slugify(dto.slug || dto.name) || `factory-${Date.now()}`;
    if (taxCode) {
      const byTax = await this.prisma.factory.findUnique({ where: { taxCode } });
      if (byTax) {
        throw new BadRequestException(
          `Mã số thuế ${taxCode} đã thuộc nhà máy "${byTax.name}".`,
        );
      }
    }
    const bySlug = await this.prisma.factory.findUnique({ where: { slug } });
    if (bySlug) {
      throw new BadRequestException(
        `Nhà máy "${bySlug.name}" có vẻ đã tồn tại (slug: ${slug}).`,
      );
    }
    if (dto.brandIds?.length) {
      const found = await this.prisma.brand.count({
        where: { id: { in: dto.brandIds } },
      });
      if (found !== new Set(dto.brandIds).size) {
        throw new BadRequestException('Một số thương hiệu liên kết không tồn tại.');
      }
    }
    const factory = await this.prisma.factory.create({
      data: {
        slug,
        taxCode,
        name: dto.name.trim(),
        province: dto.province.trim(),
        industrialPark: pickString(dto.industrialPark, 200),
        certifications: splitList(dto.certifications),
        labelTypesFit: splitList(dto.labelTypesFit),
        status: dto.status || 'ACTIVE',
        sourceUrl: pickString(dto.sourceUrl, 500),
        notes: pickString(dto.notes, 4000),
        brands: dto.brandIds?.length
          ? {
              createMany: {
                data: dto.brandIds.map((brandId) => ({ brandId })),
                skipDuplicates: true,
              },
            }
          : undefined,
      },
      include: factoryInclude,
    });
    return factory;
  }

  async update(id: string, dto: UpdateFactoryDto) {
    const existing = await this.prisma.factory.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Không tìm thấy nhà máy.');
    const data: Prisma.FactoryUpdateInput = {};
    if (dto.name !== undefined) data.name = dto.name.trim();
    if (dto.province !== undefined) data.province = dto.province.trim();
    if (dto.slug !== undefined) {
      const slug = slugify(dto.slug);
      if (!slug) throw new BadRequestException('Slug không hợp lệ.');
      const duplicate = await this.prisma.factory.findFirst({
        where: { slug, NOT: { id } },
      });
      if (duplicate) throw new BadRequestException('Slug nhà máy đã được sử dụng.');
      data.slug = slug;
    }
    if (dto.taxCode !== undefined) {
      const taxCode = normalizeTaxCode(dto.taxCode);
      if (taxCode) {
        const duplicate = await this.prisma.factory.findFirst({
          where: { taxCode, NOT: { id } },
        });
        if (duplicate) {
          throw new BadRequestException(`Mã số thuế đã thuộc "${duplicate.name}".`);
        }
      }
      data.taxCode = taxCode;
    }
    if (dto.industrialPark !== undefined) {
      data.industrialPark = pickString(dto.industrialPark, 200);
    }
    if (dto.certifications !== undefined) {
      data.certifications = splitList(dto.certifications);
    }
    if (dto.labelTypesFit !== undefined) {
      data.labelTypesFit = splitList(dto.labelTypesFit);
    }
    if (dto.status !== undefined) data.status = dto.status;
    if (dto.sourceUrl !== undefined) data.sourceUrl = pickString(dto.sourceUrl, 500);
    if (dto.notes !== undefined) data.notes = pickString(dto.notes, 4000);
    return this.prisma.factory.update({
      where: { id },
      data,
      include: factoryInclude,
    });
  }

  async remove(id: string) {
    const existing = await this.prisma.factory.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Không tìm thấy nhà máy.');
    await this.prisma.$transaction([
      this.prisma.activity.deleteMany({
        where: { targetType: 'FACTORY', targetId: id },
      }),
      this.prisma.factory.delete({ where: { id } }),
    ]);
    return { success: true };
  }

  async linkBrand(factoryId: string, dto: LinkFactoryBrandDto) {
    const [factory, brand] = await this.prisma.$transaction([
      this.prisma.factory.findUnique({ where: { id: factoryId } }),
      this.prisma.brand.findUnique({ where: { id: dto.brandId } }),
    ]);
    if (!factory) throw new NotFoundException('Không tìm thấy nhà máy.');
    if (!brand) throw new BadRequestException('Không tìm thấy thương hiệu.');
    const existing = await this.prisma.brandFactory.findUnique({
      where: { brandId_factoryId: { brandId: brand.id, factoryId } },
    });
    if (existing) {
      throw new BadRequestException('Nhà máy đã được map với thương hiệu này.');
    }
    return this.prisma.brandFactory.create({
      data: {
        brandId: brand.id,
        factoryId,
        role: dto.role || 'TIER_1',
        relationshipSourceUrl: pickString(dto.relationshipSourceUrl, 500),
        labelOpportunity: pickString(dto.labelOpportunity, 500),
        verifiedAt: dto.verifiedAt ? new Date(dto.verifiedAt) : null,
      },
      include: { brand: true, factory: true },
    });
  }

  async unlinkBrand(factoryId: string, brandId: string) {
    const link = await this.prisma.brandFactory.findUnique({
      where: { brandId_factoryId: { brandId, factoryId } },
    });
    if (!link) throw new NotFoundException('Liên kết không tồn tại.');
    await this.prisma.brandFactory.delete({ where: { id: link.id } });
    return { success: true };
  }

  async createActivity(factoryId: string, dto: {
    channel: string;
    stage: string;
    note?: string;
    nextFollowUpDate?: string | null;
  }, userId: string) {
    const factory = await this.prisma.factory.findUnique({ where: { id: factoryId } });
    if (!factory) throw new NotFoundException('Không tìm thấy nhà máy.');
    return this.prisma.activity.create({
      data: {
        targetType: 'FACTORY',
        targetId: factoryId,
        userId,
        channel: dto.channel as any,
        stage: dto.stage,
        note: pickString(dto.note, 4000),
        nextFollowUpDate: dto.nextFollowUpDate ? new Date(dto.nextFollowUpDate) : null,
      },
      include: { user: { select: { id: true, fullName: true } } },
    });
  }
}
