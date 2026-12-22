import { Controller, Get, Post, Body, Query } from '@nestjs/common';
import { AuthUser, CurrentUser } from '../auth/current-user.decorator';
import { Roles } from '../auth/roles.decorator';
import { DashboardService } from './dashboard.service';

@Controller('dashboard')
export class DashboardController {
  constructor(private readonly dashboard: DashboardService) {}

  @Get()
  get(
    @Query('month') month: string | undefined,
    @CurrentUser() user: AuthUser,
  ) {
    return this.dashboard.getDashboard(month, user);
  }

  @Roles('ADMIN')
  @Post('snapshot')
  snapshot(@Body('month') month: string) {
    return this.dashboard.captureSnapshot(month);
  }
}
