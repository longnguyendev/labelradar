"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.PartnersService = exports.DEFAULT_CHECKLIST = void 0;
const common_1 = require("@nestjs/common");
const prisma_service_1 = require("../prisma/prisma.service");
const utils_1 = require("../common/utils");
exports.DEFAULT_CHECKLIST = [
    { id: 'company-profile', label: 'Hồ sơ năng lực & giấy phép kinh doanh', done: false },
    { id: 'tax-document', label: 'Mã số thuế / xác nhận pháp nhân', done: false },
    { id: 'capability', label: 'Năng lực sản xuất tem nhãn & công suất', done: false },
    { id: 'certificates', label: 'Chứng chỉ chất lượng (ISO, OEKO-TEX, GRS...)', done: false },
    { id: 'samples', label: 'Mẫu tem / nhãn mẫu & thông số kỹ thuật', done: false },
    { id: 'audit', label: 'Hồ sơ kiểm toán xã hội / môi trường (BSCI, WRAP...)', done: false },
    { id: 'bank', label: 'Thông tin thanh toán & ngân hàng', done: false },
    { id: 'nda', label: 'Thỏa thuận bảo mật (NDA) đã ký', done: false },
];
let PartnersService = class PartnersService {
    prisma;
    constructor(prisma) {
        this.prisma = prisma;
    }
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
                        checklist: exports.DEFAULT_CHECKLIST,
                    },
                });
            }
            else if ((!portal.portalUrl && brand.supplierPortalUrl) ||
                !Array.isArray(portal.checklist) ||
                portal.checklist.length === 0) {
                portal = await this.prisma.partnerPortal.update({
                    where: { id: portal.id },
                    data: {
                        ...(!portal.portalUrl && brand.supplierPortalUrl
                            ? { portalUrl: brand.supplierPortalUrl }
                            : {}),
                        ...(!Array.isArray(portal.checklist) || portal.checklist.length === 0
                            ? { checklist: exports.DEFAULT_CHECKLIST }
                            : {}),
                    },
                });
            }
            items.push(this.present(brand, portal));
        }
        return items;
    }
    async getByBrand(brandId) {
        const brand = await this.prisma.brand.findUnique({
            where: { id: brandId },
            include: {
                portal: true,
                assignedTo: { select: { id: true, fullName: true, email: true } },
            },
        });
        if (!brand)
            throw new common_1.NotFoundException('Không tìm thấy thương hiệu.');
        let portal = brand.portal;
        if (!portal) {
            portal = await this.prisma.partnerPortal.create({
                data: {
                    brandId,
                    portalUrl: brand.supplierPortalUrl,
                    checklist: exports.DEFAULT_CHECKLIST,
                },
            });
        }
        else if (!Array.isArray(portal.checklist) || portal.checklist.length === 0) {
            portal = await this.prisma.partnerPortal.update({
                where: { id: portal.id },
                data: { checklist: exports.DEFAULT_CHECKLIST },
            });
        }
        return this.present(brand, portal);
    }
    async update(brandId, dto) {
        const brand = await this.prisma.brand.findUnique({ where: { id: brandId } });
        if (!brand)
            throw new common_1.NotFoundException('Không tìm thấy thương hiệu.');
        let checklist;
        if (dto.checklist !== undefined) {
            if (!Array.isArray(dto.checklist)) {
                throw new common_1.BadRequestException('Checklist không hợp lệ.');
            }
            checklist = dto.checklist.map((item, index) => ({
                id: String(item.id || `item-${index}`),
                label: String(item.label || '').trim() || `Hạng mục ${index + 1}`,
                done: Boolean(item.done),
                note: item.note ? String(item.note).trim() : '',
            }));
        }
        const data = {};
        if (dto.portalUrl !== undefined)
            data.portalUrl = (0, utils_1.pickString)(dto.portalUrl, 500);
        if (dto.sourcingType !== undefined) {
            data.sourcingType = (0, utils_1.pickString)(dto.sourcingType, 240);
        }
        if (checklist !== undefined)
            data.checklist = checklist;
        if (dto.deadline !== undefined) {
            data.deadline = dto.deadline ? new Date(dto.deadline) : null;
        }
        if (dto.status !== undefined)
            data.status = dto.status;
        if (dto.notes !== undefined)
            data.notes = (0, utils_1.pickString)(dto.notes, 4000);
        const portal = await this.prisma.partnerPortal.upsert({
            where: { brandId },
            create: {
                brandId,
                portalUrl: dto.portalUrl || brand.supplierPortalUrl,
                sourcingType: dto.sourcingType,
                checklist: checklist || exports.DEFAULT_CHECKLIST,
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
    present(brand, portal) {
        const checklist = Array.isArray(portal.checklist)
            ? portal.checklist
            : exports.DEFAULT_CHECKLIST;
        const done = checklist.filter((item) => item.done).length;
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
};
exports.PartnersService = PartnersService;
exports.PartnersService = PartnersService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService])
], PartnersService);
