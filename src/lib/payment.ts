import type { CreatePaymentInput, PaymentIntent } from '@/types';
import { prisma } from './prisma';
import { PayFastProvider } from './payfast';

const PaymentStatus = {
  PENDING: 'PENDING', PROCESSING: 'PROCESSING', COMPLETED: 'COMPLETED',
  FAILED: 'FAILED', REFUNDED: 'REFUNDED', CANCELED: 'CANCELED',
} as const;
type PaymentStatus = typeof PaymentStatus[keyof typeof PaymentStatus];

// =========================================================
// PAYMENT PROVIDER INTERFACE
// Implement this interface for any payment provider:
// PayFast, Yoco, Ozow, Peach Payments, etc.
// =========================================================

interface PaymentProvider {
  name: string;
  createIntent(input: CreatePaymentInput): Promise<PaymentIntent>;
  verifyPayment(providerRef: string, metadata?: Record<string, unknown>): Promise<{ status: 'success' | 'failed' | 'pending'; amount?: number }>;
  refundPayment?(providerRef: string, amount: number): Promise<boolean>;
}

// =========================================================
// TEST PROVIDER (development / demo)
// Replace with a real provider for production
// =========================================================

class TestPaymentProvider implements PaymentProvider {
  name = 'test';

  async createIntent(input: CreatePaymentInput): Promise<PaymentIntent> {
    // Simulate a payment intent
    const ref = `TEST-${Date.now()}`;
    return {
      id: ref,
      amount: input.amount,
      currency: input.currency || 'ZAR',
      provider: 'test',
      providerRef: ref,
      checkoutUrl: `${process.env.NEXT_PUBLIC_APP_URL}/checkout/test-payment?ref=${ref}&amount=${input.amount}&success=${encodeURIComponent(input.successUrl)}&cancel=${encodeURIComponent(input.cancelUrl)}`,
      metadata: input.metadata,
    };
  }

  async verifyPayment(providerRef: string): Promise<{ status: 'success' | 'failed' | 'pending'; amount?: number }> {
    // In test mode, any ref that starts with TEST- is considered successful
    if (providerRef.startsWith('TEST-')) {
      return { status: 'success' };
    }
    return { status: 'failed' };
  }

  async refundPayment(providerRef: string, amount: number): Promise<boolean> {
    console.log(`[TEST] Refunding ${amount} ZAR for ${providerRef}`);
    return true;
  }
}

// =========================================================
// PAYFAST PROVIDER STUB
// Uncomment and implement when ready
// =========================================================
/*
class PayFastProvider implements PaymentProvider {
  name = 'payfast';
  private merchantId = process.env.PAYFAST_MERCHANT_ID!;
  private merchantKey = process.env.PAYFAST_MERCHANT_KEY!;
  private passPhrase = process.env.PAYFAST_PASSPHRASE || '';
  private sandbox = process.env.PAYFAST_SANDBOX === 'true';
  private baseUrl = this.sandbox ? 'https://sandbox.payfast.co.za/eng/process' : 'https://www.payfast.co.za/eng/process';

  async createIntent(input: CreatePaymentInput): Promise<PaymentIntent> {
    // Build PayFast payment data & signature
    // See: https://developers.payfast.co.za/docs
    const ref = `FR-${Date.now()}`;
    // ... implementation
    return { id: ref, amount: input.amount, currency: 'ZAR', provider: 'payfast', providerRef: ref, checkoutUrl: this.baseUrl };
  }

  async verifyPayment(providerRef: string, metadata?: Record<string, unknown>): Promise<{ status: 'success' | 'failed' | 'pending' }> {
    // Verify PayFast ITN (Instant Transaction Notification) signature
    return { status: 'success' };
  }
}
*/

// =========================================================
// YOCO PROVIDER STUB
// =========================================================
/*
class YocoProvider implements PaymentProvider {
  name = 'yoco';
  private secretKey = process.env.YOCO_SECRET_KEY!;

  async createIntent(input: CreatePaymentInput): Promise<PaymentIntent> {
    const response = await fetch('https://payments.yoco.com/api/checkouts', {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${this.secretKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        amount: Math.round(input.amount * 100), // Yoco uses cents
        currency: input.currency || 'ZAR',
        successUrl: input.successUrl,
        cancelUrl: input.cancelUrl,
        metadata: input.metadata,
      }),
    });
    const data = await response.json();
    return { id: data.id, amount: input.amount, currency: 'ZAR', provider: 'yoco', providerRef: data.id, checkoutUrl: data.redirectUrl };
  }

  async verifyPayment(providerRef: string): Promise<{ status: 'success' | 'failed' | 'pending' }> {
    const response = await fetch(`https://payments.yoco.com/api/checkouts/${providerRef}`, {
      headers: { 'Authorization': `Bearer ${this.secretKey}` },
    });
    const data = await response.json();
    return { status: data.status === 'successful' ? 'success' : data.status === 'pending' ? 'pending' : 'failed' };
  }
}
*/

// =========================================================
// PROVIDER REGISTRY — swap active provider here
// =========================================================

const providers: Record<string, PaymentProvider> = {
  test: new TestPaymentProvider(),
  payfast: PayFastProvider as unknown as PaymentProvider,
  // yoco: new YocoProvider(),
};

function getProvider(name = 'test'): PaymentProvider {
  const provider = providers[name];
  if (!provider) throw new Error(`Payment provider "${name}" not configured`);
  return provider;
}

function calculatePlatformSplit(subtotal: number) {
  const commissionRate = Number(process.env.FOODREST_COMMISSION_RATE || 0.15);
  const commissionAmount = Math.round(subtotal * commissionRate * 100) / 100;
  const restaurantPayoutAmount = Math.max(0, Math.round((subtotal - commissionAmount) * 100) / 100);
  return { commissionRate, commissionAmount, restaurantPayoutAmount };
}

async function applyCompletedPaymentEffects(paymentId: string) {
  const payment = await prisma.payment.findUnique({
    where: { id: paymentId },
    include: {
      order: { select: { id: true, restaurantId: true, subtotal: true } },
      quotation: { select: { id: true, restaurantId: true, subtotal: true, eventDate: true } },
    },
  });

  if (!payment || payment.status === PaymentStatus.COMPLETED) return;

  const entity = payment.order || payment.quotation;
  if (!entity) return;

  const { commissionRate, commissionAmount, restaurantPayoutAmount } = calculatePlatformSplit(entity.subtotal);

  await prisma.$transaction(async (tx) => {
    await tx.payment.update({
      where: { id: payment.id },
      data: {
        status: PaymentStatus.COMPLETED,
        platformCommissionRate: commissionRate,
        commissionAmount,
        restaurantPayoutAmount,
      },
    });

    await tx.restaurantBalance.upsert({
      where: { restaurantId: entity.restaurantId },
      update: {
        grossRevenue: { increment: payment.amount },
        commissionTotal: { increment: commissionAmount },
        pendingPayoutAmount: { increment: restaurantPayoutAmount },
        lastCalculatedAt: new Date(),
      },
      create: {
        restaurantId: entity.restaurantId,
        grossRevenue: payment.amount,
        commissionTotal: commissionAmount,
        pendingPayoutAmount: restaurantPayoutAmount,
      },
    });

    if (payment.orderId) {
      await tx.order.update({ where: { id: payment.orderId }, data: { status: 'CONFIRMED', confirmedAt: new Date() } });
    }

    if (payment.quotationId) {
      await tx.quotation.update({
        where: { id: payment.quotationId },
        data: { status: 'PAID', scheduledAt: payment.quotation?.eventDate || undefined },
      });
    }
  });
}

// =========================================================
// PUBLIC API
// =========================================================

export async function createOrderPayment(
  orderId: string,
  amount: number,
  customerEmail: string,
  customerName: string,
  providerName = 'test',
): Promise<PaymentIntent> {
  const provider = getProvider(providerName);
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL;
  const order = await prisma.order.findUnique({ where: { id: orderId }, select: { subtotal: true } });
  const { commissionRate, commissionAmount, restaurantPayoutAmount } = calculatePlatformSplit(order?.subtotal || amount);

  const intent = await provider.createIntent({
    orderId,
    amount,
    customerEmail,
    customerName,
    description: `Foodrest Order`,
    successUrl: `${baseUrl}/orders/${orderId}?payment=success`,
    cancelUrl: `${baseUrl}/orders/${orderId}?payment=canceled`,
    notifyUrl: `${baseUrl}/api/payments/notify`,
    metadata: { orderId },
  });

  // Persist payment record
  await prisma.payment.upsert({
    where: { orderId },
    update: {
      status: PaymentStatus.PROCESSING,
      provider: intent.provider,
      providerRef: intent.providerRef,
      checkoutUrl: intent.checkoutUrl,
      providerData: intent.metadata as any,
      platformCommissionRate: commissionRate,
      commissionAmount,
      restaurantPayoutAmount,
    },
    create: {
      orderId,
      amount,
      currency: 'ZAR',
      status: PaymentStatus.PROCESSING,
      provider: intent.provider,
      providerRef: intent.providerRef,
      checkoutUrl: intent.checkoutUrl,
      providerData: intent.metadata as any,
      platformCommissionRate: commissionRate,
      commissionAmount,
      restaurantPayoutAmount,
    },
  });

  return intent;
}

export async function createQuotationPayment(
  quotationId: string,
  amount: number,
  customerEmail: string,
  customerName: string,
  providerName = 'test',
): Promise<PaymentIntent> {
  const provider = getProvider(providerName);
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL;
  const quotation = await prisma.quotation.findUnique({ where: { id: quotationId }, select: { subtotal: true } });
  const { commissionRate, commissionAmount, restaurantPayoutAmount } = calculatePlatformSplit(quotation?.subtotal || amount);

  const intent = await provider.createIntent({
    quotationId,
    amount,
    customerEmail,
    customerName,
    description: `Foodrest Quotation`,
    successUrl: `${baseUrl}/quotations/${quotationId}?payment=success`,
    cancelUrl: `${baseUrl}/quotations/${quotationId}?payment=canceled`,
    notifyUrl: `${baseUrl}/api/payments/notify`,
    metadata: { quotationId },
  });

  await prisma.payment.upsert({
    where: { quotationId },
    update: {
      status: PaymentStatus.PROCESSING,
      provider: intent.provider,
      providerRef: intent.providerRef,
      checkoutUrl: intent.checkoutUrl,
      platformCommissionRate: commissionRate,
      commissionAmount,
      restaurantPayoutAmount,
    },
    create: {
      quotationId,
      amount,
      currency: 'ZAR',
      status: PaymentStatus.PROCESSING,
      provider: intent.provider,
      providerRef: intent.providerRef,
      checkoutUrl: intent.checkoutUrl,
      platformCommissionRate: commissionRate,
      commissionAmount,
      restaurantPayoutAmount,
    },
  });

  return intent;
}

export async function verifyAndCompletePayment(
  providerRef: string,
  providerName: string,
  metadata?: Record<string, unknown>,
): Promise<{ success: boolean; status: string }> {
  const provider = getProvider(providerName);
  const result = await provider.verifyPayment(providerRef, metadata);

  const newStatus =
    result.status === 'success' ? PaymentStatus.COMPLETED :
    result.status === 'failed' ? PaymentStatus.FAILED :
    PaymentStatus.PROCESSING;

  const payment = await prisma.payment.findFirst({ where: { providerRef } });
  if (!payment) return { success: false, status: 'not_found' };

  if (result.status === 'success') {
    await applyCompletedPaymentEffects(payment.id);
  } else {
    await prisma.payment.update({ where: { id: payment.id }, data: { status: newStatus } });
  }

  return { success: result.status === 'success', status: result.status };
}
