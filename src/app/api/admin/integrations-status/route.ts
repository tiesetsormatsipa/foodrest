import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth';

// Reports configuration STATUS only (boolean), never the actual secret
// values. Safe to call from the admin dashboard without leaking credentials
// to the browser.

export async function GET() {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });

  const has = (name: string) => !!process.env[name] && process.env[name]!.trim().length > 0;

  const integrations = [
    {
      id: 'google-maps',
      name: 'Google Maps & Places',
      configured: has('NEXT_PUBLIC_GOOGLE_MAPS_API_KEY'),
      vars: ['NEXT_PUBLIC_GOOGLE_MAPS_API_KEY'],
    },
    {
      id: 'google-signin',
      name: 'Sign in with Google',
      configured: has('GOOGLE_CLIENT_ID') && has('GOOGLE_CLIENT_SECRET'),
      vars: ['GOOGLE_CLIENT_ID', 'NEXT_PUBLIC_GOOGLE_CLIENT_ID', 'GOOGLE_CLIENT_SECRET'],
    },
    {
      id: 'whatsapp',
      name: 'WhatsApp OTP (Meta Cloud API)',
      configured: has('WHATSAPP_PHONE_NUMBER_ID') && has('WHATSAPP_ACCESS_TOKEN'),
      vars: ['WHATSAPP_PHONE_NUMBER_ID', 'WHATSAPP_ACCESS_TOKEN', 'WHATSAPP_OTP_TEMPLATE_NAME'],
    },
    {
      id: 'sms',
      name: 'SMS OTP (BulkSMS South Africa)',
      configured: has('BULKSMS_USERNAME') && has('BULKSMS_PASSWORD'),
      vars: ['BULKSMS_USERNAME', 'BULKSMS_PASSWORD'],
    },
    {
      id: 'voice',
      name: 'Voice Call OTP (Twilio)',
      configured: has('TWILIO_ACCOUNT_SID') && has('TWILIO_AUTH_TOKEN') && has('TWILIO_PHONE_NUMBER'),
      vars: ['TWILIO_ACCOUNT_SID', 'TWILIO_AUTH_TOKEN', 'TWILIO_PHONE_NUMBER'],
    },
    {
      id: 'email',
      name: 'Transactional Email (Resend)',
      configured: has('RESEND_API_KEY'),
      vars: ['RESEND_API_KEY', 'EMAIL_FROM'],
    },
    {
      id: 'payfast',
      name: 'Payments (PayFast)',
      configured: has('PAYFAST_MERCHANT_ID') && has('PAYFAST_PASSPHRASE'),
      vars: ['PAYFAST_MERCHANT_ID', 'PAYFAST_MERCHANT_KEY', 'PAYFAST_PASSPHRASE', 'PAYFAST_SANDBOX'],
    },
  ];

  return NextResponse.json({ success: true, data: integrations });
}
