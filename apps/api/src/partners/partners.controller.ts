import { Body, Controller, Get, Param, Patch } from '@nestjs/common';
import { UpdatePartnerDto } from './partners.dto';
import { PartnersService } from './partners.service';

@Controller('partners')
export class PartnersController {
  constructor(private readonly partners: PartnersService) {}

  @Get()
  list() {
    return this.partners.list();
  }

  @Get(':brandId')
  get(@Param('brandId') brandId: string) {
    return this.partners.getByBrand(brandId);
  }

  @Patch(':brandId')
  update(@Param('brandId') brandId: string, @Body() dto: UpdatePartnerDto) {
    return this.partners.update(brandId, dto);
  }
}
