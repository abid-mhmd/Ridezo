import type {
  PaymentGatewayProvider,
  PaymentStatus,
  RefundStatus,
} from '../../domain/enums/peymens.enums';

export interface PaymentRouteSnapshotResponseDto {
  originName: string;
  destinationName: string;
  departureTime: string;
  seatsBooked: number;
}

export interface PaymentRefundResponseDto {
  status: RefundStatus;
  amount: number;
  reason: string | null;
  gatewayRefundId: string | null;
  requestedBy: string | null;
  requestedAt: string | null;
  processedBy: string | null;
  processedAt: string | null;
  adminNote: string | null;
}

export interface PaymentResponseDto {
  id: string;
  bookingId: string;
  rideId: string;
  passengerId: string;
  driverId: string;
  amount: number;
  currency: string;
  provider: PaymentGatewayProvider;
  gatewayOrderId: string;
  gatewayPaymentId: string | null;
  receipt: string;
  status: PaymentStatus;
  failureReason: string | null;
  paidAt: string | null;
  routeSnapshot: PaymentRouteSnapshotResponseDto;
  refund: PaymentRefundResponseDto;
  createdAt: string;
  updatedAt: string;
}

export interface CreatePaymentOrderResponseDto {
  payment: PaymentResponseDto;
  checkout: {
    orderId: string;
    amountInSubunits: number;
    currency: string;
    keyId: string;
  };
}
