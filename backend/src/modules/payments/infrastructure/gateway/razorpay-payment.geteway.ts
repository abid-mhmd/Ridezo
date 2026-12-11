import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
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
  private readonly _sandboxMode: boolean;
  private readonly _baseUrl = 'https://api.razorpay.com/v1';

  constructor(private readonly _configService: ConfigService) {
    const keyId = this._configService.get<string>('RAZORPAY_KEY_ID')?.trim();
    const keySecret = this._configService
      .get<string>('RAZORPAY_KEY_SECRET')
      ?.trim();
    const isProduction =
      this._configService.get<string>('NODE_ENV') === 'production';

    if (keyId && keySecret) {
      this._keyId = keyId;
      this._keySecret = keySecret;
      this._sandboxMode = false;
    } else if (!isProduction) {
      this._keyId = 'rzp_test_ridezo_sandbox';
      this._keySecret = 'ridezo_dev_sandbox_secret';
      this._sandboxMode = true;
    } else {
      throw new Error(
        'RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET are required in production.',
      );
    }
  }

  getPublicKey(): string {
    return this._keyId;
  }
  isSandboxMode(): boolean {
    return this._sandboxMode;
  }

  async createOrder(
    input: CreateGatewayOrderInput,
  ): Promise<CreateGatewayOrderResult> {
    if (this._sandboxMode) {
      const orderId = `order_sandbox_${randomBytes(8).toString('hex')}`;
      return {
        orderId,
        amountInSubunits: input.amountInSubunits,
        currency: input.currency,
        keyId: this._keyId,
        sandboxMode: true,
      };
    }

    const response = await fetch(`${this._baseUrl}/orders`, {
      method: 'POST',
      headers: {
        Autherization: this._buildAuthHeader(),
        'Content-Type': 'application.json',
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
      sandboxMode: false,
    };
  }

  verifySignature(input: VerifyGatewayPaymentInput): boolean {
    if (!input.orderId || !input.paymentId || !input.signature) {
      return false;
    }
    if (
      this._sandboxMode &&
      input.orderId.startsWith('order_sandbox_') &&
      input.signature === 'sandbox_verified'
    ) {
      return true;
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
    if (this._sandboxMode) {
      return {
        refundId: `rfnd_sandbox_${randomBytes(8).toString('hex')}`,
        status: 'processed',
      };
    }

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
