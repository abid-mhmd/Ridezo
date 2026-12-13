import { IsIn, IsOptional, IsString, MaxLength } from 'class-validator';

export class ProcessAdminRefundDto {
  @IsIn(['approve', 'reject'])
  decision!: 'approve' | 'reject';

  @IsOptional()
  @IsString()
  @MaxLength(500)
  adminNote?: string;
}
