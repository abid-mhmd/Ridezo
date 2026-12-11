export const PAYMENT_GATEWAY = Symbol('PAYMENT_GATEWAY');

export interface CreateGatewayOrderInput {
  amountInSubunits: number;
  currency: string;
  receipt: string;
  notes?: Record<string, string>;
}

export interface CreateGatewayOrderResult {
  orderId: string;
  amountInSubunits: number;
  currency: string;
  keyId: string;
  sandboxMode: boolean;
}

export interface VerifyGatewayPaymentInput {
  orderId: string;
  paymentId: string;
  signature: string;
}

export interface RefundGatewayPaymentInput {
  paymentId: string;
  amountInSubunits: number;
  notes?: Record<string, string>;
}

export interface RefundGatewayPaymentResult {
  refundId: string;
  status: string;
}

export interface IPaymentGateway {
  createOrder(
    input: CreateGatewayOrderInput,
  ): Promise<CreateGatewayOrderResult>;
  verifySignature(input: VerifyGatewayPaymentInput): boolean;
  refundPayment(
    input: RefundGatewayPaymentInput,
  ): Promise<RefundGatewayPaymentResult>;
  getPublicKey(): string;
  isSandboxMode(): boolean;
}
