import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth';
import { notifyBusinessApproval } from '@/lib/notifications';

export async function GET(req: NextRequest) {
  try {
    const admin = await requireAdmin();
    if (!admin) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });

    const { searchParams } = req.nextUrl;
    const applicationStatus = searchParams.get('applicationStatus');
    const q = searchParams.get('q');
    const page = parseInt(searchParams.get('page') || '1');

    const where: any = {};
    if (applicationStatus) where.applicationStatus = applicationStatus;

    const [drivers, total] = await Promise.all([
      prisma.driver.findMany({
        where,
        skip: (page - 1) * 25,
        take: 25,
        orderBy: [{ applicationStatus: 'asc' }, { createdAt: 'desc' }],
        include: {
          user: { select: { id: true, name: true, email: true, phone: true } },
          _count: { select: { deliveries: true, ratings: true } },
        },
      }),
      prisma.driver.count({ where }),
    ]);

    return NextResponse.json({ success: true, data: drivers, total, page });
  } catch {
    return NextResponse.json({ success: false, error: 'Server error' }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const admin = await requireAdmin();
    if (!admin) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });

    const { driverId, action, notes } = await req.json();
    if (!driverId || !action) return NextResponse.json({ success: false, error: 'driverId and action required' }, { status: 400 });

    const driver = await prisma.driver.findUnique({
      where: { id: driverId },
      include: { user: { select: { id: true, name: true } } },
    });
    if (!driver) return NextResponse.json({ success: false, error: 'Driver not found' }, { status: 404 });

    const actionMap: Record<string, any> = {
      approve:    { applicationStatus: 'APPROVED', reviewedById: admin.id, reviewNotes: notes },
      reject:     { applicationStatus: 'REJECTED', reviewedById: admin.id, reviewNotes: notes },
      suspend:    { applicationStatus: 'SUSPENDED', status: 'SUSPENDED', isOnline: false },
      reactivate: { applicationStatus: 'APPROVED', status: 'OFFLINE' },
    };

    if (!actionMap[action]) return NextResponse.json({ success: false, error: 'Invalid action' }, { status: 400 });

    const updated = await prisma.driver.update({ where: { id: driverId }, data: actionMap[action] });

    // Log admin action
    await prisma.adminAction.create({
      data: { adminId: admin.id, targetType: 'driver', targetId: driverId, action, notes },
    });

    // Notify driver
    if (driver.user?.id) {
      await notifyBusinessApproval({
        vendorId: driver.user.id,
        restaurantName: 'Driver Application',
        approved: action === 'approve',
        notes: notes || undefined,
      }).catch(() => {});
    }

    return NextResponse.json({ success: true, data: updated });
  } catch {
    return NextResponse.json({ success: false, error: 'Server error' }, { status: 500 });
  }
}
