import { forwardRef, Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { SecurityModule } from '../../infrastructure/redis/security/security.module';
import { BookingsModule } from '../bookings/bookings.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { UsersModule } from '../users/users.module';
import { CREATE_PAYMENT_ORDER_USE_CASE } from './application/interfaces/create-payment-order.use-case.interface';
import { GET_BOOKING_PAYMENT_USE_CASE } from './application/interfaces/get-booking-payment.use-case.interface';
import { LIST_MY_PAYMENTS_USE_CASE } from './application/interfaces/list-my-payments.use-case.interface';
import { REQUEST_REFUND_USE_CASE } from './application/interfaces/request-refund.use-case.interface';
import { VERIFY_PAYMENT_USE_CASE } from './application/interfaces/verify-payment.use-case.interface';
import { PAYMENT_GATEWAY } from './application/ports/payment-gateway.port';
import { CreatePaymentOrderUseCase } from './application/use-cases/create-payment-order.use-case';
import { GetBookingPaymentUseCase } from './application/use-cases/get-booking-payment.use-case';
import { ListMyPaymentsUseCase } from './application/use-cases/list-my-payments.use-case';
import { RequestRefundUseCase } from './application/use-cases/request-refund.use-case';
import { VerifyPaymentUseCase } from './application/use-cases/verify-payment.use-case';
import { PAYMENT_REPOSITORY } from './domain/repositories/payment.repository';
import { RazorpayPaymentGateway } from './infrastructure/gateway/razorpay-payment.geteway';
import { PaymentRepositoryImpl } from './infrastructure/persistance/peyment.reposiotry.impl';
import {
  Payment,
  PaymentSchema,
} from './infrastructure/persistance/payment.shema';
import { PaymentsController } from './presentation/payments.controller';

@Module({
  imports: [
    MongooseModule.forFeature([
      {
        name: Payment.name,
        schema: PaymentSchema,
      },
    ]),
    BookingsModule,
    UsersModule,
    SecurityModule,
    NotificationsModule,
    forwardRef(() => BookingsModule),
  ],
  controllers: [PaymentsController],
  providers: [
    {
      provide: PAYMENT_REPOSITORY,
      useClass: PaymentRepositoryImpl,
    },
    {
      provide: PAYMENT_GATEWAY,
      useClass: RazorpayPaymentGateway,
    },
    {
      provide: CREATE_PAYMENT_ORDER_USE_CASE,
      useClass: CreatePaymentOrderUseCase,
    },
    {
      provide: VERIFY_PAYMENT_USE_CASE,
      useClass: VerifyPaymentUseCase,
    },
    {
      provide: LIST_MY_PAYMENTS_USE_CASE,
      useClass: ListMyPaymentsUseCase,
    },
    {
      provide: GET_BOOKING_PAYMENT_USE_CASE,
      useClass: GetBookingPaymentUseCase,
    },
    {
      provide: REQUEST_REFUND_USE_CASE,
      useClass: RequestRefundUseCase,
    },
  ],
  exports: [PAYMENT_REPOSITORY, PAYMENT_GATEWAY],
})
export class PaymentsModule {}
