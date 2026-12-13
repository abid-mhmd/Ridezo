import type { AdminPaymentSummary } from '../../../payments/domain/repositories/payment.repository';
import type { PaymentResponseDto } from '../../../payments/presentation/dto/payment-response.dto';

export interface AdminPaymentUserResponseDto {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
}

export interface AdminPaymentResponseDto extends PaymentResponseDto {
  passenger: AdminPaymentUserResponseDto | null;
  driver: AdminPaymentUserResponseDto | null;
  refundRequestedByUser: AdminPaymentUserResponseDto | null;
  refundProcessedByUser: AdminPaymentUserResponseDto | null;
}

export type AdminPaymentSummaryResponseDto = AdminPaymentSummary;
