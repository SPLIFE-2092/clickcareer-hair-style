/**
 * Future Cashfree Payment Hook
 * Isolates payment initiation behind a clean interface.
 * Switching from MANUAL_UPI to Cashfree or others requires changing ONLY this module.
 */

export interface OrderPaymentSessionRequest {
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  totalAmountInr: number;
  returnUrl?: string;
  notifyUrl?: string;
}

export interface PaymentSessionResponse {
  paymentMethod: 'MANUAL_UPI' | 'CASHFREE';
  paymentSessionId?: string;
  paymentUrl?: string;
  instructions?: {
    upiId: string;
    qrNote: string;
    whatsappNumber: string;
  };
}

export async function createPaymentSession(
  request: OrderPaymentSessionRequest,
  gateway: 'MANUAL_UPI' | 'CASHFREE' = 'MANUAL_UPI',
  cashfreeCredentials?: { appId: string; secretKey: string; env?: 'TEST' | 'PROD' }
): Promise<PaymentSessionResponse> {
  if (gateway === 'CASHFREE' && cashfreeCredentials?.appId && cashfreeCredentials?.secretKey) {
    // When activating Cashfree in production:
    // const cfBase = cashfreeCredentials.env === 'PROD' ? 'https://api.cashfree.com/pg' : 'https://sandbox.cashfree.com/pg';
    // const res = await fetch(`${cfBase}/orders`, { ... });
    // return { paymentMethod: 'CASHFREE', paymentSessionId: res.payment_session_id, paymentUrl: ... };
    console.log('[Payments] Cashfree gateway selected. Ready for integration.');
  }

  // Default ₹0-fee Manual UPI with instant WhatsApp Confirmation
  return {
    paymentMethod: 'MANUAL_UPI',
    instructions: {
      upiId: 'shamimhairwig@upi',
      qrNote: 'Send screenshot on WhatsApp with Order # to dispatch immediately',
      whatsappNumber: '919876543210'
    }
  };
}
