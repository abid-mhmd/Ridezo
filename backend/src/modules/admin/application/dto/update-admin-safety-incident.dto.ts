import { IsEnum, IsOptional, IsString, MaxLength } from 'class-validator';

import { SafetyIncidentStatus } from '../../../safety/domain/enums/safety.enums';

export class UpdateAdminSafetyIncidentDto {
  @IsEnum(SafetyIncidentStatus)
  status!: SafetyIncidentStatus;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  resolutionNote?: string;
}
