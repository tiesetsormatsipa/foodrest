import { NextRequest, NextResponse } from 'next/server';
import { verifyAndCompletePayment } from '@/lib/payment';
import { prisma } from '@/lib/prisma';

// POST /api/payments/notify — Webhook receiver for payment providers
// PayFast, Yoco, Ozow, etc. call this URL after payment events.
// Always respond 200 quickly; do processing asynchronously.

export async function POST(req: NextRequest) {
  try {
    const body = await req.text();
    const params = new URLSearchParams(body);

    // Detect provider from query string or header
    const provider = req.nextUrl.searchParams.get('provider') || 'test';

    let providerRef: string | null = null;
    let paymentData: Record<string, unknown> = {};

    if (provider === 'payfast') {
      providerRef = params.get('m_payment_id') || params.get('pf_payment_id');
      paymentData = Object.fromEntries(params.entries());
    } else if (provider === 'yoco') {
      const json = JSON.parse(body);
      providerRef = json.id;
      paymentData = json;
    } else if (provider === 'test') {
      const json = JSON.parse(body);
      providerRef = json.providerRef;
      paymentData = json;
    }

    if (!providerRef) {
      return NextResponse.json({ received: true, error: 'No providerRef' }, { status: 200 });
    }

    // Store raw webhook data
    await prisma.payment.updateMany({
      where: { providerRef },
      data: { providerData: paymentData as any },
    });

    // Verify and complete
    await verifyAndCompletePayment(providerRef, provider, paymentData);

    return NextResponse.json({ received: true }, { status: 200 });
  } catch (err) {
    console.error('[POST /api/payments/notify]', err);
    // Always return 200 to acknowledge receipt
    return NextResponse.json({ received: true }, { status: 200 });
  }
}

// GET /api/payments/notify?ref=TEST-xxx&provider=test — Test payment return
export async function GET(req: NextRequest) {
  const providerRef = req.nextUrl.searchParams.get('ref');
  const provider = req.nextUrl.searchParams.get('provider') || 'test';

  if (providerRef) {
    await verifyAndCompletePayment(providerRef, provider).catch(() => {});
  }

  // Redirect to appropriate success page
  const payment = providerRef
    ? await prisma.payment.findFirst({ where: { providerRef } })
    : null;

  if (payment?.orderId) {
    return Response.redirect(new URL(`/orders/${payment.orderId}?payment=success`, req.url));
  }
  if (payment?.quotationId) {
    return Response.redirect(new URL(`/quotations/${payment.quotationId}?payment=success`, req.url));
  }

  return Response.redirect(new URL('/?payment=success', req.url));
}
