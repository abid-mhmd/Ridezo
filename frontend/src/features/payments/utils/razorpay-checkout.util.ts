interface RazorpaySuccessResponse {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}

interface RazorpayFailureResponse {
  error?: {
    description?: string;
    reason?: string;
  };
}

interface RazorpayCheckoutOptions {
  key: string;
  amount: number;
  currency: string;
  name: string;
  description: string;
  order_id: string;
  prefill?: {
    name?: string;
    email?: string;
    contact?: string;
  };
  notes?: Record<string, string>;
  theme?: {
    color?: string;
  };
  handler: (response: RazorpaySuccessResponse) => void;
  modal?: {
    ondismiss?: () => void;
  };
}

interface RazorpayInstance {
  open: () => void;
  on: (
    event: 'payment.failed',
    handler: (response: RazorpayFailureResponse) => void,
  ) => void;
}

type RazorpayConstructor = new (
  options: RazorpayCheckoutOptions,
) => RazorpayInstance;

declare global {
  interface Window {
    Razorpay?: RazorpayConstructor;
  }
}

export interface OpenRazorpayParams {
  keyId: string;
  orderId: string;
  amountInSubunits: number;
  currency: string;
  description: string;
  prefill?: {
    name?: string;
    email?: string;
    contact?: string;
  };
  notes?: Record<string, string>;
}

export interface RazorpayCheckoutResult {
  orderId: string;
  paymentId: string;
  signature: string;
}

const RAZORPAY_SCRIPT_URL = 'https://checkout.razorpay.com/v1/checkout.js';

let scriptPromise: Promise<boolean> | null = null;

export function loadRazorpayScript(): Promise<boolean> {
  if (typeof window === 'undefined') {
    return Promise.resolve(false);
  }

  if (window.Razorpay) {
    return Promise.resolve(true);
  }

  if (scriptPromise) {
    return scriptPromise;
  }

  scriptPromise = new Promise<boolean>((resolve) => {
    const existing = document.querySelector<HTMLScriptElement>(
      `script[src="${RAZORPAY_SCRIPT_URL}"]`,
    );

    if (existing) {
      existing.addEventListener('load', () =>
        resolve(Boolean(window.Razorpay)),
      );
      existing.addEventListener('error', () => {
        scriptPromise = null;
        resolve(false);
      });
      return;
    }

    const script = document.createElement('script');
    script.src = RAZORPAY_SCRIPT_URL;
    script.async = true;
    script.onload = () => resolve(Boolean(window.Razorpay));
    script.onerror = () => {
      scriptPromise = null;
      resolve(false);
    };
    document.body.appendChild(script);
  });

  return scriptPromise;
}

export async function openRazorpayCheckout(
  params: OpenRazorpayParams,
): Promise<RazorpayCheckoutResult> {
  const loaded = await loadRazorpayScript();

  if (!loaded || !window.Razorpay) {
    throw new Error(
      'Unable to load Razorpay Checkout. Check your internet connection and try again.',
    );
  }

  const Razorpay = window.Razorpay;

  return new Promise<RazorpayCheckoutResult>((resolve, reject) => {
    let settled = false;

    const instance = new Razorpay({
      key: params.keyId,
      amount: params.amountInSubunits,
      currency: params.currency,
      name: 'Ridezo',
      description: params.description,
      order_id: params.orderId,
      prefill: params.prefill,
      notes: params.notes,
      theme: { color: '#8b78ff' },
      handler: (response) => {
        if (settled) return;
        settled = true;
        resolve({
          orderId: response.razorpay_order_id,
          paymentId: response.razorpay_payment_id,
          signature: response.razorpay_signature,
        });
      },
      modal: {
        ondismiss: () => {
          if (settled) return;
          settled = true;
          reject(new Error('Payment popup was closed before completion.'));
        },
      },
    });

    instance.on('payment.failed', (response) => {
      if (settled) return;
      settled = true;
      reject(
        new Error(
          response.error?.description ||
            'Payment failed at gateway. Please try again.',
        ),
      );
    });

    instance.open();
  });
}
