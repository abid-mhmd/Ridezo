import { Inject, Injectable } from '@nestjs/common';
import {
  PAYMENT_REPOSITORY,
  type IPaymentRepository,
} from '../../../payments/domain/repositories/payment.repository';
import {
  USER_REPOSITORY,
  type IUserRepository,
} from '../../../users/domain/repositories/user.repository';
import type { AdminPaymentQueryDto } from '../dto/admin-payment-query.dto';
import type {
  AdminPaymentItem,
  AdminPaymentUserSummary,
  IListAdminPaymentsUseCase,
  ListAdminPaymentsResult,
} from '../interfaces/list-admin-payments.use-case.interface';

@Injectable()
export class ListAdminPaymentsUseCase implements IListAdminPaymentsUseCase {
  constructor(
    @Inject(PAYMENT_REPOSITORY)
    private readonly _paymentRepository: IPaymentRepository,
    @Inject(USER_REPOSITORY)
    private readonly _userRepository: IUserRepository,
  ) {}

  async execute(query: AdminPaymentQueryDto): Promise<ListAdminPaymentsResult> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 10;

    const { payments, total } = await this._paymentRepository.findAll({
      page,
      limit,
      status: query.status,
      refundStatus: query.refundStatus,
      search: query.search,
    });

    if (payments.length === 0) {
      return {
        items: [],
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.max(1, Math.ceil(total / limit)),
        },
      };
    }

    const userIds = [
      ...new Set(
        payments
          .flatMap((payment) => [
            payment.passengerId,
            payment.driverId,
            payment.refund.requestedBy,
            payment.refund.processedBy,
          ])
          .filter((id): id is string => Boolean(id)),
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

    const items: AdminPaymentItem[] = payments.map((payment) => ({
      payment,
      passenger: userMap.get(payment.passengerId) ?? null,
      driver: userMap.get(payment.driverId) ?? null,
      refundRequestedByUser: payment.refund.requestedBy
        ? (userMap.get(payment.refund.requestedBy) ?? null)
        : null,
      refundProcessedByUser: payment.refund.processedBy
        ? (userMap.get(payment.refund.processedBy) ?? null)
        : null,
    }));

    return {
      items,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    };
  }
}
