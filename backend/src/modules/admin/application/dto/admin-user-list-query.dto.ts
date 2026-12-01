import { Transform, Type } from 'class-transformer';
import {
  IsInt,
  IsOptional,
  IsBoolean,
  IsString,
  MaxLength,
  IsEnum,
  Min,
  Max,
} from 'class-validator';
import {
  AccountStatus,
  IdentityVerificationStatus,
} from '../../../users/domain/enums/user.enums';
export class AdminUserListQueryDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit = 10;

  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @MaxLength(100)
  search?: string;
  @IsOptional()
  @IsEnum(AccountStatus)
  accountStatus?: AccountStatus;

  @IsOptional()
  @IsEnum(IdentityVerificationStatus)
  kycStatus?: IdentityVerificationStatus;

  @IsOptional()
  @Transform(({ value }) => {
    if (value === 'true' || value === true) return true;
    if (value === 'false' || value === false) return false;
    return undefined;
  })
  @IsBoolean()
  emailVerified?: boolean;
}
