import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Query,
  Res,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ImportType } from '@prisma/client';
import { Response } from 'express';
import { AuthUser, CurrentUser } from '../auth/current-user.decorator';
import { PreviewImportDto } from './imports.dto';
import { ImportsService } from './imports.service';

@Controller('imports')
export class ImportsController {
  constructor(private readonly imports: ImportsService) {}

  @Get('template')
  template(@Query('type') type: string, @Res() res: Response) {
    const safeType =
      type && ['BRANDS', 'FACTORIES', 'CONTACTS'].includes(type.toUpperCase())
        ? (type.toUpperCase() as ImportType)
        : 'BRANDS';
    const csv = this.imports.template(safeType);
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="labelradar-template-${safeType.toLowerCase()}.csv"`,
    );
    res.send(csv);
  }

  @Get()
  list(@CurrentUser() user: AuthUser) {
    return this.imports.list(user);
  }

  @Post('preview')
  @UseInterceptors(FileInterceptor('file'))
  preview(
    @Body() body: PreviewImportDto,
    @UploadedFile() file: Express.Multer.File,
    @CurrentUser() user: AuthUser,
  ) {
    return this.imports.preview(body.type, body.month, body.text, file, user);
  }

  @Get(':id')
  get(@Param('id') id: string, @CurrentUser() user: AuthUser) {
    return this.imports.get(id, user);
  }

  @Post(':id/commit')
  commit(@Param('id') id: string, @CurrentUser() user: AuthUser) {
    return this.imports.commit(id, user);
  }

  @Post(':id/cancel')
  cancel(@Param('id') id: string, @CurrentUser() user: AuthUser) {
    return this.imports.cancel(id, user);
  }
}
