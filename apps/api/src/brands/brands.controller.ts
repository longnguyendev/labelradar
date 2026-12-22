import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { AuthUser, CurrentUser } from '../auth/current-user.decorator';
import { Roles } from '../auth/roles.decorator';
import {
  AssignBrandDto,
  CreateActivityDto,
  CreateBrandDto,
  PriorityApprovalDto,
  UpdateBrandDto,
} from './brands.dto';
import { BrandsService } from './brands.service';

@Controller('brands')
export class BrandsController {
  constructor(private readonly brands: BrandsService) {}

  @Get()
  list(@Query() query: Record<string, string | undefined>) {
    return this.brands.list(query);
  }

  @Get('meta')
  meta() {
    return this.brands.meta();
  }

  @Get(':id')
  get(@Param('id') id: string) {
    return this.brands.get(id);
  }

  @Post()
  create(@Body() dto: CreateBrandDto, @CurrentUser() user: AuthUser) {
    return this.brands.create(dto);
  }

  @Patch(':id')
  update(
    @Param('id') id: string,
    @Body() dto: UpdateBrandDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.brands.update(id, dto, user);
  }

  @Roles('ADMIN')
  @Patch(':id/assign')
  assign(@Param('id') id: string, @Body() dto: AssignBrandDto) {
    return this.brands.assign(id, dto);
  }

  @Roles('ADMIN')
  @Patch(':id/priority-approval')
  priorityApproval(
    @Param('id') id: string,
    @Body() dto: PriorityApprovalDto,
  ) {
    return this.brands.setPriorityApproval(id, dto.approved);
  }

  @Roles('ADMIN')
  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.brands.remove(id);
  }

  @Post(':id/activities')
  addActivity(
    @Param('id') id: string,
    @Body() dto: CreateActivityDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.brands.addActivity(id, dto, user);
  }

  @Delete(':id/activities/:activityId')
  removeActivity(
    @Param('id') id: string,
    @Param('activityId') activityId: string,
  ) {
    return this.brands.removeActivity(id, activityId);
  }
}
