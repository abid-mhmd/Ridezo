import {
  IsEnum,
  IsMongoId,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';

import {
  SafetyIncidentCategory,
  SafetyIncidentSeverity,
} from '../../domain/enums/safety.enums';

export class CreateSafetyReportDto {
  @IsOptional()
  @IsMongoId()
  rideId?: string;

  @IsOptional()
  @IsMongoId()
  reportedUserId?: string;

  @IsEnum(SafetyIncidentCategory)
  category!: SafetyIncidentCategory;

  @IsOptional()
  @IsEnum(SafetyIncidentSeverity)
  severity?: SafetyIncidentSeverity;

  @IsString()
  @IsNotEmpty()
  @MinLength(10)
  @MaxLength(1000)
  description!: string;

  @IsOptional()
  @IsNumber()
  @Min(-90)
  @Max(90)
  lat?: number;

  @IsOptional()
  @IsNumber()
  @Min(-180)
  @Max(180)
  lng?: number;

  @IsOptional()
  @IsString()
  @MaxLength(250)
  address?: string;
}
