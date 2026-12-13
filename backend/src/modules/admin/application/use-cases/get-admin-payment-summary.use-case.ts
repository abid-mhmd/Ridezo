import { Inject, Injectable } from '@nestjs/common';
import {
  PAYMENT_REPOSITORY,
  type AdminPaymentSummary,
  type IPaymentRepository,
} from '../../../payments/domain/repositories/payment.repository';
import type { IGetAdminPaymentSummaryUseCase } from '../interfaces/get-admin-payment-summary.use-case.interface';

@Injectable()
export class GetAdminPaymentSummaryUseCase implements IGetAdminPaymentSummaryUseCase {
  constructor(
    @Inject(PAYMENT_REPOSITORY)
    private readonly _paymentRepository: IPaymentRepository,
  ) {}

  async execute(): Promise<AdminPaymentSummary> {
    return this._paymentRepository.getAdminSummary();
  }
}
