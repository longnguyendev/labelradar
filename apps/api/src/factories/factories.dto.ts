import {
  IsArray,
  IsDateString,
  IsEnum,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';
import { FactoryRole, FactoryStatus } from '@prisma/client';

export class CreateFactoryDto {
  @IsOptional()
  @IsString()
  slug?: string;

  @IsOptional()
  @IsString()
  taxCode?: string;

  @IsString()
  @MinLength(2)
  @MaxLength(200)
  name: string;

  @IsString()
  @MinLength(2)
  @MaxLength(120)
  province: string;

  @IsOptional()
  @IsString()
  industrialPark?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  certifications?: string[];

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  labelTypesFit?: string[];

  @IsOptional()
  @IsEnum(FactoryStatus)
  status?: FactoryStatus;

  @IsOptional()
  @IsString()
  sourceUrl?: string;

  @IsOptional()
  @IsString()
  notes?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  brandIds?: string[];
}

export class UpdateFactoryDto {
  @IsOptional()
  @IsString()
  slug?: string;

  @IsOptional()
  @IsString()
  taxCode?: string;

  @IsOptional()
  @IsString()
  @MinLength(2)
  name?: string;

  @IsOptional()
  @IsString()
  province?: string;

  @IsOptional()
  @IsString()
  industrialPark?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  certifications?: string[];

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  labelTypesFit?: string[];

  @IsOptional()
  @IsEnum(FactoryStatus)
  status?: FactoryStatus;

  @IsOptional()
  @IsString()
  sourceUrl?: string;

  @IsOptional()
  @IsString()
  notes?: string;
}

export class LinkFactoryBrandDto {
  @IsString()
  brandId: string;

  @IsOptional()
  @IsString()
  relationshipSourceUrl?: string;

  @IsOptional()
  @IsEnum(FactoryRole)
  role?: FactoryRole;

  @IsOptional()
  @IsString()
  labelOpportunity?: string;

  @IsOptional()
  @IsDateString()
  verifiedAt?: string;
}
