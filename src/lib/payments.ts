import type { AppSettings, CustomerAddress } from '../types';

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => {
      open: () => void;
      on: (event: string, handler: (res: Record<string, unknown>) => void) => void;
    };
  }
}

export function buildUpiDeepLink(params: {
  upiId: string;
  payeeName: string;
  amount: number;
  orderId: string;
  note?: string;
}): string {
  const q = new URLSearchParams({
    pa: params.upiId.trim(),
    pn: params.payeeName.trim() || 'PureEarth',
    am: String(Math.max(1, Math.round(params.amount))),
    cu: 'INR',
    tn: params.note || `PureEarth Booking ${params.orderId}`,
    tr: params.orderId,
  });
  return `upi://pay?${q.toString()}`;
}

export function loadRazorpaySdk(): Promise<boolean> {
  if (window.Razorpay) return Promise.resolve(true);
  return new Promise((resolve) => {
    const existing = document.querySelector('script[data-razorpay-sdk]');
    if (existing) {
      existing.addEventListener('load', () => resolve(Boolean(window.Razorpay)));
      existing.addEventListener('error', () => resolve(false));
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.setAttribute('data-razorpay-sdk', 'true');
    script.onload = () => resolve(Boolean(window.Razorpay));
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export interface RazorpayCheckoutResult {
  status: 'paid' | 'cancelled' | 'failed' | 'needs_sandbox';
  paymentId?: string;
  orderId?: string;
  signature?: string;
  mode: 'live' | 'test';
  message?: string;
}

export async function startRazorpayCheckout(params: {
  settings: AppSettings;
  orderRef: string;
  amountInr: number;
  serviceTitle: string;
  customer: CustomerAddress;
}): Promise<RazorpayCheckoutResult> {
  const { settings, orderRef, amountInr, serviceTitle, customer } = params;
  const keyId = settings.razorpayKeyId.trim();

  // If no Razorpay Key ID is configured yet, tell the UI to open our transparent Test/Sandbox modal
  if (!keyId) {
    return {
      status: 'needs_sandbox',
      mode: settings.razorpayMode,
      message: 'Razorpay Key ID not added yet. Use Sandbox Test Checkout or add your key in Admin > Settings.',
    };
  }

  let serverOrderId: string | undefined;
  const backend = settings.backendUrl.trim().replace(/\/+$/, '');
  if (backend) {
    try {
      const res = await fetch(`${backend}/api/payments/create-order`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount: Math.round(amountInr * 100),
          currency: 'INR',
          receipt: orderRef,
          notes: { service: serviceTitle, city: customer.city },
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as { orderId?: string };
        serverOrderId = data.orderId;
      }
    } catch {
      // Backend unreachable — continue with direct Razorpay key checkout for test mode
    }
  }

  const sdkReady = await loadRazorpaySdk();
  if (!sdkReady || !window.Razorpay) {
    return {
      status: 'failed',
      mode: settings.razorpayMode,
      message: 'Could not load Razorpay Checkout SDK. Check your internet connection or use UPI / Pay on Visit.',
    };
  }

  return new Promise((resolve) => {
    const rzp = new window.Razorpay!({
      key: keyId,
      amount: Math.round(amountInr * 100),
      currency: 'INR',
      name: settings.appName,
      description: serviceTitle,
      image: `${window.location.origin}/brand/pureearth-icon.jpg`,
      order_id: serverOrderId,
      prefill: {
        name: customer.fullName,
        contact: customer.phone.replace(/[^\d+]/g, ''),
      },
      notes: {
        bookingRef: orderRef,
        city: customer.city,
        pincode: customer.pincode,
      },
      theme: {
        color: '#2F7D32',
      },
      modal: {
        ondismiss: () =>
          resolve({
            status: 'cancelled',
            mode: settings.razorpayMode,
            message: 'Payment window closed.',
          }),
      },
      handler: async (response: Record<string, unknown>) => {
        const paymentId = String(response.razorpay_payment_id ?? '');
        const orderId = response.razorpay_order_id ? String(response.razorpay_order_id) : undefined;
        const signature = response.razorpay_signature ? String(response.razorpay_signature) : undefined;

        if (backend && orderId && signature) {
          try {
            const verifyRes = await fetch(`${backend}/api/payments/verify`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                razorpay_order_id: orderId,
                razorpay_payment_id: paymentId,
                razorpay_signature: signature,
              }),
            });
            const verifyJson = (await verifyRes.json()) as { verified?: boolean };
            if (!verifyRes.ok || !verifyJson.verified) {
              resolve({
                status: 'failed',
                mode: settings.razorpayMode,
                message: 'Server signature verification failed. Please contact support.',
              });
              return;
            }
          } catch {
            // Keep failed status honest if live verification could not complete
            if (settings.razorpayMode === 'live') {
              resolve({
                status: 'failed',
                mode: 'live',
                message: 'Payment captured but server verification could not be reached. Save ref: ' + paymentId,
              });
              return;
            }
          }
        }

        resolve({
          status: 'paid',
          paymentId,
          orderId,
          signature,
          mode: settings.razorpayMode,
        });
      },
    });

    rzp.on('payment.failed', (res) => {
      const errObj = (res.error ?? {}) as Record<string, unknown>;
      resolve({
        status: 'failed',
        mode: settings.razorpayMode,
        message: String(errObj.description ?? 'Payment failed. Please retry.'),
      });
    });

    rzp.open();
  });
}
