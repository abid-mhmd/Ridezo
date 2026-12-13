import type { PaginationMeta } from '../../../../common/interfaces/api-responce.interface';
import type { PaymentEntity } from '../../domain/entities/payment.entity';
import type { ListMyPaymentsQueryDto } from '../dto/list-my-payments-query.dto';

export const LIST_MY_PAYMENTS_USE_CASE = Symbol('LIST_MY_PAYMENTS_USE_CASE');

export interface ListMyPaymentsResult {
  payments: PaymentEntity[];
  pagination: PaginationMeta;
}

export interface IListMyPaymentsUseCase {
  execute(
    userId: string,
    query: ListMyPaymentsQueryDto,
  ): Promise<ListMyPaymentsResult>;
}
