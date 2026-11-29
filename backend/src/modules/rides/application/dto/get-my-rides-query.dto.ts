import { Type } from 'class-transformer';
import {
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

export type MyRidesTimeFilter = 'all' | 'upcoming' | 'past';

export class GetMyRidesQueryDto {
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page: number = 1;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(50)
  limit: number = 10;

  @IsOptional()
  @IsIn(['all', 'upcoming', 'past'])
  timeFilter?: MyRidesTimeFilter;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  search?: string;
}
