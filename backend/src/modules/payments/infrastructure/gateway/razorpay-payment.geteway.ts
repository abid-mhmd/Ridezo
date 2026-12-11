import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHmac, timingSafeEqual } from 'node:crypto';
import type {
  CreateGatewayOrderInput,
  CreateGatewayOrderResult,
  IPaymentGateway,
  RefundGatewayPaymentInput,
  RefundGatewayPaymentResult,
  VerifyGatewayPaymentInput,
} from '../../application/ports/payment-gateway.port';

interface RazorpayOrderResponse {
  id: string;
  amount: number;
  currency: string;
}

interface RazorpayRefundResponse {
  id: string;
  status: string;
}

@Injectable()
export class RazorpayPaymentGateway implements IPaymentGateway {
  private readonly _keyId: string;
  private readonly _keySecret: string;
  private readonly _baseUrl = 'https://api.razorpay.com/v1';

  constructor(private readonly _configService: ConfigService) {
    this._keyId = this._configService
      .getOrThrow<string>('RAZORPAY_KEY_ID')
      .trim();
    this._keySecret = this._configService
      .getOrThrow<string>('RAZORPAY_KEY_SECRET')
      .trim();
  }

  getPublicKey(): string {
    return this._keyId;
  }

  async createOrder(
    input: CreateGatewayOrderInput,
  ): Promise<CreateGatewayOrderResult> {
    const response = await fetch(`${this._baseUrl}/orders`, {
      method: 'POST',
      headers: {
        Authorization: this._buildAuthHeader(),
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        amount: input.amountInSubunits,
        currency: input.currency,
        receipt: input.receipt,
        notes: input.notes ?? {},
      }),
    });

    if (!response.ok) {
      throw new ServiceUnavailableException(
        'Unable to create payment order with gateway. Please try again.',
      );
    }

    const data = (await response.json()) as RazorpayOrderResponse;

    return {
      orderId: data.id,
      amountInSubunits: data.amount,
      currency: data.currency,
      keyId: this._keyId,
    };
  }

  verifySignature(input: VerifyGatewayPaymentInput): boolean {
    if (!input.orderId || !input.paymentId || !input.signature) {
      return false;
    }

    const expected = createHmac('sha256', this._keySecret)
      .update(`${input.orderId}|${input.paymentId}`)
      .digest('hex');

    const expectedBuffer = Buffer.from(expected, 'utf8');
    const providedBuffer = Buffer.from(input.signature.trim(), 'utf8');

    if (expectedBuffer.length !== providedBuffer.length) {
      return false;
    }

    return timingSafeEqual(expectedBuffer, providedBuffer);
  }

  async refundPayment(
    input: RefundGatewayPaymentInput,
  ): Promise<RefundGatewayPaymentResult> {
    const response = await fetch(
      `${this._baseUrl}/payments/${encodeURIComponent(input.paymentId)}/refund`,
      {
        method: 'POST',
        headers: {
          Authorization: this._buildAuthHeader(),
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          amount: input.amountInSubunits,
          notes: input.notes ?? {},
        }),
      },
    );

    if (!response.ok) {
      throw new ServiceUnavailableException(
        'Unable to process refund with payment gateway. Please try again.',
      );
    }

    const data = (await response.json()) as RazorpayRefundResponse;

    return {
      refundId: data.id,
      status: data.status,
    };
  }

  private _buildAuthHeader(): string {
    const encoded = Buffer.from(`${this._keyId}:${this._keySecret}`).toString(
      'base64',
    );
    return `Basic ${encoded}`;
  }
}
