import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Money } from '../../../../common/domain/value-objects/money.vo';
import { BookingStatus } from '../../../bookings/domain/enums/booking.enums';
import {
  BOOKING_REPOSITORY,
  type IBookingRepository,
} from '../../../bookings/domain/repositories/booking.repository';
import { PaymentGatewayProvider } from '../../domain/enums/peymens.enums';
import {
  PAYMENT_REPOSITORY,
  type IPaymentRepository,
} from '../../domain/repositories/payment.repository';
import type { CreatePaymentOrderDto } from '../dto/create-payment-order.dto';
import type {
  CreatePaymentOrderResult,
  ICreatePaymentOrderUseCase,
} from '../interfaces/create-payment-order.use-case.interface';
import {
  PAYMENT_GATEWAY,
  type IPaymentGateway,
} from '../ports/payment-gateway.port';

@Injectable()
export class CreatePaymentOrderUseCase implements ICreatePaymentOrderUseCase {
  constructor(
    @Inject(PAYMENT_REPOSITORY)
    private readonly _paymentRepository: IPaymentRepository,
    @Inject(BOOKING_REPOSITORY)
    private readonly _bookingRepository: IBookingRepository,
    @Inject(PAYMENT_GATEWAY)
    private readonly _paymentGateway: IPaymentGateway,
  ) {}
  async execute(
    passengerId: string,
    dto: CreatePaymentOrderDto,
  ): Promise<CreatePaymentOrderResult> {
    const booking = await this._bookingRepository.findById(dto.bookingId);
    if (!booking) {
      throw new NotFoundException('Booking not found.');
    }

    if (booking.passengerId !== passengerId) {
      throw new ForbiddenException('You can only pay for your own booking.');
    }

    if (
      booking.status !== BookingStatus.ACCEPTED &&
      booking.status !== BookingStatus.COMPLETED
    ) {
      throw new BadRequestException(
        'Payment can only be initiated for an accepted booking.',
      );
    }
    const existingPaid = await this._paymentRepository.findPaidByBookingId(
      booking.id,
    );
    if (existingPaid) {
      throw new ConflictException(
        'Payment has already been completed for this booking.',
      );
    }
    const fare = Money.create(booking.totalPrice);
    if (fare.getAmount() <= 0) {
      throw new BadRequestException(
        'Booking amount must be greater than zero.',
      );
    }
    const amountInSubunits = Math.round(fare.getAmount() * 100);
    const receipt = `rcpt_${booking.id.slice(-12)}_${Date.now().toString().slice(-8)}`;
    const gatewayOrder = await this._paymentGateway.createOrder({
      amountInSubunits,
      currency: fare.getCurrency(),
      receipt,
      notes: {
        bookingId: booking.id,
        rideId: booking.rideId,
        passengerId,
      },
    });
    const payment = await this._paymentRepository.create({
      bookingId: booking.id,
      rideId: booking.rideId,
      passengerId: booking.passengerId,
      driverId: booking.driverId,
      amount: fare.getAmount(),
      currency: gatewayOrder.currency,
      provider: PaymentGatewayProvider.RAZORPAY,
      gatewayOrderId: gatewayOrder.orderId,
      receipt,
      routeSnapshot: {
        originName: booking.rideSnapshot.origin.name,
        destinationName: booking.rideSnapshot.destination.name,
        departureTime: booking.rideSnapshot.departureTime,
        seatsBooked: booking.seatsRequested,
      },
    });

    return {
      payment,
      orderId: gatewayOrder.orderId,
      amountInSubunits: gatewayOrder.amountInSubunits,
      currency: gatewayOrder.currency,
      keyId: gatewayOrder.keyId,
    };
  }
}
