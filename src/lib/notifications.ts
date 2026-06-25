import { prisma } from './prisma';
import type { NotificationType as PrismaNotificationType } from '@prisma/client';

const NotificationType = {
  ORDER_CONFIRMATION: 'ORDER_CONFIRMATION', ORDER_STATUS_UPDATE: 'ORDER_STATUS_UPDATE',
  QUOTATION_RECEIVED: 'QUOTATION_RECEIVED', QUOTATION_UPDATED: 'QUOTATION_UPDATED',
  QUOTATION_ACCEPTED: 'QUOTATION_ACCEPTED', QUOTATION_DECLINED: 'QUOTATION_DECLINED',
  PAYMENT_STATUS: 'PAYMENT_STATUS', BUSINESS_APPROVED: 'BUSINESS_APPROVED',
  BUSINESS_REJECTED: 'BUSINESS_REJECTED', BUSINESS_SUSPENDED: 'BUSINESS_SUSPENDED',
  SYSTEM_MESSAGE: 'SYSTEM_MESSAGE', REVIEW_RECEIVED: 'REVIEW_RECEIVED',
} as const;
type NotificationType = typeof NotificationType[keyof typeof NotificationType];
import type { NotificationPayload } from '@/types';

// =========================================================
// IN-APP NOTIFICATIONS
// =========================================================

export async function createNotification(payload: NotificationPayload): Promise<void> {
  try {
    await prisma.notification.create({
      data: {
        userId: payload.userId,
        type: payload.type as PrismaNotificationType,
        title: payload.title,
        message: payload.message,
        data: payload.data as any,
      },
    });
  } catch (err) {
    console.error('[Notification] Failed to create in-app notification:', err);
  }
}

export async function createBulkNotifications(payloads: NotificationPayload[]): Promise<void> {
  try {
    await prisma.notification.createMany({
      data: payloads.map((p) => ({
        userId: p.userId,
        type: p.type as PrismaNotificationType,
        title: p.title,
        message: p.message,
        data: p.data as any,
      })),
    });
  } catch (err) {
    console.error('[Notification] Bulk create failed:', err);
  }
}

// =========================================================
// EMAIL NOTIFICATIONS — Resend (https://resend.com)
// =========================================================
// Resend's HTTP API is called directly via fetch — no SDK dependency needed.
// Set RESEND_API_KEY and EMAIL_FROM in .env.local to activate real sending.
// Without a key, emails are logged to the console (safe default for local dev).

interface EmailPayload {
  to: string;
  subject: string;
  html: string;
  text?: string;
}

export async function sendEmail(payload: EmailPayload): Promise<{ sent: boolean; error?: string }> {
  const apiKey = process.env.RESEND_API_KEY;
  const fromAddress = process.env.EMAIL_FROM || 'Foodrest <notifications@foodrest.co.za>';

  if (!apiKey) {
    console.log(`[Email] No RESEND_API_KEY configured — logging instead of sending.`);
    console.log(`[Email] To: ${payload.to} | Subject: "${payload.subject}"`);
    return { sent: false, error: 'RESEND_API_KEY not configured' };
  }

  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: fromAddress,
        to: [payload.to],
        subject: payload.subject,
        html: payload.html,
        text: payload.text,
      }),
    });

    if (!res.ok) {
      const errBody = await res.text().catch(() => '');
      console.error(`[Email] Resend API error (${res.status}):`, errBody);
      return { sent: false, error: `Resend API returned ${res.status}` };
    }

    return { sent: true };
  } catch (err: any) {
    console.error('[Email] Failed to send via Resend:', err);
    return { sent: false, error: err.message };
  }
}

// =========================================================
// SMS NOTIFICATIONS — BulkSMS South Africa (https://www.bulksms.com)
// =========================================================
// BulkSMS's HTTP API is called directly via fetch — no SDK dependency needed.
// Set BULKSMS_USERNAME and BULKSMS_PASSWORD in .env.local to activate.
// Without credentials, SMS messages are logged to the console.

export async function sendSMS(to: string, message: string): Promise<{ sent: boolean; error?: string }> {
  const username = process.env.BULKSMS_USERNAME;
  const password = process.env.BULKSMS_PASSWORD;

  if (!username || !password) {
    console.log(`[SMS] No BulkSMS credentials configured — logging instead of sending.`);
    console.log(`[SMS] To: ${to} | Message: "${message}"`);
    return { sent: false, error: 'BulkSMS credentials not configured' };
  }

  // Normalize SA numbers to international format (27XXXXXXXXX) for BulkSMS
  const normalizedNumber = to.startsWith('0')
    ? `27${to.slice(1)}`
    : to.startsWith('+27')
    ? to.slice(1)
    : to;

  try {
    const credentials = Buffer.from(`${username}:${password}`).toString('base64');
    const res = await fetch('https://api.bulksms.com/v1/messages', {
      method: 'POST',
      headers: {
        Authorization: `Basic ${credentials}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ to: normalizedNumber, body: message }),
    });

    if (!res.ok) {
      const errBody = await res.text().catch(() => '');
      console.error(`[SMS] BulkSMS API error (${res.status}):`, errBody);
      return { sent: false, error: `BulkSMS API returned ${res.status}` };
    }

    return { sent: true };
  } catch (err: any) {
    console.error('[SMS] Failed to send via BulkSMS:', err);
    return { sent: false, error: err.message };
  }
}

// =========================================================
// DOMAIN-SPECIFIC NOTIFICATION HELPERS
// =========================================================

export async function notifyOrderConfirmation(params: {
  customerId: string;
  customerEmail: string;
  customerPhone?: string | null;
  customerName: string;
  orderNumber: string;
  orderId: string;
  restaurantName: string;
  total: number;
  serviceType: string;
}): Promise<void> {
  const { customerId, customerEmail, customerPhone, customerName, orderNumber, orderId, restaurantName, total, serviceType } = params;

  await createNotification({
    userId: customerId,
    type: NotificationType.ORDER_CONFIRMATION,
    title: 'Order Confirmed! 🎉',
    message: `Your order #${orderNumber} from ${restaurantName} has been placed. Total: R${total.toFixed(2)}.`,
    data: { orderId, orderNumber },
  });

  await sendEmail({
    to: customerEmail,
    subject: `Order Confirmed — ${orderNumber}`,
    html: `<p>Hi ${customerName},</p><p>Your order <strong>${orderNumber}</strong> from <strong>${restaurantName}</strong> has been confirmed.</p><p><strong>Total: R${total.toFixed(2)}</strong> | ${serviceType}</p><p>View your order at <a href="${process.env.NEXT_PUBLIC_APP_URL}/orders/${orderId}">Foodrest</a></p>`,
  });

  if (customerPhone) {
    await sendSMS(customerPhone, `Foodrest: Order ${orderNumber} confirmed from ${restaurantName}. R${total.toFixed(2)}. Track at foodrest.co.za`);
  }
}

export async function notifyOrderStatusUpdate(params: {
  customerId: string;
  orderNumber: string;
  orderId: string;
  status: string;
  restaurantName: string;
}): Promise<void> {
  const statusMessages: Record<string, string> = {
    CONFIRMED: 'confirmed and is being prepared',
    PREPARING: 'being prepared in the kitchen',
    READY: 'ready for collection or delivery',
    OUT_FOR_DELIVERY: 'on the way to you',
    COMPLETED: 'delivered — enjoy your meal!',
    CANCELED: 'been canceled',
    REJECTED: 'been rejected by the restaurant',
  };

  const msg = statusMessages[params.status] || 'been updated';

  await createNotification({
    userId: params.customerId,
    type: NotificationType.ORDER_STATUS_UPDATE,
    title: `Order Update — #${params.orderNumber}`,
    message: `Your order from ${params.restaurantName} has ${msg}.`,
    data: { orderId: params.orderId, status: params.status },
  });
}

export async function notifyVendorNewOrder(params: {
  vendorId: string;
  orderNumber: string;
  orderId: string;
  restaurantName: string;
  total: number;
}): Promise<void> {
  await createNotification({
    userId: params.vendorId,
    type: NotificationType.ORDER_CONFIRMATION,
    title: '🔔 New Order Received!',
    message: `Order #${params.orderNumber} — R${params.total.toFixed(2)}. Check your dashboard.`,
    data: { orderId: params.orderId },
  });
}

export async function notifyQuotationReceived(params: {
  vendorId: string;
  quotationNumber: string;
  quotationId: string;
  customerName: string;
  eventType?: string | null;
}): Promise<void> {
  await createNotification({
    userId: params.vendorId,
    type: NotificationType.QUOTATION_RECEIVED,
    title: '📋 New Quotation Request',
    message: `${params.customerName} has requested a quotation${params.eventType ? ` for a ${params.eventType}` : ''}. Ref: ${params.quotationNumber}.`,
    data: { quotationId: params.quotationId },
  });
}

export async function notifyQuotationUpdate(params: {
  customerId: string;
  quotationNumber: string;
  quotationId: string;
  status: string;
  restaurantName: string;
  notes?: string | null;
}): Promise<void> {
  const statusLabels: Record<string, { title: string; msg: string }> = {
    ACCEPTED: { title: '✅ Quotation Accepted!', msg: `has accepted your quotation. Proceed to payment to confirm.` },
    DECLINED: { title: '❌ Quotation Declined', msg: `could not accept your quotation. See their notes for details.` },
    REVISED: { title: '📝 Quotation Revised', msg: `has revised your quotation with updated pricing or terms.` },
  };

  const labels = statusLabels[params.status] || { title: 'Quotation Updated', msg: 'has updated your quotation.' };

  await createNotification({
    userId: params.customerId,
    type: NotificationType.QUOTATION_UPDATED,
    title: labels.title,
    message: `${params.restaurantName} ${labels.msg} Ref: ${params.quotationNumber}.`,
    data: { quotationId: params.quotationId, status: params.status },
  });
}

export async function notifyBusinessApproval(params: {
  vendorId: string;
  restaurantName: string;
  approved: boolean;
  notes?: string | null;
}): Promise<void> {
  await createNotification({
    userId: params.vendorId,
    type: params.approved ? NotificationType.BUSINESS_APPROVED : NotificationType.BUSINESS_REJECTED,
    title: params.approved ? '🎉 Business Approved!' : '❌ Application Rejected',
    message: params.approved
      ? `Congratulations! ${params.restaurantName} has been approved and is now live on Foodrest.`
      : `Your application for ${params.restaurantName} was not approved. ${params.notes || 'Please contact support for more information.'}`,
    data: { approved: params.approved },
  });
}

// =========================================================
// STAFF INVITE EMAIL
// =========================================================

export async function sendStaffInviteEmail(params: {
  toEmail: string;
  inviterName: string;
  restaurantName: string;
  role: string;
  inviteUrl: string;
  isExistingUser: boolean;
}): Promise<void> {
  const { toEmail, inviterName, restaurantName, role, inviteUrl, isExistingUser } = params;

  const html = `
    <div style="font-family: -apple-system, sans-serif; max-width: 480px; margin: 0 auto;">
      <h2 style="color: #E05A28;">You've been invited to join ${restaurantName}</h2>
      <p>${inviterName} has invited you to join the <strong>${restaurantName}</strong> team on Foodrest as a <strong>${role.toLowerCase()}</strong>.</p>
      ${isExistingUser
        ? `<p>Since you already have a Foodrest account, you've been added automatically. Click below to start managing the restaurant dashboard.</p>`
        : `<p>You'll need to create a free Foodrest account to accept this invitation.</p>`}
      <p style="margin: 24px 0;">
        <a href="${inviteUrl}" style="background: #E05A28; color: white; padding: 12px 24px; border-radius: 10px; text-decoration: none; font-weight: 600;">
          ${isExistingUser ? 'Go to Dashboard' : 'Accept Invitation'}
        </a>
      </p>
      <p style="color: #888; font-size: 13px;">This invitation expires in 7 days. If you weren't expecting this, you can safely ignore this email.</p>
    </div>
  `;

  await sendEmail({
    to: toEmail,
    subject: `You're invited to join ${restaurantName} on Foodrest`,
    html,
  });
}

// =========================================================
// PASSWORD RESET EMAIL
// =========================================================

export async function sendPasswordResetEmail(params: {
  toEmail: string;
  resetUrl: string;
}): Promise<void> {
  const html = `
    <div style="font-family: -apple-system, sans-serif; max-width: 480px; margin: 0 auto;">
      <h2 style="color: #E05A28;">Reset your Foodrest password</h2>
      <p>We received a request to reset your password. Click below to choose a new one.</p>
      <p style="margin: 24px 0;">
        <a href="${params.resetUrl}" style="background: #E05A28; color: white; padding: 12px 24px; border-radius: 10px; text-decoration: none; font-weight: 600;">
          Reset Password
        </a>
      </p>
      <p style="color: #888; font-size: 13px;">This link expires in 1 hour. If you didn't request this, you can safely ignore this email — your password will remain unchanged.</p>
    </div>
  `;

  await sendEmail({
    to: params.toEmail,
    subject: 'Reset your Foodrest password',
    html,
  });
}

// =========================================================
// POPIA DATA SUBJECT REQUEST — Information Officer notification
// =========================================================

export async function notifyDataSubjectRequest(params: {
  requesterEmail: string;
  requesterName: string;
  requestType: 'access' | 'correction' | 'deletion' | 'objection';
  details?: string;
}): Promise<void> {
  const officerEmail = process.env.POPIA_INFO_OFFICER_EMAIL || 'privacy@foodrest.co.za';

  await sendEmail({
    to: officerEmail,
    subject: `[POPIA Request] ${params.requestType.toUpperCase()} request from ${params.requesterName}`,
    html: `
      <p><strong>New data subject request received</strong></p>
      <p>Type: ${params.requestType}</p>
      <p>From: ${params.requesterName} (${params.requesterEmail})</p>
      <p>Details: ${params.details || 'None provided'}</p>
      <p>Per POPIA, this request should be acknowledged within a reasonable time and actioned within 30 days where applicable.</p>
    `,
  });

  // Confirmation to the requester
  await sendEmail({
    to: params.requesterEmail,
    subject: 'We received your data request',
    html: `<p>Hi ${params.requesterName},</p><p>We've received your ${params.requestType} request regarding your personal information. Our Information Officer will respond within 30 days as required under POPIA.</p><p>— The Foodrest Team</p>`,
  });
}
