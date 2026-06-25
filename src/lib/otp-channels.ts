// OTP delivery channel abstraction. Each channel is provider-agnostic at the
// call site (otp/send route) — swap or add providers here without touching
// the rest of the auth flow. Mirrors the same graceful-fallback pattern used
// for transactional email/SMS in src/lib/notifications.ts: without provider
// credentials configured, codes are logged to the console instead of sent,
// which keeps local development and demos fully functional.

import { sendSMS } from './notifications';

export type OtpChannel = 'SMS' | 'WHATSAPP' | 'CALL';

interface SendResult {
  sent: boolean;
  error?: string;
}

export async function sendOtpCode(phone: string, code: string, channel: OtpChannel): Promise<SendResult> {
  const message = `Your Foodrest verification code is ${code}. It expires in 10 minutes. Don't share this code with anyone.`;

  switch (channel) {
    case 'SMS':
      return sendSMS(phone, message);

    case 'WHATSAPP':
      return sendWhatsAppOtp(phone, code);

    case 'CALL':
      return sendVoiceOtp(phone, code);

    default:
      return { sent: false, error: 'Unknown channel' };
  }
}

// =========================================================
// WhatsApp Business Platform (Meta Cloud API)
// =========================================================
// Requires a verified WhatsApp Business Account + an approved message
// template (Meta requires pre-approved templates for business-initiated
// conversations, including OTP codes). Set WHATSAPP_PHONE_NUMBER_ID,
// WHATSAPP_ACCESS_TOKEN, and WHATSAPP_OTP_TEMPLATE_NAME once you have these
// from Meta Business Manager. See /admin/settings/integrations for status
// and setup links.

async function sendWhatsAppOtp(phone: string, code: string): Promise<SendResult> {
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;
  const accessToken = process.env.WHATSAPP_ACCESS_TOKEN;
  const templateName = process.env.WHATSAPP_OTP_TEMPLATE_NAME || 'otp_verification';

  if (!phoneNumberId || !accessToken) {
    console.log(`[WhatsApp OTP] Not configured — logging instead of sending.`);
    console.log(`[WhatsApp OTP] To: ${phone} | Code: ${code}`);
    return { sent: false, error: 'WhatsApp Business API not configured' };
  }

  try {
    const res = await fetch(`https://graph.facebook.com/v19.0/${phoneNumberId}/messages`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        messaging_product: 'whatsapp',
        to: phone.replace('+', ''),
        type: 'template',
        template: {
          name: templateName,
          language: { code: 'en' },
          components: [
            {
              type: 'body',
              parameters: [{ type: 'text', text: code }],
            },
          ],
        },
      }),
    });

    if (!res.ok) {
      const errBody = await res.text().catch(() => '');
      console.error(`[WhatsApp OTP] Meta API error (${res.status}):`, errBody);
      return { sent: false, error: `WhatsApp API returned ${res.status}` };
    }

    return { sent: true };
  } catch (err: any) {
    console.error('[WhatsApp OTP] Failed to send:', err);
    return { sent: false, error: err.message };
  }
}

// =========================================================
// Voice call OTP (Twilio Programmable Voice)
// =========================================================
// Set TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, and TWILIO_PHONE_NUMBER to
// activate. Without them, falls back to console logging.

async function sendVoiceOtp(phone: string, code: string): Promise<SendResult> {
  const accountSid = process.env.TWILIO_ACCOUNT_SID;
  const authToken = process.env.TWILIO_AUTH_TOKEN;
  const fromNumber = process.env.TWILIO_PHONE_NUMBER;

  if (!accountSid || !authToken || !fromNumber) {
    console.log(`[Voice OTP] Twilio not configured — logging instead of calling.`);
    console.log(`[Voice OTP] To: ${phone} | Code: ${code.split('').join(', ')}`);
    return { sent: false, error: 'Twilio voice not configured' };
  }

  try {
    // Twiml that reads each digit clearly, twice, with pauses
    const spokenDigits = code.split('').join(', ');
    const twiml = `<Response><Say voice="alice">Your Foodrest verification code is: ${spokenDigits}. I repeat: ${spokenDigits}.</Say></Response>`;

    const credentials = Buffer.from(`${accountSid}:${authToken}`).toString('base64');
    const res = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${accountSid}/Calls.json`, {
      method: 'POST',
      headers: {
        Authorization: `Basic ${credentials}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({ To: phone, From: fromNumber, Twiml: twiml }),
    });

    if (!res.ok) {
      const errBody = await res.text().catch(() => '');
      console.error(`[Voice OTP] Twilio API error (${res.status}):`, errBody);
      return { sent: false, error: `Twilio API returned ${res.status}` };
    }

    return { sent: true };
  } catch (err: any) {
    console.error('[Voice OTP] Failed to call:', err);
    return { sent: false, error: err.message };
  }
}
