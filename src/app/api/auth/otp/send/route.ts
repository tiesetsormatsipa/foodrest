import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { sendOtpCode, type OtpChannel } from '@/lib/otp-channels';
import bcrypt from 'bcryptjs';
import { z } from 'zod';

const sendSchema = z.object({
  phone: z.string().regex(/^\+\d{6,15}$/, 'Phone must be a valid E.164 number, e.g. +27738684070'),
  channel: z.enum(['SMS', 'WHATSAPP', 'CALL']),
});

// Basic per-phone rate limiting — in-memory, resets on server restart.
// For a multi-instance production deployment, replace with a shared store
// (e.g. Redis) keyed by phone number.
const recentRequests = new Map<string, number[]>();
const MAX_REQUESTS_PER_WINDOW = 4;
const WINDOW_MS = 15 * 60 * 1000; // 15 minutes

function isRateLimited(phone: string): boolean {
  const now = Date.now();
  const timestamps = (recentRequests.get(phone) || []).filter((t) => now - t < WINDOW_MS);
  if (timestamps.length >= MAX_REQUESTS_PER_WINDOW) return true;
  timestamps.push(now);
  recentRequests.set(phone, timestamps);
  return false;
}

function generateOtpCode(): string {
  return Math.floor(100000 + Math.random() * 900000).toString(); // 6 digits
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { phone, channel } = sendSchema.parse(body);

    if (isRateLimited(phone)) {
      return NextResponse.json(
        { success: false, error: 'Too many verification requests. Please wait a few minutes and try again.' },
        { status: 429 }
      );
    }

    const code = generateOtpCode();
    const codeHash = await bcrypt.hash(code, 10);
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

    // Invalidate any previous unverified codes for this number
    await prisma.otpVerification.deleteMany({ where: { phone, verified: false } });

    await prisma.otpVerification.create({
      data: { phone, codeHash, channel: channel as OtpChannel, expiresAt },
    });

    const result = await sendOtpCode(phone, code, channel as OtpChannel);

    return NextResponse.json({
      success: true,
      message: result.sent
        ? `Verification code sent via ${channel === 'CALL' ? 'phone call' : channel.toLowerCase()}.`
        : 'Code generated. (Delivery provider not configured in this environment — check server logs for the code.)',
      // Never echo the actual code back to the client in production. This
      // field only appears when no provider is configured, purely so local
      // development and demos remain usable without real SMS/WhatsApp credentials.
      devCode: result.sent ? undefined : (process.env.NODE_ENV !== 'production' ? code : undefined),
    });
  } catch (err: any) {
    if (err.name === 'ZodError') return NextResponse.json({ success: false, error: err.errors[0]?.message }, { status: 400 });
    console.error('[POST /api/auth/otp/send]', err);
    return NextResponse.json({ success: false, error: 'Server error' }, { status: 500 });
  }
}
