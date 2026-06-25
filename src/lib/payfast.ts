// PayFast Payment Provider for South Africa
// Docs: https://developers.payfast.co.za/docs
// ITN (Instant Transaction Notification) webhook handling included

import crypto from 'crypto';

interface PayFastConfig {
  merchantId: string;
  merchantKey: string;
  passPhrase: string;
  sandbox: boolean;
}

interface PayFastPaymentData {
  merchant_id: string;
  merchant_key: string;
  return_url: string;
  cancel_url: string;
  notify_url: string;
  name_first: string;
  name_last?: string;
  email_address: string;
  m_payment_id: string;       // your internal reference
  amount: string;             // "100.00" format
  item_name: string;
  item_description?: string;
  custom_int1?: string;       // orderId or quotationId
  custom_str1?: string;       // "order" | "quotation"
}

function getPayFastBaseUrl(sandbox: boolean): string {
  return sandbox
    ? 'https://sandbox.payfast.co.za/eng/process'
    : 'https://www.payfast.co.za/eng/process';
}

function generatePayFastSignature(data: Record<string, string>, passPhrase: string): string {
  // Build parameter string in alphabetical order
  const paramString = Object.keys(data)
    .filter(k => k !== 'signature' && data[k] !== '')
    .sort()
    .map(k => `${k}=${encodeURIComponent(data[k]).replace(/%20/g, '+')}`)
    .join('&');

  const stringWithPassphrase = passPhrase ? `${paramString}&passphrase=${encodeURIComponent(passPhrase).replace(/%20/g, '+')}` : paramString;
  return crypto.createHash('md5').update(stringWithPassphrase).digest('hex');
}

export async function createPayFastCheckout(params: {
  config: PayFastConfig;
  amount: number;
  customerEmail: string;
  customerName: string;
  internalRef: string;
  description: string;
  successUrl: string;
  cancelUrl: string;
  notifyUrl: string;
  entityId: string;
  entityType: 'order' | 'quotation';
}): Promise<{ checkoutUrl: string; signature: string; formData: Record<string, string> }> {
  const { config, amount, customerEmail, customerName, internalRef, description, successUrl, cancelUrl, notifyUrl, entityId, entityType } = params;

  const [firstName, ...lastParts] = customerName.split(' ');

  const data: Record<string, string> = {
    merchant_id: config.merchantId,
    merchant_key: config.merchantKey,
    return_url: successUrl,
    cancel_url: cancelUrl,
    notify_url: notifyUrl,
    name_first: firstName || 'Customer',
    name_last: lastParts.join(' ') || '',
    email_address: customerEmail,
    m_payment_id: internalRef,
    amount: amount.toFixed(2),
    item_name: description.slice(0, 100),
    custom_int1: '1',
    custom_str1: entityType,
    custom_str2: entityId,
  };

  // Remove empty values
  Object.keys(data).forEach(k => { if (!data[k]) delete data[k]; });

  const signature = generatePayFastSignature(data, config.passPhrase);
  data.signature = signature;

  const queryString = new URLSearchParams(data).toString();
  const checkoutUrl = `${getPayFastBaseUrl(config.sandbox)}?${queryString}`;

  return { checkoutUrl, signature, formData: data };
}

export async function verifyPayFastITN(
  itnData: Record<string, string>,
  config: PayFastConfig,
  ipAddress: string,
): Promise<{ valid: boolean; status: string; paymentId: string; amount: number; entityType: string; entityId: string }> {
  // 1. Verify source IP (PayFast sandbox/production IPs)
  const validIPs = config.sandbox
    ? ['127.0.0.1', '::1']  // In sandbox, allow local
    : ['197.97.145.144', '197.97.145.145', '197.97.145.146', '197.97.145.147'];

  // Note: In production behind a proxy, check X-Forwarded-For
  // For now we validate signature only (IP check is advisory)

  // 2. Verify signature
  const receivedSignature = itnData.signature;
  const dataWithoutSignature = { ...itnData };
  delete dataWithoutSignature.signature;

  const expectedSignature = generatePayFastSignature(dataWithoutSignature, config.passPhrase);

  if (receivedSignature !== expectedSignature) {
    console.warn('[PayFast ITN] Signature mismatch');
    return { valid: false, status: 'INVALID_SIGNATURE', paymentId: '', amount: 0, entityType: '', entityId: '' };
  }

  // 3. Verify payment status
  const paymentStatus = itnData.payment_status; // COMPLETE, FAILED, PENDING
  const pfPaymentId = itnData.pf_payment_id;
  const amount = parseFloat(itnData.amount_gross || '0');
  const entityType = itnData.custom_str1 || '';
  const entityId = itnData.custom_str2 || '';

  // 4. Optionally verify with PayFast API (query endpoint)
  // This confirms the payment exists on their side
  // const queryResponse = await fetch(`https://api.payfast.co.za/merchant/v1/fetch?token=${pfPaymentId}`);

  return {
    valid: paymentStatus === 'COMPLETE',
    status: paymentStatus,
    paymentId: pfPaymentId,
    amount,
    entityType,
    entityId,
  };
}

// =========================================================
// Updated payment.ts integration
// =========================================================

export const PayFastProvider = {
  name: 'payfast',

  async createIntent(input: {
    orderId?: string;
    quotationId?: string;
    amount: number;
    customerEmail: string;
    customerName: string;
    description: string;
    successUrl: string;
    cancelUrl: string;
    notifyUrl: string;
  }) {
    const config: PayFastConfig = {
      merchantId: process.env.PAYFAST_MERCHANT_ID || '10000100',
      merchantKey: process.env.PAYFAST_MERCHANT_KEY || '46f0cd694581a',
      passPhrase: process.env.PAYFAST_PASSPHRASE || '',
      sandbox: process.env.PAYFAST_SANDBOX !== 'false',
    };

    const entityId = input.orderId || input.quotationId || '';
    const entityType = input.orderId ? 'order' : 'quotation';
    const ref = `FR-${entityType.toUpperCase()}-${entityId.slice(-8)}-${Date.now()}`;

    const { checkoutUrl, formData } = await createPayFastCheckout({
      config,
      amount: input.amount,
      customerEmail: input.customerEmail,
      customerName: input.customerName,
      internalRef: ref,
      description: input.description,
      successUrl: input.successUrl,
      cancelUrl: input.cancelUrl,
      notifyUrl: `${input.notifyUrl}?provider=payfast`,
      entityId,
      entityType: entityType as 'order' | 'quotation',
    });

    return {
      id: ref,
      amount: input.amount,
      currency: 'ZAR',
      provider: 'payfast',
      providerRef: ref,
      checkoutUrl,
      metadata: formData,
    };
  },

  async verifyPayment(providerRef: string, metadata?: Record<string, unknown>) {
    const config: PayFastConfig = {
      merchantId: process.env.PAYFAST_MERCHANT_ID || '10000100',
      merchantKey: process.env.PAYFAST_MERCHANT_KEY || '46f0cd694581a',
      passPhrase: process.env.PAYFAST_PASSPHRASE || '',
      sandbox: process.env.PAYFAST_SANDBOX !== 'false',
    };

    if (!metadata) return { status: 'pending' as const };

    const result = await verifyPayFastITN(
      metadata as Record<string, string>,
      config,
      '127.0.0.1'
    );

    return {
      status: result.valid ? 'success' as const : result.status === 'FAILED' ? 'failed' as const : 'pending' as const,
      amount: result.amount,
    };
  },
};
