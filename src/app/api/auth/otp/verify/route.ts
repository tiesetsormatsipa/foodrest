import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import { z } from 'zod';

const verifySchema = z.object({
  phone: z.string().regex(/^\+\d{6,15}$/),
  code: z.string().length(6),
});

const MAX_ATTEMPTS = 5;

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { phone, code } = verifySchema.parse(body);

    const otp = await prisma.otpVerification.findFirst({
      where: { phone, verified: false },
      orderBy: { createdAt: 'desc' },
    });

    if (!otp) {
      return NextResponse.json({ success: false, error: 'No pending verification for this number. Please request a new code.' }, { status: 404 });
    }

    if (otp.expiresAt < new Date()) {
      return NextResponse.json({ success: false, error: 'This code has expired. Please request a new one.' }, { status: 400 });
    }

    if (otp.attempts >= MAX_ATTEMPTS) {
      return NextResponse.json({ success: false, error: 'Too many incorrect attempts. Please request a new code.' }, { status: 429 });
    }

    const isValid = await bcrypt.compare(code, otp.codeHash);

    if (!isValid) {
      await prisma.otpVerification.update({ where: { id: otp.id }, data: { attempts: { increment: 1 } } });
      const remaining = MAX_ATTEMPTS - (otp.attempts + 1);
      return NextResponse.json(
        { success: false, error: `Incorrect code.${remaining > 0 ? ` ${remaining} attempt${remaining === 1 ? '' : 's'} remaining.` : ' Please request a new code.'}` },
        { status: 400 }
      );
    }

    // Issue a short-lived, single-use login ticket — consumed by the NextAuth
    // "phone-otp" credentials provider immediately after this, so the raw OTP
    // code never has to be passed to NextAuth directly.
    const ticket = crypto.randomBytes(32).toString('hex');

    await prisma.otpVerification.update({
      where: { id: otp.id },
      data: { verified: true, verifiedAt: new Date(), ticket },
    });

    const existingUser = await prisma.user.findUnique({ where: { phone }, select: { id: true, name: true } });

    return NextResponse.json({
      success: true,
      ticket,
      isNewUser: !existingUser || !existingUser.name,
    });
  } catch (err: any) {
    if (err.name === 'ZodError') return NextResponse.json({ success: false, error: err.errors[0]?.message }, { status: 400 });
    console.error('[POST /api/auth/otp/verify]', err);
    return NextResponse.json({ success: false, error: 'Server error' }, { status: 500 });
  }
}
