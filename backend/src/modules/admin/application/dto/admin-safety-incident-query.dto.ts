import { Type } from 'class-transformer';
import { IsEnum, IsInt, IsOptional, IsString, Max, Min } from 'class-validator';

import {
  SafetyIncidentSeverity,
  SafetyIncidentStatus,
  SafetyIncidentType,
} from '../../../safety/domain/enums/safety.enums';

export class AdminSafetyIncidentQueryDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(50)
  limit = 10;

  @IsOptional()
  @IsEnum(SafetyIncidentType)
  type?: SafetyIncidentType;

  @IsOptional()
  @IsEnum(SafetyIncidentStatus)
  status?: SafetyIncidentStatus;

  @IsOptional()
  @IsEnum(SafetyIncidentSeverity)
  severity?: SafetyIncidentSeverity;

  @IsOptional()
  @IsString()
  search?: string;
}
