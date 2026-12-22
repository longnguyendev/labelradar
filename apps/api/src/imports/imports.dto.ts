import { IsEnum, IsOptional, IsString } from 'class-validator';
import { ImportType } from '@prisma/client';

export class PreviewImportDto {
  @IsEnum(ImportType, { message: 'Loại dữ liệu không hợp lệ.' })
  type: ImportType;

  @IsOptional()
  @IsString()
  month?: string;

  @IsOptional()
  @IsString()
  text?: string;
}
