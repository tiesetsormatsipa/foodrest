import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession, requireAdmin } from '@/lib/auth';
import { isPlatformAdmin } from '@/lib/rbac';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
const UserRole = { SUPERADMIN: 'SUPERADMIN', CUSTOMER: 'CUSTOMER', VENDOR: 'VENDOR', DRIVER: 'DRIVER', ADMIN: 'ADMIN' } as const;
type UserRoleType = typeof UserRole[keyof typeof UserRole];

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { name, email, password, phone, role, acceptTerms } = body;

    if (!acceptTerms) {
      return NextResponse.json({ success: false, error: 'You must accept the Terms & Conditions and Privacy Policy to register' }, { status: 400 });
    }

    // Validate (server-side — no confirmPassword needed)
    const baseSchema = z.object({
      name: z.string().min(2).max(80),
      email: z.string().email(),
      phone: z.string().optional(),
      password: z.string().min(8).regex(/[A-Z]/).regex(/[0-9]/),
    });
    const validated = baseSchema.parse({ name, email, phone, password });

    // Check duplicate
    const existing = await prisma.user.findUnique({ where: { email: email.toLowerCase().trim() } });
    if (existing) return NextResponse.json({ success: false, error: 'An account with this email already exists' }, { status: 400 });

    // Only admins can create admin accounts
    if (role === 'ADMIN' || role === 'SUPERADMIN') {
      const session = await getSession();
      if (!session?.user || !isPlatformAdmin(session.user.role)) {
        return NextResponse.json({ success: false, error: 'Not authorised to create admin accounts' }, { status: 403 });
      }
    }

    const hashedPassword = await bcrypt.hash(validated.password, 12);
    const userRole = (role === 'VENDOR' ? 'VENDOR' : 'CUSTOMER');

    const ipAddress = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || req.headers.get('x-real-ip') || null;

    const user = await prisma.user.create({
      data: {
        name: validated.name,
        email: email.toLowerCase().trim(),
        password: hashedPassword,
        phone: validated.phone || null,
        role: userRole,
      },
      select: { id: true, name: true, email: true, role: true, createdAt: true },
    });

    // Record consent for audit/compliance purposes (POPIA accountability principle)
    const legalVersion = '2026-06-19';
    await prisma.legalAcceptance.createMany({
      data: [
        { userId: user.id, documentType: 'terms', version: legalVersion, ipAddress },
        { userId: user.id, documentType: 'privacy', version: legalVersion, ipAddress },
      ],
    }).catch((err: any) => console.error('[Registration] Failed to record legal acceptance:', err));

    return NextResponse.json({ success: true, data: user }, { status: 201 });
  } catch (err: any) {
    console.error('[POST /api/users]', err);
    if (err.name === 'ZodError') return NextResponse.json({ success: false, error: err.errors[0]?.message || 'Validation failed' }, { status: 400 });
    return NextResponse.json({ success: false, error: 'Registration failed' }, { status: 500 });
  }
}

export async function GET(req: NextRequest) {
  try {
    const admin = await requireAdmin();
    if (!admin) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });

    const { searchParams } = req.nextUrl;
    const page = parseInt(searchParams.get('page') || '1');
    const q = searchParams.get('q');
    const role = searchParams.get('role');

    const where: any = { deletedAt: null };
    if (q) where.OR = [{ name: { contains: q, mode: 'insensitive' } }, { email: { contains: q, mode: 'insensitive' } }];
    if (role) where.role = role;

    const [users, total] = await Promise.all([
      prisma.user.findMany({
        where,
        skip: (page - 1) * 25,
        take: 25,
        orderBy: { createdAt: 'desc' },
        select: { id: true, name: true, email: true, phone: true, role: true, isActive: true, createdAt: true, lastLoginAt: true, _count: { select: { orders: true, restaurants: true } } },
      }),
      prisma.user.count({ where }),
    ]);

    return NextResponse.json({ success: true, data: users, total, page });
  } catch {
    return NextResponse.json({ success: false, error: 'Server error' }, { status: 500 });
  }
}
