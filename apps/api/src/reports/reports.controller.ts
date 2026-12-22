import { Controller, Get, Query, Res } from '@nestjs/common';
import { Response } from 'express';
import { AuthUser, CurrentUser } from '../auth/current-user.decorator';
import { Roles } from '../auth/roles.decorator';
import { currentMonth, isValidMonth } from '../common/utils';
import { ReportsService } from './reports.service';

@Controller('reports')
export class ReportsController {
  constructor(private readonly reports: ReportsService) {}

  @Roles('ADMIN')
  @Get('monthly')
  monthly(
    @Query('month') month: string | undefined,
    @CurrentUser() user: AuthUser,
  ) {
    return this.reports.monthly(month, user);
  }

  @Roles('ADMIN')
  @Get('monthly/export')
  async export(
    @Query('month') month: string | undefined,
    @CurrentUser() user: AuthUser,
    @Res() res: Response,
  ) {
    const safeMonth = isValidMonth(month) ? month : currentMonth();
    const csv = await this.reports.exportCsv(safeMonth, user);
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="labelradar-report-${safeMonth}.csv"`,
    );
    res.send(csv);
  }
}
