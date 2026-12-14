import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class VerifyPaymentDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  orderId!: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  paymentId!: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(256)
  signature!: string;
}
