import { IsMongoId, IsOptional } from 'class-validator';

export class CreateConversationDto {
  @IsMongoId()
  rideId!: string;

  @IsOptional()
  @IsMongoId()
  participantId?: string;
}
