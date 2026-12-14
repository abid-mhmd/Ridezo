import { IsMongoId } from 'class-validator';

export class CreatePaymentOrderDto {
  @IsMongoId()
  bookingId!: string;
}
