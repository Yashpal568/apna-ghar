import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsObject,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';

export class ListUsersQueryDto {
  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @MaxLength(100)
  q?: string;

  @IsOptional()
  @IsIn(['USER', 'OWNER', 'ADMIN'])
  role?: 'USER' | 'OWNER' | 'ADMIN';

  @IsOptional()
  @IsIn(['active', 'suspended', 'deactivated'])
  status?: 'active' | 'suspended' | 'deactivated';

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number;
}

export class UpdateUserStatusDto {
  @IsIn(['active', 'suspended'])
  status!: 'active' | 'suspended';

  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @MaxLength(500)
  reason!: string;
}

export class ListAdminPropertiesQueryDto {
  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @MaxLength(100)
  q?: string;

  @IsOptional()
  @IsIn(['active', 'hidden_by_owner', 'removed_by_admin', 'deleted'])
  status?: 'active' | 'hidden_by_owner' | 'removed_by_admin' | 'deleted';

  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @MaxLength(100)
  city?: string;

  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @MaxLength(100)
  ownerId?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number;
}

export class ModeratePropertyStatusDto {
  @IsIn(['active', 'hidden_by_owner', 'removed_by_admin'])
  status!: 'active' | 'hidden_by_owner' | 'removed_by_admin';

  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @MaxLength(1000)
  reason!: string;
}

export class ToggleCategoryDto {
  @IsBoolean()
  active!: boolean;
}

export class UpdateCategoryDto {
  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @MaxLength(100)
  label?: string;

  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @MaxLength(8)
  icon?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(1000)
  sortOrder?: number;
}

export class ListAuditLogsQueryDto {
  @IsOptional()
  @IsIn(['user', 'property', 'report', 'category', 'settings', 'plan'])
  targetType?: 'user' | 'property' | 'report' | 'category' | 'settings' | 'plan';

  @IsOptional()
  @IsString()
  action?: string;

  @IsOptional()
  @IsString()
  adminUserId?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number;
}

export class UpdatePlatformSettingsDto {
  @IsOptional()
  @IsBoolean()
  immediatePublishing?: boolean;

  @IsOptional()
  @IsBoolean()
  strictZeroBrokerage?: boolean;

  @IsOptional()
  @IsBoolean()
  privateAttachmentsEnforced?: boolean;

  @IsOptional()
  @IsBoolean()
  rateLimitEnabled?: boolean;

  @IsOptional()
  @IsBoolean()
  autoAuditLogging?: boolean;

  @IsOptional()
  @IsBoolean()
  maintenanceMode?: boolean;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(50)
  maxPhotosPerListing?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(500)
  maxInquiryPerDay?: number;

  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @MaxLength(500)
  reason?: string;

  @IsOptional()
  @Transform(({ value }) => value)
  updatedAt?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(1000)
  allowedAdminsCount?: number;
}

export class PlanFeaturesUpdateDto {
  @IsOptional()
  @IsBoolean()
  zeroBrokerage?: boolean;

  @IsOptional()
  @IsBoolean()
  instantMessaging?: boolean;

  @IsOptional()
  @IsBoolean()
  visitScheduling?: boolean;

  @IsOptional()
  @IsBoolean()
  verifiedBadge?: boolean;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(10000)
  maxActiveListings?: number;
}

export class PlanUpdatesDto {
  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @MaxLength(100)
  name?: string;

  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @MaxLength(200)
  tagline?: string;

  @IsOptional()
  @IsIn(['active', 'launch_included', 'disabled'])
  status?: 'active' | 'launch_included' | 'disabled';

  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @MaxLength(60)
  launchAvailability?: string;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(20)
  @IsString({ each: true })
  @MaxLength(160, { each: true })
  entitlements?: string[];

  @IsOptional()
  @IsObject()
  @ValidateNested()
  @Type(() => PlanFeaturesUpdateDto)
  features?: PlanFeaturesUpdateDto;
}

export class UpdatePlanRequestDto {
  @Transform(({ value }) => (typeof value === 'string' ? value.trim().toLowerCase() : value))
  @IsString()
  @IsNotEmpty()
  @MaxLength(60)
  planId!: string;

  @IsObject()
  @ValidateNested()
  @Type(() => PlanUpdatesDto)
  updates!: PlanUpdatesDto;

  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @MaxLength(500)
  reason?: string;
}
