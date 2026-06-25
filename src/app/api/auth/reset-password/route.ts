import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import bcrypt from 'bcryptjs';
import { z } from 'zod';

const resetSchema = z.object({
  token: z.string().min(1),
  password: z.string().min(8, 'Password must be at least 8 characters').regex(/[A-Z]/, 'Must contain an uppercase letter').regex(/[0-9]/, 'Must contain a number'),
});

// GET /api/auth/reset-password?token=xxx — validate a token before showing the form
export async function GET(req: NextRequest) {
  try {
    const token = req.nextUrl.searchParams.get('token');
    if (!token) return NextResponse.json({ success: false, error: 'Token required' }, { status: 400 });

    const resetToken = await prisma.passwordResetToken.findUnique({ where: { token } });

    if (!resetToken) return NextResponse.json({ success: false, error: 'Invalid or expired reset link' }, { status: 404 });
    if (resetToken.usedAt) return NextResponse.json({ success: false, error: 'This reset link has already been used' }, { status: 400 });
    if (resetToken.expiresAt < new Date()) return NextResponse.json({ success: false, error: 'This reset link has expired' }, { status: 400 });

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ success: false, error: 'Server error' }, { status: 500 });
  }
}

// POST /api/auth/reset-password — set the new password
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { token, password } = resetSchema.parse(body);

    const resetToken = await prisma.passwordResetToken.findUnique({ where: { token } });

    if (!resetToken) return NextResponse.json({ success: false, error: 'Invalid or expired reset link' }, { status: 404 });
    if (resetToken.usedAt) return NextResponse.json({ success: false, error: 'This reset link has already been used' }, { status: 400 });
    if (resetToken.expiresAt < new Date()) return NextResponse.json({ success: false, error: 'This reset link has expired' }, { status: 400 });

    const hashedPassword = await bcrypt.hash(password, 12);

    await prisma.$transaction([
      prisma.user.update({ where: { id: resetToken.userId }, data: { password: hashedPassword } }),
      prisma.passwordResetToken.update({ where: { id: resetToken.id }, data: { usedAt: new Date() } }),
    ]);

    return NextResponse.json({ success: true, message: 'Password updated successfully' });
  } catch (err: any) {
    if (err.name === 'ZodError') return NextResponse.json({ success: false, error: err.errors[0]?.message }, { status: 400 });
    return NextResponse.json({ success: false, error: 'Server error' }, { status: 500 });
  }
}
