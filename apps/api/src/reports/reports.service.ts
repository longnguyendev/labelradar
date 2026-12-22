import { Injectable } from '@nestjs/common';
import { AuthUser } from '../auth/current-user.decorator';
import { csvEscape, currentMonth, isValidMonth } from '../common/utils';
import { DashboardService } from '../dashboard/dashboard.service';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class ReportsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly dashboard: DashboardService,
  ) {}

  async monthly(rawMonth: string | undefined, user: AuthUser) {
    const month = isValidMonth(rawMonth) ? rawMonth : currentMonth();
    const [report, brands, snapshot] = await Promise.all([
      this.dashboard.getDashboard(month, user),
      this.dashboard.getMonthlyRows(month),
      this.prisma.monthlySnapshot.findUnique({ where: { month } }),
    ]);
    return { month, report, brands, snapshot };
  }

  async exportCsv(rawMonth: string | undefined, user: AuthUser) {
    const month = isValidMonth(rawMonth) ? rawMonth : currentMonth();
    const { report, brands } = await this.monthly(month, user);
    const lines: string[] = [];
    lines.push(`Bao cao LabelRadar,${csvEscape(month)}`);
    lines.push('');
    lines.push('KPI,Giá trị');
    lines.push(`Tổng thương hiệu,${report.stats.totalBrands}`);
    lines.push(`Thương hiệu mới trong kỳ,${report.stats.newBrandsMonth}`);
    lines.push(`Tổng nhà máy,${report.stats.totalFactories}`);
    lines.push(`Nhà máy đã map,${report.stats.mappedFactories}`);
    lines.push(`Tổng đầu mối,${report.stats.totalContacts}`);
    lines.push(`Đầu mối hợp lệ,${report.stats.validContacts}`);
    lines.push(`Tỷ lệ thương hiệu có đầu mối hợp lệ,${report.stats.validContactRate}%`);
    lines.push(`Outreach trong kỳ,${report.stats.outreachSent}`);
    lines.push(`Phản hồi trong kỳ,${report.stats.replies}`);
    lines.push(`RFQ trong kỳ,${report.stats.rfqCount}`);
    lines.push(`Follow-up quá hạn,${report.stats.overdueFollowUps}`);
    lines.push('');
    lines.push('Phễu,Giai đoạn,Số lượng');
    for (const stage of report.funnel) {
      lines.push(`Phễu,${csvEscape(stage.label)},${stage.value}`);
    }
    lines.push('');
    lines.push('Hiệu suất,Nhân sự,Thương hiệu được giao,Mapped,Outreach,Phản hồi,RFQ');
    for (const member of report.team) {
      lines.push(
        `Hiệu suất,${csvEscape(member.fullName)},${member.assignedBrands},${member.mappedBrands},${member.outreachSent},${member.replies},${member.rfqCount}`,
      );
    }
    lines.push('');
    lines.push(
      'Thương hiệu mới trong kỳ,Slug,Ngành,Phân khúc,Quốc gia,Hình thức tại VN,Phụ trách,Trạng thái,Portal,Nguồn',
    );
    for (const brand of brands) {
      lines.push(
        [
          csvEscape(brand.name),
          csvEscape(brand.slug),
          csvEscape(brand.industry),
          csvEscape(brand.segment || ''),
          csvEscape(brand.country || ''),
          csvEscape(brand.vnPresenceType),
          csvEscape(brand.assignedTo?.fullName || 'Chưa giao'),
          csvEscape(brand.status),
          csvEscape(brand.supplierPortalUrl || ''),
          csvEscape(brand.sourceUrl || ''),
        ].join(','),
      );
    }
    return '\uFEFF' + lines.join('\r\n');
  }
}
