import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ContactConfidence, Prisma } from '@prisma/client';
import { AuthUser } from '../auth/current-user.decorator';
import { pickString } from '../common/utils';
import { PrismaService } from '../prisma/prisma.service';
import { CreateContactDto, UpdateContactDto } from './contacts.dto';

const contactInclude = {
  brand: { select: { id: true, name: true, slug: true } },
  factory: { select: { id: true, name: true, province: true } },
} satisfies Prisma.ContactInclude;

@Injectable()
export class ContactsService {
  constructor(private readonly prisma: PrismaService) {}

  async list(query: Record<string, string | undefined>) {
    const page = Math.max(1, Number(query.page || 1));
    const limit = Math.min(100, Math.max(1, Number(query.limit || 25)));
    const where: Prisma.ContactWhereInput = {};
    if (query.search) {
      const search = query.search.trim();
      where.OR = [
        { fullName: { contains: search, mode: 'insensitive' } },
        { role: { contains: search, mode: 'insensitive' } },
        { email: { contains: search, mode: 'insensitive' } },
        { brand: { name: { contains: search, mode: 'insensitive' } } },
        { factory: { name: { contains: search, mode: 'insensitive' } } },
      ];
    }
    if (query.brandId) where.brandId = query.brandId;
    if (query.factoryId) where.factoryId = query.factoryId;
    if (query.confidence) where.confidence = query.confidence as ContactConfidence;
    if (query.verified === 'true') where.isVerified = true;
    if (query.verified === 'false') where.isVerified = false;
    if (query.track) where.track = query.track as any;
    if (query.entity === 'brand') where.brandId = { not: null };
    if (query.entity === 'factory') where.factoryId = { not: null };

    const [items, total, allConfidence, verifiedCount, totalAll] = await this.prisma.$transaction([
      this.prisma.contact.findMany({
        where,
        include: contactInclude,
        orderBy: [{ isVerified: 'desc' }, { createdAt: 'desc' }],
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.contact.count({ where }),
      this.prisma.contact.findMany({
        select: { confidence: true },
      }),
      this.prisma.contact.count({ where: { isVerified: true } }),
      this.prisma.contact.count(),
    ]);
    const confidenceCounts = new Map<string, number>();
    for (const contact of allConfidence) {
      confidenceCounts.set(
        contact.confidence,
        (confidenceCounts.get(contact.confidence) || 0) + 1,
      );
    }
    return {
      items,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
      stats: Array.from(confidenceCounts.entries()).map(
        ([confidence, count]) => ({ confidence, count }),
      ),
      verifiedCount,
      totalAll,
    };
  }

  async create(dto: CreateContactDto) {
    if (!dto.brandId && !dto.factoryId) {
      throw new BadRequestException(
        'Đầu mối cần gắn với ít nhất một thương hiệu hoặc nhà máy.',
      );
    }
    await this.validateRelations(dto.brandId, dto.factoryId);
    if (dto.email) {
      const duplicate = await this.prisma.contact.findFirst({
        where: {
          email: dto.email.toLowerCase(),
          brandId: dto.brandId || null,
          factoryId: dto.factoryId || null,
        },
      });
      if (duplicate) {
        throw new BadRequestException('Email này đã tồn tại cho cùng đối tượng.');
      }
    }
    return this.prisma.contact.create({
      data: {
        brandId: dto.brandId || null,
        factoryId: dto.factoryId || null,
        fullName: dto.fullName.trim(),
        role: pickString(dto.role, 180),
        email: dto.email ? dto.email.trim().toLowerCase() : null,
        phone: pickString(dto.phone, 60),
        linkedinUrl: pickString(dto.linkedinUrl, 500),
        sourceUrl: pickString(dto.sourceUrl, 500),
        confidence: dto.confidence || 'LOW',
        isVerified: dto.isVerified || false,
        track: dto.track || 'WATCHLIST',
        verifiedDate: dto.verifiedDate ? new Date(dto.verifiedDate) : null,
      },
      include: contactInclude,
    });
  }

  async update(id: string, dto: UpdateContactDto, user: AuthUser) {
    const existing = await this.prisma.contact.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Không tìm thấy đầu mối.');
    if (user.role !== 'ADMIN' && dto.isVerified !== undefined) {
      throw new ForbiddenException(
        'Chỉ quản lý mới được đánh dấu xác minh đầu mối.',
      );
    }

    const brandId =
      dto.brandId !== undefined ? dto.brandId || null : existing.brandId;
    const factoryId =
      dto.factoryId !== undefined ? dto.factoryId || null : existing.factoryId;
    if (!brandId && !factoryId) {
      throw new BadRequestException(
        'Đầu mối cần gắn với ít nhất một thương hiệu hoặc nhà máy.',
      );
    }
    await this.validateRelations(brandId, factoryId);

    const data: Prisma.ContactUpdateInput = {};
    if (dto.brandId !== undefined) {
      data.brand = brandId ? { connect: { id: brandId } } : { disconnect: true };
    }
    if (dto.factoryId !== undefined) {
      data.factory = factoryId
        ? { connect: { id: factoryId } }
        : { disconnect: true };
    }
    if (dto.fullName !== undefined) data.fullName = dto.fullName.trim();
    if (dto.role !== undefined) data.role = pickString(dto.role, 180);
    if (dto.email !== undefined) {
      data.email = dto.email ? dto.email.trim().toLowerCase() : null;
    }
    if (dto.phone !== undefined) data.phone = pickString(dto.phone, 60);
    if (dto.linkedinUrl !== undefined) {
      data.linkedinUrl = pickString(dto.linkedinUrl, 500);
    }
    if (dto.sourceUrl !== undefined) data.sourceUrl = pickString(dto.sourceUrl, 500);
    if (dto.confidence !== undefined) data.confidence = dto.confidence;
    if (dto.isVerified !== undefined) data.isVerified = dto.isVerified;
    if (dto.track !== undefined) data.track = dto.track;
    if (dto.verifiedDate !== undefined) {
      data.verifiedDate = dto.verifiedDate ? new Date(dto.verifiedDate) : null;
    }
    return this.prisma.contact.update({
      where: { id },
      data,
      include: contactInclude,
    });
  }

  async remove(id: string) {
    const existing = await this.prisma.contact.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Không tìm thấy đầu mối.');
    await this.prisma.contact.delete({ where: { id } });
    return { success: true };
  }

  private async validateRelations(brandId?: string | null, factoryId?: string | null) {
    if (brandId) {
      const brand = await this.prisma.brand.findUnique({ where: { id: brandId } });
      if (!brand) throw new BadRequestException('Thương hiệu không tồn tại.');
    }
    if (factoryId) {
      const factory = await this.prisma.factory.findUnique({
        where: { id: factoryId },
      });
      if (!factory) throw new BadRequestException('Nhà máy không tồn tại.');
    }
  }
}
