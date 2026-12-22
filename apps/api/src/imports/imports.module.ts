import { Module } from '@nestjs/common';
import { DashboardModule } from '../dashboard/dashboard.module';
import { ImportsController } from './imports.controller';
import { ImportsService } from './imports.service';

@Module({
  imports: [DashboardModule],
  controllers: [ImportsController],
  providers: [ImportsService],
})
export class ImportsModule {}
