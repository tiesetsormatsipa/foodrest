import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { sendPasswordResetEmail } from '@/lib/notifications';
import crypto from 'crypto';

// POST /api/auth/forgot-password — request a password reset link
// Always returns success (regardless of whether the email exists) to avoid
// leaking which emails are registered — this is a deliberate security practice.
export async function POST(req: NextRequest) {
  try {
    const { email } = await req.json();
    if (!email) return NextResponse.json({ success: false, error: 'Email required' }, { status: 400 });

    const user = await prisma.user.findUnique({ where: { email: email.toLowerCase().trim() } });

    if (user) {
      // Invalidate any previous unused tokens for this user
      await prisma.passwordResetToken.updateMany({
        where: { userId: user.id, usedAt: null },
        data: { usedAt: new Date() }, // mark as "used" to invalidate
      });

      const token = crypto.randomBytes(32).toString('hex');
      const expiresAt = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

      await prisma.passwordResetToken.create({
        data: { userId: user.id, token, expiresAt },
      });

      const resetUrl = `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3500'}/reset-password?token=${token}`;
      await sendPasswordResetEmail({ toEmail: user.email, resetUrl }).catch((err) =>
        console.error('[Forgot Password] Failed to send email:', err)
      );
    }

    // Always return success — don't reveal whether the email exists
    return NextResponse.json({ success: true, message: 'If an account exists for this email, a reset link has been sent.' });
  } catch (err) {
    console.error('[POST /api/auth/forgot-password]', err);
    // Still return success-shaped response to avoid leaking errors tied to specific emails
    return NextResponse.json({ success: true, message: 'If an account exists for this email, a reset link has been sent.' });
  }
}
