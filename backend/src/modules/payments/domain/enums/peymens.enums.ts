export enum PaymentStatus {
  PENDING = 'pending',
  PAID = 'paid',
  FAILED = 'failed',
  REFUNDED = 'refunded',
}

export enum RefundStatus {
  NONE = 'none',
  REQUESTED = 'requested',
  PROCESSED = 'processed',
  REJECTED = 'rejected',
  FAILED = 'failed',
}

export enum PaymentGatewayProvider {
  RAZORPAY = 'razorpay',
}
