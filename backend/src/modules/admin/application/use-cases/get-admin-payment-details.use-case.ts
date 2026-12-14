import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import {
  PAYMENT_REPOSITORY,
  type IPaymentRepository,
} from '../../../payments/domain/repositories/payment.repository';
import {
  USER_REPOSITORY,
  type IUserRepository,
} from '../../../users/domain/repositories/user.repository';
import type { IGetAdminPaymentDetailsUseCase } from '../interfaces/get-admin-payment-details.use-case.interface';
import type {
  AdminPaymentItem,
  AdminPaymentUserSummary,
} from '../interfaces/list-admin-payments.use-case.interface';

@Injectable()
export class GetAdminPaymentDetailsUseCase implements IGetAdminPaymentDetailsUseCase {
  constructor(
    @Inject(PAYMENT_REPOSITORY)
    private readonly _paymentRepository: IPaymentRepository,
    @Inject(USER_REPOSITORY)
    private readonly _userRepository: IUserRepository,
  ) {}

  async execute(paymentId: string): Promise<AdminPaymentItem> {
    const payment = await this._paymentRepository.findById(paymentId);

    if (!payment) {
      throw new NotFoundException('Payment not found.');
    }

    const userIds = [
      ...new Set(
        [
          payment.passengerId,
          payment.driverId,
          payment.refund.requestedBy,
          payment.refund.processedBy,
        ].filter((id): id is string => Boolean(id)),
      ),
    ];

    const users =
      userIds.length > 0 ? await this._userRepository.findByIds(userIds) : [];

    const userMap = new Map<string, AdminPaymentUserSummary>(
      users.map((user) => [
        user.id,
        {
          id: user.id,
          firstName: user.firstName,
          lastName: user.lastName ?? '',
          email: user.email,
          phone: user.phone,
        },
      ]),
    );

    return {
      payment,
      passenger: userMap.get(payment.passengerId) ?? null,
      driver: userMap.get(payment.driverId) ?? null,
      refundRequestedByUser: payment.refund.requestedBy
        ? (userMap.get(payment.refund.requestedBy) ?? null)
        : null,
      refundProcessedByUser: payment.refund.processedBy
        ? (userMap.get(payment.refund.processedBy) ?? null)
        : null,
    };
  }
}
