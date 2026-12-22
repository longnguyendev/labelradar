import {
  IsBoolean,
  IsDateString,
  IsEmail,
  IsEnum,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';
import { ContactConfidence, PriorityTrack } from '@prisma/client';

export class CreateContactDto {
  @IsOptional()
  @IsString()
  brandId?: string;

  @IsOptional()
  @IsString()
  factoryId?: string;

  @IsString()
  @MinLength(2)
  @MaxLength(180)
  fullName: string;

  @IsOptional()
  @IsString()
  @MaxLength(180)
  role?: string;

  @IsOptional()
  @IsEmail({}, { message: 'Email đầu mối không hợp lệ.' })
  email?: string;

  @IsOptional()
  @IsString()
  @MaxLength(60)
  phone?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  linkedinUrl?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  sourceUrl?: string;

  @IsOptional()
  @IsEnum(ContactConfidence)
  confidence?: ContactConfidence;

  @IsOptional()
  @IsBoolean()
  isVerified?: boolean;

  @IsOptional()
  @IsEnum(PriorityTrack)
  track?: PriorityTrack;

  @IsOptional()
  @IsDateString()
  verifiedDate?: string;
}

export class UpdateContactDto {
  @IsOptional()
  @IsString()
  brandId?: string | null;

  @IsOptional()
  @IsString()
  factoryId?: string | null;

  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(180)
  fullName?: string;

  @IsOptional()
  @IsString()
  @MaxLength(180)
  role?: string;

  @IsOptional()
  @IsEmail({}, { message: 'Email đầu mối không hợp lệ.' })
  email?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(60)
  phone?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  linkedinUrl?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  sourceUrl?: string | null;

  @IsOptional()
  @IsEnum(ContactConfidence)
  confidence?: ContactConfidence;

  @IsOptional()
  @IsBoolean()
  isVerified?: boolean;

  @IsOptional()
  @IsEnum(PriorityTrack)
  track?: PriorityTrack;

  @IsOptional()
  @IsDateString()
  verifiedDate?: string | null;
}
