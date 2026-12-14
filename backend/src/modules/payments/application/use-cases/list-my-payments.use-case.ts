import { Inject, Injectable } from '@nestjs/common';
import {
  PAYMENT_REPOSITORY,
  type IPaymentRepository,
} from '../../domain/repositories/payment.repository';
import type { ListMyPaymentsQueryDto } from '../dto/list-my-payments-query.dto';
import type {
  IListMyPaymentsUseCase,
  ListMyPaymentsResult,
} from '../interfaces/list-my-payments.use-case.interface';

@Injectable()
export class ListMyPaymentsUseCase implements IListMyPaymentsUseCase {
  constructor(
    @Inject(PAYMENT_REPOSITORY)
    private readonly _paymentRepository: IPaymentRepository,
  ) {}

  async execute(
    userId: string,
    query: ListMyPaymentsQueryDto,
  ): Promise<ListMyPaymentsResult> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 10;

    const { payments, total } = await this._paymentRepository.findByUserId(
      userId,
      {
        page,
        limit,
        status: query.status,
        role: query.role,
      },
    );

    return {
      payments,
      pagination: {
        page,
        total,
        limit,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    };
  }
}
