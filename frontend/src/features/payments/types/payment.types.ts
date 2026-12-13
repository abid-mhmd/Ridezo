export type PaymentStatus = 'pending' | 'paid' | 'failed' | 'refunded';

export type RefundStatus =
  'none' | 'requested' | 'processed' | 'rejected' | 'failed';

export type PaymentGatewayProvider = 'razorpay';

export interface PaymentRouteSnapshot {
  originName: string;
  destinationName: string;
  departureTime: string;
  seatsBooked: number;
}

export interface PaymentRefundInfo {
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

export interface Payment {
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
  routeSnapshot: PaymentRouteSnapshot;
  refund: PaymentRefundInfo;
  createdAt: string;
  updatedAt: string;
}

export interface CreatePaymentOrderResponse {
  payment: Payment;
  checkout: {
    orderId: string;
    amountInSubunits: number;
    currency: string;
    keyId: string;
  };
}

export interface VerifyPaymentPayload {
  orderId: string;
  paymentId: string;
  signature: string;
}

export interface RequestRefundPayload {
  reason: string;
}

export interface MyPaymentsQuery {
  page?: number;
  limit?: number;
  status?: PaymentStatus | '';
  role?: 'all' | 'passenger' | 'driver';
}
