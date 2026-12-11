import {
  PaymentGatewayProvider,
  PaymentStatus,
  RefundStatus,
} from '../enums/peymens.enums';

export interface PaymentRouteSnapshot {
  originName: string;
  destinationName: string;
  departureTime: Date;
  seatsBooked: number;
}

export interface PaymentRefundInfo {
  status: RefundStatus;
  amount: number;
  reason: string | null;
  gatewayRefundId: string | null;
  requestedBy: string | null;
  requestedAt: Date | null;
  processedBy: string | null;
  processedAt: Date | null;
  adminNote: string | null;
}

export interface PaymentEntity {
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
  paidAt: Date | null;
  routeSnapshot: PaymentRouteSnapshot;
  refund: PaymentRefundInfo;
  createdAt: Date;
  updatedAt: Date;
}
