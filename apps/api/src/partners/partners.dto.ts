import {
  IsArray,
  IsDateString,
  IsEnum,
  IsOptional,
  IsString,
} from 'class-validator';
import { PortalStatus } from '@prisma/client';

export class UpdatePartnerDto {
  @IsOptional()
  @IsString()
  portalUrl?: string;

  @IsOptional()
  @IsString()
  sourcingType?: string;

  @IsOptional()
  @IsArray()
  checklist?: { id: string; label?: string; done?: boolean; note?: string }[];

  @IsOptional()
  @IsDateString()
  deadline?: string | null;

  @IsOptional()
  @IsEnum(PortalStatus)
  status?: PortalStatus;

  @IsOptional()
  @IsString()
  notes?: string;
}
