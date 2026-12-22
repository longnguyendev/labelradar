import {
  IsBoolean,
  IsDateString,
  IsEnum,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';
import {
  BrandStatus,
  Channel,
  Industry,
  PriorityTrack,
  VnPresenceType,
} from '@prisma/client';

export class CreateBrandDto {
  @IsOptional()
  @IsString()
  @MaxLength(160)
  slug?: string;

  @IsString()
  @MinLength(2)
  @MaxLength(180)
  name: string;

  @IsOptional()
  @IsEnum(Industry)
  industry?: Industry;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  segment?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  country?: string;

  @IsOptional()
  @IsEnum(VnPresenceType)
  vnPresenceType?: VnPresenceType;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  supplierPortalUrl?: string;

  @IsOptional()
  @IsString()
  @MaxLength(7)
  firstSeenMonth?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  sourceUrl?: string;

  @IsOptional()
  @IsEnum(PriorityTrack)
  priorityTrack?: PriorityTrack;

  @IsOptional()
  @IsEnum(BrandStatus)
  status?: BrandStatus;

  @IsOptional()
  @IsString()
  assignedToId?: string;

  @IsOptional()
  @IsString()
  notes?: string;
}

export class UpdateBrandDto {
  @IsOptional()
  @IsString()
  @MaxLength(160)
  slug?: string;

  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(180)
  name?: string;

  @IsOptional()
  @IsEnum(Industry)
  industry?: Industry;

  @IsOptional()
  @IsString()
  segment?: string;

  @IsOptional()
  @IsString()
  country?: string;

  @IsOptional()
  @IsEnum(VnPresenceType)
  vnPresenceType?: VnPresenceType;

  @IsOptional()
  @IsString()
  supplierPortalUrl?: string;

  @IsOptional()
  @IsString()
  sourceUrl?: string;

  @IsOptional()
  @IsEnum(PriorityTrack)
  priorityTrack?: PriorityTrack;

  @IsOptional()
  @IsEnum(BrandStatus)
  status?: BrandStatus;

  @IsOptional()
  @IsString()
  assignedToId?: string;

  @IsOptional()
  @IsString()
  notes?: string;

  @IsOptional()
  @IsString()
  lastVerifiedMonth?: string;
}

export class AssignBrandDto {
  @IsOptional()
  @IsString()
  assignedToId?: string | null;
}

export class CreateActivityDto {
  @IsEnum(Channel)
  channel: Channel;

  @IsString()
  @MinLength(2)
  stage: string;

  @IsOptional()
  @IsString()
  note?: string;

  @IsOptional()
  @IsDateString()
  nextFollowUpDate?: string | null;
}

export class PriorityApprovalDto {
  @IsBoolean()
  approved: boolean;
}
