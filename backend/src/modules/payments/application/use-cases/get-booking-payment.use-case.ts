import {
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  BOOKING_REPOSITORY,
  type IBookingRepository,
} from '../../../bookings/domain/repositories/booking.repository';
import type { PaymentEntity } from '../../domain/entities/payment.entity';
import {
  PAYMENT_REPOSITORY,
  type IPaymentRepository,
} from '../../domain/repositories/payment.repository';
import type { IGetBookingPaymentUseCase } from '../interfaces/get-booking-payment.use-case.interface';

@Injectable()
export class GetBookingPaymentUseCase implements IGetBookingPaymentUseCase {
  constructor(
    @Inject(PAYMENT_REPOSITORY)
    private readonly _paymentRepository: IPaymentRepository,
    @Inject(BOOKING_REPOSITORY)
    private readonly _bookingRepository: IBookingRepository,
  ) {}

  async execute(
    bookingId: string,
    userId: string,
  ): Promise<PaymentEntity | null> {
    const booking = await this._bookingRepository.findById(bookingId);

    if (!booking) {
      throw new NotFoundException('Booking not found.');
    }

    if (booking.passengerId !== userId && booking.driverId !== userId) {
      throw new ForbiddenException(
        'You do not have access to this booking payment.',
      );
    }
    return this._paymentRepository.findLatestByBookingId(booking.id);
  }
}
