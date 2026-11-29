import { Type } from 'class-transformer';
import {
  IsInt,
  IsOptional,
  Min,
  Max,
  IsString,
  MaxLength,
  IsIn,
} from 'class-validator';

export class GetMyBookingsQueryDto {
  @IsOptional()
  @IsIn(['all', 'upcoming', 'past'])
  timeFilter?: 'all' | 'upcoming' | 'past';

  @IsOptional()
  @IsString()
  @MaxLength(100)
  search?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page: number = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit: number = 10;
}
