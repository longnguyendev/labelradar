"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
const client_1 = require("@prisma/client");
const bcrypt = __importStar(require("bcryptjs"));
const dashboard_service_1 = require("../src/dashboard/dashboard.service");
const utils_1 = require("../src/common/utils");
const partners_service_1 = require("../src/partners/partners.service");
const prisma = new client_1.PrismaClient();
const now = new Date();
const current = (0, utils_1.currentMonth)(now);
const M = [
    (0, utils_1.shiftMonth)(current, -4),
    (0, utils_1.shiftMonth)(current, -3),
    (0, utils_1.shiftMonth)(current, -2),
    (0, utils_1.shiftMonth)(current, -1),
    current,
];
const STATUS_RANK = {
    NEW: 0,
    MAPPED: 1,
    CONTACTED: 2,
    REPLIED: 3,
    RFQ: 4,
    WON: 5,
    PAUSED: 0,
};
function monthDate(month, day, hour = 9) {
    return new Date(Date.UTC(Number(month.slice(0, 4)), Number(month.slice(5, 7)) - 1, day, hour));
}
function daysAgo(days) {
    return new Date(now.getTime() - days * 24 * 60 * 60 * 1000);
}
function daysAhead(days) {
    return new Date(now.getTime() + days * 24 * 60 * 60 * 1000);
}
const brands = [
    { name: 'Nike', industry: 'FOOTWEAR', segment: 'Sportswear', country: 'Hoa Kỳ', presence: 'OEM_ODM_OUTSOURCING', portal: 'https://www.nike.com/suppliers', month: M[0], status: 'RFQ', assignee: 'quan', track: 'DIRECT_VENDOR_PORTAL', approved: true },
    { name: 'Adidas', industry: 'FOOTWEAR', segment: 'Sportswear', country: 'Đức', presence: 'OEM_ODM_OUTSOURCING', portal: 'https://www.adidas-group.com/en/sustainability/supply-chain', month: M[0], status: 'WON', assignee: 'lan', track: 'DIRECT_VENDOR_PORTAL', approved: true },
    { name: 'Puma', industry: 'FOOTWEAR', segment: 'Sportswear', country: 'Đức', presence: 'OEM_ODM_OUTSOURCING', portal: 'https://about.puma.com/en/sustainability/supply-chain', month: M[0], status: 'CONTACTED', assignee: 'quan', track: 'FACTORY_FIRST_PITCH', overdue: true },
    { name: 'ASICS', industry: 'FOOTWEAR', segment: 'Performance', country: 'Nhật Bản', presence: 'OEM_ODM_OUTSOURCING', portal: 'https://www.asics.com/us/en-us/supplier-list/', month: M[0], status: 'REPLIED', assignee: 'lan', track: 'FACTORY_FIRST_PITCH', approved: true },
    { name: 'Uniqlo', industry: 'APPAREL', segment: 'Fast Fashion', country: 'Nhật Bản', presence: 'OEM_ODM_OUTSOURCING', portal: 'https://www.fastretailing.com/eng/sustainability/labor/supplier.html', month: M[1], status: 'MAPPED', assignee: 'quan', track: 'DIRECT_VENDOR_PORTAL', approved: true },
    { name: 'H&M', industry: 'APPAREL', segment: 'Fast Fashion', country: 'Thụy Điển', presence: 'OEM_ODM_OUTSOURCING', portal: 'https://hmgroup.com/sustainability/supply-chain/', month: M[1], status: 'CONTACTED', assignee: 'lan', track: 'FACTORY_FIRST_PITCH', overdue: true },
    { name: 'Zara', industry: 'APPAREL', segment: 'Fast Fashion', country: 'Tây Ban Nha', presence: 'OEM_ODM_OUTSOURCING', portal: 'https://www.inditex.com/itxcomweb/en/sustainability/supply-chain', month: M[1], status: 'NEW', assignee: 'quan', track: 'WATCHLIST' },
    { name: 'Decathlon', industry: 'BOTH', segment: 'Sportswear', country: 'Pháp', presence: 'OEM_ODM_OUTSOURCING', portal: 'https://www.decathlon.com/pages/suppliers', month: M[1], status: 'RFQ', assignee: 'lan', track: 'DIRECT_VENDOR_PORTAL', approved: true },
    { name: 'New Balance', industry: 'FOOTWEAR', segment: 'Sportswear', country: 'Hoa Kỳ', presence: 'OEM_ODM_OUTSOURCING', portal: 'https://www.newbalance.com/suppliers/', month: M[1], status: 'MAPPED', assignee: 'quan', track: 'FACTORY_FIRST_PITCH' },
    { name: 'Lululemon', industry: 'APPAREL', segment: 'Activewear', country: 'Canada', presence: 'OEM_ODM_OUTSOURCING', portal: 'https://info.lululemon.com/suppliers', month: M[2], status: 'MAPPED', assignee: 'lan', track: 'WATCHLIST' },
    { name: 'Patagonia', industry: 'APPAREL', segment: 'Outdoor', country: 'Hoa Kỳ', presence: 'OEM_ODM_OUTSOURCING', portal: 'https://www.patagonia.com/our-footprint/supply-chain.html', month: M[2], status: 'NEW', assignee: 'quan', track: 'WATCHLIST' },
    { name: 'The North Face', industry: 'APPAREL', segment: 'Outdoor', country: 'Hoa Kỳ', presence: 'OEM_ODM_OUTSOURCING', portal: 'https://www.thenorthface.com/en-us/sustainability', month: M[2], status: 'REPLIED', assignee: 'lan', track: 'FACTORY_FIRST_PITCH', overdue: true },
    { name: 'Columbia', industry: 'APPAREL', segment: 'Outdoor', country: 'Hoa Kỳ', presence: 'OEM_ODM_OUTSOURCING', portal: 'https://www.columbia.com/suppliers', month: M[2], status: 'NEW', assignee: 'quan', track: 'WATCHLIST' },
    { name: "Levi's", industry: 'APPAREL', segment: 'Denim', country: 'Hoa Kỳ', presence: 'OEM_ODM_OUTSOURCING', portal: 'https://www.levistrauss.com/sustainability/supply-chain/', month: M[2], status: 'MAPPED', assignee: 'lan', track: 'WATCHLIST' },
    { name: 'Skechers', industry: 'FOOTWEAR', segment: 'Sportswear', country: 'Hoa Kỳ', presence: 'OEM_ODM_OUTSOURCING', portal: 'https://www.skechers.com/suppliers/', month: M[2], status: 'CONTACTED', assignee: 'lan', track: 'FACTORY_FIRST_PITCH' },
    { name: 'On Running', industry: 'FOOTWEAR', segment: 'Performance', country: 'Thụy Sĩ', presence: 'OEM_ODM_OUTSOURCING', portal: 'https://www.on-running.com/en/sustainability', month: M[3], status: 'NEW', assignee: 'quan', track: 'WATCHLIST' },
    { name: 'Hoka', industry: 'FOOTWEAR', segment: 'Performance', country: 'Hoa Kỳ', presence: 'OEM_ODM_OUTSOURCING', portal: 'https://www.hoka.com/en/us/suppliers', month: M[3], status: 'CONTACTED', assignee: 'quan', track: 'FACTORY_FIRST_PITCH', overdue: true },
    { name: 'Salomon', industry: 'FOOTWEAR', segment: 'Outdoor', country: 'Pháp', presence: 'OEM_ODM_OUTSOURCING', portal: 'https://www.salomon.com/en-int/sustainability', month: M[3], status: 'NEW', assignee: 'lan', track: 'WATCHLIST' },
    { name: "Arc'teryx", industry: 'APPAREL', segment: 'Outdoor', country: 'Canada', presence: 'OEM_ODM_OUTSOURCING', portal: 'https://www.arcteryx.com/us/en/sustainability', month: M[3], status: 'NEW', assignee: 'quan', track: 'WATCHLIST' },
    { name: 'Mango', industry: 'APPAREL', segment: 'Fast Fashion', country: 'Tây Ban Nha', presence: 'OEM_ODM_OUTSOURCING', portal: 'https://www.mango.com/suppliers', month: M[3], status: 'NEW', assignee: 'lan', track: 'WATCHLIST' },
    { name: 'COS', industry: 'APPAREL', segment: 'Premium', country: 'Thụy Điển', presence: 'OEM_ODM_OUTSOURCING', portal: 'https://www.cos.com/en/sustainability', month: M[3], status: 'MAPPED', assignee: 'quan', track: 'WATCHLIST' },
    { name: 'Alo Yoga', industry: 'APPAREL', segment: 'Activewear', country: 'Hoa Kỳ', presence: 'OEM_ODM_OUTSOURCING', portal: 'https://www.aloyoga.com/pages/sustainability', month: M[4], status: 'NEW', assignee: 'lan', track: 'WATCHLIST' },
    { name: 'Vuori', industry: 'APPAREL', segment: 'Activewear', country: 'Hoa Kỳ', presence: 'OEM_ODM_OUTSOURCING', portal: 'https://vuoriclothing.com/pages/sustainability', month: M[4], status: 'NEW', assignee: 'quan', track: 'WATCHLIST' },
    { name: 'Gymshark', industry: 'APPAREL', segment: 'Activewear', country: 'Anh', presence: 'OEM_ODM_OUTSOURCING', portal: 'https://www.gymshark.com/pages/suppliers', month: M[4], status: 'NEW', assignee: 'lan', track: 'WATCHLIST' },
    { name: 'Bershka', industry: 'APPAREL', segment: 'Fast Fashion', country: 'Tây Ban Nha', presence: 'OEM_ODM_OUTSOURCING', portal: 'https://www.bershka.com/suppliers', month: M[4], status: 'NEW', assignee: 'quan', track: 'WATCHLIST' },
    { name: 'Reformation', industry: 'APPAREL', segment: 'Premium', country: 'Hoa Kỳ', presence: 'OEM_ODM_OUTSOURCING', portal: 'https://www.thereformation.com/sustainability', month: M[4], status: 'NEW', assignee: 'lan', track: 'WATCHLIST' },
];
const factories = [
    {
        name: 'TKG Taekwang Vina',
        province: 'Đồng Nai',
        industrialPark: 'KCN Nhơn Trạch 3',
        certifications: ['BSCI', 'ISO 9001', 'LWG'],
        labelTypesFit: ['Tem dệt', 'Tem in nhiệt', 'Nhãn care', 'Hangtag'],
        brands: ['Nike', 'Adidas', 'Puma'],
        createdMonth: M[0],
    },
    {
        name: 'Pou Chen Vietnam',
        province: 'Đồng Nai',
        industrialPark: 'KCN Biên Hòa 2',
        certifications: ['BSCI', 'WRAP', 'ISO 14001', 'GRS'],
        labelTypesFit: ['Tem dệt', 'Tem in nhiệt', 'Nhãn size', 'Hangtag'],
        brands: ['Nike', 'Adidas', 'New Balance', 'Skechers'],
        createdMonth: M[0],
    },
    {
        name: 'Chang Shin Vietnam',
        province: 'Đồng Nai',
        industrialPark: 'KCN Thạnh Phú',
        certifications: ['BSCI', 'WRAP', 'OEKO-TEX'],
        labelTypesFit: ['Tem dệt', 'Tem in nhiệt', 'Nhãn care'],
        brands: ['Nike', 'Puma', 'ASICS'],
        createdMonth: M[0],
    },
    {
        name: 'Shenzhou International Vietnam',
        province: 'Tây Ninh',
        industrialPark: 'KCN An Phước',
        certifications: ['BSCI', 'WRAP', 'GRS', 'OEKO-TEX'],
        labelTypesFit: ['Tem dệt', 'Nhãn care', 'Hangtag', 'Tem RFID'],
        brands: ['Nike', 'Adidas', 'Uniqlo', 'Puma'],
        createdMonth: M[0],
    },
    {
        name: 'Crystal Martin Vietnam',
        province: 'Nghệ An',
        industrialPark: 'KCN VSIP Nghệ An',
        certifications: ['BSCI', 'WRAP', 'GRS', 'ISO 9001'],
        labelTypesFit: ['Tem dệt', 'Nhãn care', 'Hangtag'],
        brands: ['H&M', 'Zara', 'COS'],
        createdMonth: M[0],
    },
    {
        name: 'Makalot Vietnam',
        province: 'Bình Dương',
        industrialPark: 'KCN VSIP II',
        certifications: ['WRAP', 'OEKO-TEX', 'GRS'],
        labelTypesFit: ['Nhãn care', 'Hangtag', 'Tem in nhiệt'],
        brands: ['Uniqlo', 'Lululemon', 'H&M'],
        createdMonth: M[0],
    },
    {
        name: 'Tainan Enterprises Vietnam',
        province: 'Tây Ninh',
        industrialPark: 'KCN Trảng Bàng',
        certifications: ['WRAP', 'BSCI', 'OEKO-TEX', 'GRS'],
        labelTypesFit: ['Nhãn care', 'Hangtag', 'Tem dệt'],
        brands: ['Uniqlo', 'H&M', "Levi's"],
        createdMonth: M[0],
    },
    {
        name: 'Esprinta Vietnam',
        province: 'Thanh Hóa',
        industrialPark: 'KCN Lễ Môn',
        certifications: ['WRAP', 'BSCI', 'OEKO-TEX'],
        labelTypesFit: ['Tem dệt', 'Nhãn care', 'Hangtag'],
        brands: ['Decathlon', 'Columbia', 'The North Face'],
        createdMonth: M[0],
    },
    {
        name: 'Viet Tien Garment',
        province: 'TP. Hồ Chí Minh',
        industrialPark: 'KCN Tân Bình',
        certifications: ['ISO 9001', 'WRAP', 'OEKO-TEX'],
        labelTypesFit: ['Nhãn care', 'Hangtag', 'Tem dệt'],
        brands: ['Zara', 'H&M', 'COS'],
        createdMonth: M[1],
    },
    {
        name: 'Garment 10',
        province: 'Hà Nội',
        industrialPark: 'KCN Phố Nối',
        certifications: ['ISO 9001', 'BSCI', 'OEKO-TEX'],
        labelTypesFit: ['Tem dệt', 'Nhãn care', 'Hangtag'],
        brands: ['Decathlon', 'Columbia'],
        createdMonth: M[1],
    },
    {
        name: 'Phong Phu',
        province: 'TP. Hồ Chí Minh',
        industrialPark: 'KCN Tân Thuận',
        certifications: ['WRAP', 'BSCI', 'GRS'],
        labelTypesFit: ['Tem dệt', 'Nhãn care'],
        brands: ["Levi's", 'H&M', 'Patagonia'],
        createdMonth: M[2],
    },
    {
        name: 'Dony Garment',
        province: 'TP. Hồ Chí Minh',
        industrialPark: 'KCN Tân Tạo',
        certifications: ['ISO 9001', 'OEKO-TEX'],
        labelTypesFit: ['Tem in nhiệt', 'Nhãn care', 'Hangtag'],
        brands: ['Patagonia', 'The North Face', 'Gymshark'],
        createdMonth: M[2],
    },
    {
        name: 'An Giang Garment',
        province: 'An Giang',
        industrialPark: 'KCN Bình Long',
        certifications: ['WRAP', 'BSCI'],
        labelTypesFit: ['Tem dệt', 'Nhãn care'],
        brands: ['Decathlon', 'H&M'],
        createdMonth: M[3],
    },
    {
        name: 'Nam Dinh Garment',
        province: 'Nam Định',
        industrialPark: 'KCN Hòa Xá',
        certifications: ['ISO 9001', 'OEKO-TEX'],
        labelTypesFit: ['Tem dệt', 'Nhãn care', 'Hangtag'],
        brands: ['Decathlon', 'Zara'],
        createdMonth: M[3],
    },
];
async function main() {
    const existingBrands = await prisma.brand.count();
    if (existingBrands > 0 && process.env.FORCE_RESEED !== 'true') {
        console.log(`Seed bỏ qua: đã có ${existingBrands} thương hiệu trong database.`);
        return;
    }
    if (process.env.FORCE_RESEED === 'true') {
        await prisma.$transaction([
            prisma.activity.deleteMany(),
            prisma.contact.deleteMany(),
            prisma.brandFactory.deleteMany(),
            prisma.partnerPortal.deleteMany(),
            prisma.brand.deleteMany(),
            prisma.factory.deleteMany(),
            prisma.importBatch.deleteMany(),
            prisma.monthlySnapshot.deleteMany(),
        ]);
    }
    const userSpecs = [
        { key: 'admin', email: 'admin@labelradar.vn', fullName: 'Nguyễn Thu Hà', role: 'ADMIN', password: 'Admin@12345' },
        { key: 'quan', email: 'quan@labelradar.vn', fullName: 'Trần Minh Quân', role: 'EXECUTIVE', password: 'Demo@12345' },
        { key: 'lan', email: 'lan@labelradar.vn', fullName: 'Lê Ngọc Lan', role: 'EXECUTIVE', password: 'Demo@12345' },
    ];
    const users = {};
    for (const spec of userSpecs) {
        const passwordHash = await bcrypt.hash(spec.password, 10);
        users[spec.key] = await prisma.user.upsert({
            where: { email: spec.email },
            create: {
                email: spec.email,
                fullName: spec.fullName,
                role: spec.role,
                passwordHash,
            },
            update: { fullName: spec.fullName, role: spec.role },
        });
    }
    const brandRecords = {};
    for (const [index, brand] of brands.entries()) {
        const created = await prisma.brand.create({
            data: {
                slug: (0, utils_1.slugify)(brand.name),
                name: brand.name,
                industry: brand.industry,
                segment: brand.segment,
                country: brand.country,
                vnPresenceType: brand.presence,
                supplierPortalUrl: brand.portal,
                firstSeenMonth: brand.month,
                lastVerifiedMonth: current,
                sourceUrl: brand.portal,
                priorityTrack: brand.track,
                priorityApproved: brand.approved ??
                    (brand.track !== 'WATCHLIST' &&
                        ['CONTACTED', 'REPLIED', 'RFQ', 'WON'].includes(brand.status) &&
                        index % 3 === 0),
                priorityApprovedAt: brand.approved || (index % 3 === 0 && brand.track !== 'WATCHLIST')
                    ? monthDate(brand.month, 20)
                    : null,
                status: brand.status,
                assignedToId: users[brand.assignee].id,
                notes: brand.status === 'NEW'
                    ? 'Lead mới từ danh sách tháng, cần xác minh nhu cầu tem nhãn.'
                    : null,
                isNewThisMonth: brand.month === current,
                createdAt: monthDate(brand.month, 4),
                updatedAt: monthDate(brand.month, 20),
            },
        });
        brandRecords[brand.name] = { ...created, seed: brand };
    }
    const factoryRecords = {};
    for (const [index, factory] of factories.entries()) {
        const created = await prisma.factory.create({
            data: {
                slug: (0, utils_1.slugify)(factory.name),
                name: factory.name,
                province: factory.province,
                industrialPark: factory.industrialPark,
                certifications: factory.certifications,
                labelTypesFit: factory.labelTypesFit,
                status: 'ACTIVE',
                sourceUrl: 'https://example.com/nguon-du-lieu-mau',
                notes: 'Dữ liệu mẫu — cần đối chiếu hồ sơ pháp nhân và nguồn công bố trước khi sử dụng.',
                createdAt: monthDate(factory.createdMonth, 6 + (index % 4)),
            },
        });
        factoryRecords[factory.name] = created;
    }
    const links = [];
    for (const factory of factories) {
        const factoryRecord = factoryRecords[factory.name];
        for (const brandName of factory.brands) {
            const brandRecord = brandRecords[brandName];
            if (!brandRecord)
                continue;
            links.push({
                brandId: brandRecord.id,
                factoryId: factoryRecord.id,
                relationshipSourceUrl: 'https://example.com/nguon-du-lieu-mau',
                verifiedAt: brandRecord.createdAt,
                role: 'TIER_1',
                labelOpportunity: factory.labelTypesFit.length > 2
                    ? factory.labelTypesFit.slice(0, 3).join(', ')
                    : factory.labelTypesFit.join(', '),
            });
        }
    }
    await prisma.brandFactory.createMany({ data: links, skipDuplicates: true });
    for (const brand of brands) {
        const brandRecord = brandRecords[brand.name];
        const doneCount = {
            NEW: 1,
            MAPPED: 2,
            CONTACTED: 4,
            REPLIED: 6,
            RFQ: 6,
            WON: 8,
            PAUSED: 0,
        };
        const portalStatus = {
            NEW: 'NOT_STARTED',
            MAPPED: 'PREPARING',
            CONTACTED: 'PREPARING',
            REPLIED: 'SUBMITTED',
            RFQ: 'UNDER_REVIEW',
            WON: 'APPROVED',
            PAUSED: 'NOT_STARTED',
        };
        await prisma.partnerPortal.create({
            data: {
                brandId: brandRecord.id,
                portalUrl: brand.portal,
                sourcingType: brand.track === 'DIRECT_VENDOR_PORTAL'
                    ? 'Vendor Onboarding / Direct Sourcing'
                    : 'Responsible Sourcing / Supplier Portal',
                checklist: partners_service_1.DEFAULT_CHECKLIST.map((item, index) => ({
                    ...item,
                    done: index < doneCount[brand.status],
                })),
                status: portalStatus[brand.status],
                deadline: brand.status === 'NEW' || brand.status === 'MAPPED'
                    ? daysAhead(30)
                    : daysAhead(14),
                notes: brand.status === 'RFQ'
                    ? 'Đang chờ phản hồi hồ sơ năng lực và mẫu test.'
                    : null,
                createdAt: monthDate(brand.month, 8),
            },
        });
    }
    for (const [index, brand] of brands.entries()) {
        if (brand.status === 'NEW')
            continue;
        const brandRecord = brandRecords[brand.name];
        const isDirect = brand.track === 'DIRECT_VENDOR_PORTAL';
        await prisma.contact.create({
            data: {
                brandId: brandRecord.id,
                fullName: isDirect ? 'Vendor Onboarding Team' : 'Sourcing & Procurement Team',
                role: isDirect
                    ? 'Supplier Onboarding / Responsible Sourcing'
                    : 'Sourcing Manager / Trim & Packaging',
                sourceUrl: brand.portal,
                confidence: isDirect ? 'HIGH' : 'MEDIUM',
                isVerified: true,
                track: brand.track,
                verifiedDate: monthDate(brand.month, 16),
                createdAt: monthDate(brand.month, 15),
            },
        });
    }
    for (const [index, factory] of factories.slice(0, 7).entries()) {
        const factoryRecord = factoryRecords[factory.name];
        await prisma.contact.create({
            data: {
                factoryId: factoryRecord.id,
                fullName: `Phòng Thu mua – ${factory.name}`,
                role: 'Procurement / Materials & Trims',
                sourceUrl: factoryRecord.sourceUrl,
                confidence: index % 2 === 0 ? 'MEDIUM' : 'LOW',
                isVerified: false,
                track: 'FACTORY_FIRST_PITCH',
                createdAt: monthDate(M[Math.min(index % 4, 3)], 17),
            },
        });
    }
    for (const [index, brand] of brands.entries()) {
        const brandRecord = brandRecords[brand.name];
        const user = users[brand.assignee];
        const rank = STATUS_RANK[brand.status];
        if (rank >= 1) {
            await prisma.activity.create({
                data: {
                    targetType: 'BRAND',
                    targetId: brandRecord.id,
                    userId: user.id,
                    channel: 'CALL',
                    stage: 'QUALIFIED',
                    note: 'Xác nhận nhu cầu tem nhãn và phạm vi nhà máy cần tiếp cận.',
                    createdAt: monthDate(brand.month, 9, 10),
                },
            });
        }
        if (rank >= 2) {
            const baseChannel = brand.track === 'DIRECT_VENDOR_PORTAL' ? 'PORTAL' : 'EMAIL';
            await prisma.activity.create({
                data: {
                    targetType: 'BRAND',
                    targetId: brandRecord.id,
                    userId: user.id,
                    channel: baseChannel,
                    stage: 'CONTACTED',
                    note: 'Giới thiệu năng lực tem dệt, tem in nhiệt và nhãn care; gửi hồ sơ năng lực.',
                    createdAt: monthDate(brand.month, 12, 9),
                },
            });
        }
        if (rank >= 3) {
            await prisma.activity.create({
                data: {
                    targetType: 'BRAND',
                    targetId: brandRecord.id,
                    userId: user.id,
                    channel: 'LINKEDIN',
                    stage: 'FOLLOW_UP',
                    note: 'Theo dõi phản hồi từ bộ phận sourcing; nhắc lịch xem hồ sơ.',
                    createdAt: monthDate(brand.month, 17, 9),
                    nextFollowUpDate: monthDate(brand.month, 23, 9),
                },
            });
            await prisma.activity.create({
                data: {
                    targetType: 'BRAND',
                    targetId: brandRecord.id,
                    userId: user.id,
                    channel: 'EMAIL',
                    stage: 'REPLIED',
                    note: 'Đã nhận phản hồi: quan tâm mẫu tem chịu mài mòn, yêu cầu báo giá sơ bộ.',
                    createdAt: monthDate(brand.month, 21, 9),
                },
            });
        }
        if (rank >= 4) {
            const channel = brand.name === 'Decathlon' ? 'PORTAL' : 'EMAIL';
            await prisma.activity.create({
                data: {
                    targetType: 'BRAND',
                    targetId: brandRecord.id,
                    userId: user.id,
                    channel,
                    stage: 'RFQ_SENT',
                    note: 'Gửi RFQ: tem dệt, care label xuất EU/US và phương án RFID.',
                    createdAt: monthDate(brand.month, 25, 9),
                },
            });
        }
        if (rank >= 5) {
            await prisma.activity.create({
                data: {
                    targetType: 'BRAND',
                    targetId: brandRecord.id,
                    userId: user.id,
                    channel: 'EMAIL',
                    stage: 'WON',
                    note: 'Đã xác nhận đơn hàng thử nghiệm và lịch giao mẫu.',
                    createdAt: monthDate(brand.month, 28, 9),
                },
            });
        }
    }
    for (const [index, brand] of brands.entries()) {
        const brandRecord = brandRecords[brand.name];
        const user = users[brand.assignee];
        const rank = STATUS_RANK[brand.status];
        if (rank >= 2) {
            const offset = index % 3;
            await prisma.activity.create({
                data: {
                    targetType: 'BRAND',
                    targetId: brandRecord.id,
                    userId: user.id,
                    channel: brand.track === 'DIRECT_VENDOR_PORTAL' ? 'PORTAL' : 'EMAIL',
                    stage: 'CONTACTED',
                    note: 'Liên hệ lại theo kế hoạch tháng, xác nhận đầu mối phụ trách trim & packaging.',
                    createdAt: daysAgo(18 + offset),
                },
            });
        }
        if (rank >= 3) {
            await prisma.activity.create({
                data: {
                    targetType: 'BRAND',
                    targetId: brandRecord.id,
                    userId: user.id,
                    channel: 'EMAIL',
                    stage: 'REPLIED',
                    note: 'Đầu mối phản hồi và đồng ý nhận bộ mẫu tem nhãn.',
                    createdAt: daysAgo(11),
                },
            });
        }
        if (rank >= 4) {
            await prisma.activity.create({
                data: {
                    targetType: 'BRAND',
                    targetId: brandRecord.id,
                    userId: user.id,
                    channel: brand.name === 'Decathlon' ? 'PORTAL' : 'EMAIL',
                    stage: 'RFQ_SENT',
                    note: 'Đã gửi RFQ chính thức; chờ xác nhận thông số kỹ thuật.',
                    createdAt: daysAgo(6),
                },
            });
        }
        if (rank >= 5) {
            await prisma.activity.create({
                data: {
                    targetType: 'BRAND',
                    targetId: brandRecord.id,
                    userId: user.id,
                    channel: 'EMAIL',
                    stage: 'WON',
                    note: 'Chốt đơn thử nghiệm và lịch giao mẫu.',
                    createdAt: daysAgo(4),
                },
            });
        }
        else if (rank >= 2) {
            const overdue = Boolean(brand.overdue);
            await prisma.activity.create({
                data: {
                    targetType: 'BRAND',
                    targetId: brandRecord.id,
                    userId: user.id,
                    channel: 'LINKEDIN',
                    stage: 'FOLLOW_UP',
                    note: overdue
                        ? 'Đã quá hạn follow-up — cần gọi hoặc gửi email nhắc lại ngay.'
                        : 'Theo dõi phản hồi sau khi gửi hồ sơ năng lực.',
                    createdAt: overdue ? daysAgo(8 + (index % 3)) : daysAgo(2 + (index % 2)),
                    nextFollowUpDate: overdue
                        ? daysAgo(1 + (index % 4))
                        : daysAhead(2 + (index % 5)),
                },
            });
        }
        else if (rank === 1) {
            const factory = brandRecord.name;
            await prisma.activity.create({
                data: {
                    targetType: 'BRAND',
                    targetId: brandRecord.id,
                    userId: user.id,
                    channel: 'CALL',
                    stage: 'FOLLOW_UP',
                    note: `Đã map nhà máy; chuẩn bị tiếp cận factory-first cho ${factory}.`,
                    createdAt: daysAgo(1 + (index % 3)),
                    nextFollowUpDate: daysAhead(3 + (index % 4)),
                },
            });
        }
    }
    const dashboard = new dashboard_service_1.DashboardService(prisma);
    for (const month of M) {
        await dashboard.captureSnapshot(month);
    }
    console.log('Seed hoàn tất.');
    console.log('Tài khoản quản lý: admin@labelradar.vn / Admin@12345');
    console.log('Tài khoản nhân viên: quan@labelradar.vn / Demo@12345');
    console.log('Tài khoản nhân viên: lan@labelradar.vn / Demo@12345');
    console.log(`Đã tạo ${brands.length} thương hiệu, ${factories.length} nhà máy.`);
}
main()
    .catch((error) => {
    console.error(error);
    process.exit(1);
})
    .finally(async () => {
    await prisma.$disconnect();
});
