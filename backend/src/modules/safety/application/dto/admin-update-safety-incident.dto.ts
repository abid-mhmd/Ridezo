import { IsEnum, IsOptional, IsString, MaxLength } from 'class-validator';

import { SafetyIncidentStatus } from '../../domain/enums/safety.enums';

export class AdminUpdateSafetyIncidentDto {
  @IsEnum(SafetyIncidentStatus)
  status!: SafetyIncidentStatus;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  resolutionNote?: string;
}
