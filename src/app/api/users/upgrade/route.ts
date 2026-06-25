import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession } from '@/lib/auth';
import { isPlatformAdmin } from '@/lib/rbac';

// POST /api/users/upgrade — Upgrade a CUSTOMER account to VENDOR in-app
export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session?.user) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });

    const user = await prisma.user.findUnique({ where: { id: session.user.id } });
    if (!user) return NextResponse.json({ success: false, error: 'User not found' }, { status: 404 });

    if (user.role === 'VENDOR' || isPlatformAdmin(user.role)) {
      return NextResponse.json({ success: false, error: 'Account is already a vendor or platform admin' }, { status: 400 });
    }

    if (user.role === 'DRIVER') {
      // Drivers can also have vendor accounts — we keep VENDOR role
    }

    // Check if they already have a restaurant (shouldn't happen but guard)
    const existingRestaurant = await prisma.restaurant.findFirst({ where: { ownerId: session.user.id } });

    const updated = await prisma.user.update({
      where: { id: session.user.id },
      data: { role: 'VENDOR' as any },
      select: { id: true, name: true, email: true, role: true },
    });

    return NextResponse.json({
      success: true,
      data: updated,
      message: existingRestaurant
        ? 'Account upgraded to Vendor. Your existing restaurant is still active.'
        : 'Account upgraded to Vendor. Complete your restaurant onboarding to go live.',
      redirectTo: existingRestaurant ? '/vendor/dashboard' : '/vendor/onboarding',
    });
  } catch {
    return NextResponse.json({ success: false, error: 'Server error' }, { status: 500 });
  }
}
