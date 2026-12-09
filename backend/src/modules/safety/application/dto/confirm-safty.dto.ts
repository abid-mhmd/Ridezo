import { IsMongoId, IsOptional, IsString, MaxLength } from 'class-validator';

export class ConfirmSafetyDto {
  @IsOptional()
  @IsMongoId()
  incidentId?: string;

  @IsOptional()
  @IsMongoId()
  rideId?: string;

  @IsOptional()
  @IsString()
  @MaxLength(300)
  note?: string;
}
