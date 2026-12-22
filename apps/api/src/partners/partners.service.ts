import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { pickString } from '../common/utils';
import { UpdatePartnerDto } from './partners.dto';

export const DEFAULT_CHECKLIST = [
  { id: 'company-profile', label: 'Hồ sơ năng lực & giấy phép kinh doanh', done: false },
  { id: 'tax-document', label: 'Mã số thuế / xác nhận pháp nhân', done: false },
  { id: 'capability', label: 'Năng lực sản xuất tem nhãn & công suất', done: false },
  { id: 'certificates', label: 'Chứng chỉ chất lượng (ISO, OEKO-TEX, GRS...)', done: false },
  { id: 'samples', label: 'Mẫu tem / nhãn mẫu & thông số kỹ thuật', done: false },
  { id: 'audit', label: 'Hồ sơ kiểm toán xã hội / môi trường (BSCI, WRAP...)', done: false },
  { id: 'bank', label: 'Thông tin thanh toán & ngân hàng', done: false },
  { id: 'nda', label: 'Thỏa thuận bảo mật (NDA) đã ký', done: false },
];

@Injectable()
export class PartnersService {
  constructor(private readonly prisma: PrismaService) {}

  async list() {
    const brands = await this.prisma.brand.findMany({
      where: {
        OR: [
          { supplierPortalUrl: { not: null } },
          { priorityTrack: 'DIRECT_VENDOR_PORTAL' },
          { portal: { isNot: null } },
        ],
      },
      include: {
        portal: true,
        assignedTo: { select: { id: true, fullName: true, email: true } },
      },
      orderBy: [{ status: 'asc' }, { name: 'asc' }],
    });

    const items = [];
    for (const brand of brands) {
      let portal = brand.portal;
      if (!portal) {
        portal = await this.prisma.partnerPortal.create({
          data: {
            brandId: brand.id,
            portalUrl: brand.supplierPortalUrl,
            checklist: DEFAULT_CHECKLIST,
          },
        });
      } else if (
        (!portal.portalUrl && brand.supplierPortalUrl) ||
        !Array.isArray(portal.checklist) ||
        portal.checklist.length === 0
      ) {
        portal = await this.prisma.partnerPortal.update({
          where: { id: portal.id },
          data: {
            ...(!portal.portalUrl && brand.supplierPortalUrl
              ? { portalUrl: brand.supplierPortalUrl }
              : {}),
            ...(!Array.isArray(portal.checklist) || portal.checklist.length === 0
              ? { checklist: DEFAULT_CHECKLIST }
              : {}),
          },
        });
      }
      items.push(this.present(brand, portal));
    }
    return items;
  }

  async getByBrand(brandId: string) {
    const brand = await this.prisma.brand.findUnique({
      where: { id: brandId },
      include: {
        portal: true,
        assignedTo: { select: { id: true, fullName: true, email: true } },
      },
    });
    if (!brand) throw new NotFoundException('Không tìm thấy thương hiệu.');
    let portal = brand.portal;
    if (!portal) {
      portal = await this.prisma.partnerPortal.create({
        data: {
          brandId,
          portalUrl: brand.supplierPortalUrl,
          checklist: DEFAULT_CHECKLIST,
        },
      });
    } else if (!Array.isArray(portal.checklist) || portal.checklist.length === 0) {
      portal = await this.prisma.partnerPortal.update({
        where: { id: portal.id },
        data: { checklist: DEFAULT_CHECKLIST },
      });
    }
    return this.present(brand, portal);
  }

  async update(brandId: string, dto: UpdatePartnerDto) {
    const brand = await this.prisma.brand.findUnique({ where: { id: brandId } });
    if (!brand) throw new NotFoundException('Không tìm thấy thương hiệu.');

    let checklist: any[] | undefined;
    if (dto.checklist !== undefined) {
      if (!Array.isArray(dto.checklist)) {
        throw new BadRequestException('Checklist không hợp lệ.');
      }
      checklist = dto.checklist.map((item, index) => ({
        id: String(item.id || `item-${index}`),
        label: String(item.label || '').trim() || `Hạng mục ${index + 1}`,
        done: Boolean(item.done),
        note: item.note ? String(item.note).trim() : '',
      }));
    }

    const data: any = {};
    if (dto.portalUrl !== undefined) data.portalUrl = pickString(dto.portalUrl, 500);
    if (dto.sourcingType !== undefined) {
      data.sourcingType = pickString(dto.sourcingType, 240);
    }
    if (checklist !== undefined) data.checklist = checklist;
    if (dto.deadline !== undefined) {
      data.deadline = dto.deadline ? new Date(dto.deadline) : null;
    }
    if (dto.status !== undefined) data.status = dto.status;
    if (dto.notes !== undefined) data.notes = pickString(dto.notes, 4000);

    const portal = await this.prisma.partnerPortal.upsert({
      where: { brandId },
      create: {
        brandId,
        portalUrl: dto.portalUrl || brand.supplierPortalUrl,
        sourcingType: dto.sourcingType,
        checklist: checklist || DEFAULT_CHECKLIST,
        deadline: dto.deadline ? new Date(dto.deadline) : null,
        status: dto.status || 'NOT_STARTED',
        notes: dto.notes,
      },
      update: data,
    });
    if (dto.portalUrl !== undefined) {
      await this.prisma.brand.update({
        where: { id: brandId },
        data: { supplierPortalUrl: dto.portalUrl || null },
      });
    }
    return this.getByBrand(brandId);
  }

  private present(brand: any, portal: any) {
    const checklist = Array.isArray(portal.checklist)
      ? portal.checklist
      : DEFAULT_CHECKLIST;
    const done = checklist.filter((item: any) => item.done).length;
    return {
      brandId: brand.id,
      brandName: brand.name,
      brandSlug: brand.slug,
      brandStatus: brand.status,
      priorityTrack: brand.priorityTrack,
      assignedTo: brand.assignedTo,
      portal: {
        ...portal,
        checklist,
      },
      progress: {
        done,
        total: checklist.length,
        percent: checklist.length ? Math.round((done / checklist.length) * 100) : 0,
      },
    };
  }
}
