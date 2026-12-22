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
import { CreateActivityDto } from '../brands/brands.dto';
import {
  CreateFactoryDto,
  LinkFactoryBrandDto,
  UpdateFactoryDto,
} from './factories.dto';
import { FactoriesService } from './factories.service';

@Controller('factories')
export class FactoriesController {
  constructor(private readonly factories: FactoriesService) {}

  @Get()
  list(@Query() query: Record<string, string | undefined>) {
    return this.factories.list(query);
  }

  @Get(':id')
  get(@Param('id') id: string) {
    return this.factories.get(id);
  }

  @Post()
  create(@Body() dto: CreateFactoryDto) {
    return this.factories.create(dto);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdateFactoryDto) {
    return this.factories.update(id, dto);
  }

  @Roles('ADMIN')
  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.factories.remove(id);
  }

  @Post(':id/brands')
  linkBrand(
    @Param('id') id: string,
    @Body() dto: LinkFactoryBrandDto,
  ) {
    return this.factories.linkBrand(id, dto);
  }

  @Delete(':id/brands/:brandId')
  unlinkBrand(
    @Param('id') id: string,
    @Param('brandId') brandId: string,
  ) {
    return this.factories.unlinkBrand(id, brandId);
  }

  @Post(':id/activities')
  addActivity(
    @Param('id') id: string,
    @Body() dto: CreateActivityDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.factories.createActivity(id, dto, user.id);
  }
}
