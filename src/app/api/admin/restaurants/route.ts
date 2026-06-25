import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth';
import { adminRestaurantActionSchema } from '@/lib/validations';
import { notifyBusinessApproval } from '@/lib/notifications';

export async function GET(req: NextRequest) {
  try {
    const admin = await requireAdmin();
    if (!admin) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });

    const { searchParams } = req.nextUrl;
    const status = searchParams.get('status');
    const q = searchParams.get('q');
    const page = parseInt(searchParams.get('page') || '1');

    const where: any = { deletedAt: null };
    if (status) where.status = status;
    if (q) where.OR = [
      { name: { contains: q, mode: 'insensitive' } },
      { city: { contains: q, mode: 'insensitive' } },
    ];

    const [restaurants, total] = await Promise.all([
      prisma.restaurant.findMany({
        where,
        skip: (page - 1) * 25,
        take: 25,
        orderBy: [{ status: 'asc' }, { createdAt: 'desc' }],
        include: {
          owner: { select: { id: true, name: true, email: true, phone: true } },
          category: true,
          _count: { select: { orders: true, reviews: true, menuItems: true } },
        },
      }),
      prisma.restaurant.count({ where }),
    ]);

    return NextResponse.json({ success: true, data: restaurants, total, page });
  } catch {
    return NextResponse.json({ success: false, error: 'Server error' }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const admin = await requireAdmin();
    if (!admin) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });

    const { restaurantId, ...body } = await req.json();
    if (!restaurantId) return NextResponse.json({ success: false, error: 'restaurantId required' }, { status: 400 });

    const validated = adminRestaurantActionSchema.parse(body);

    const restaurant = await prisma.restaurant.findUnique({
      where: { id: restaurantId },
      select: { id: true, name: true, ownerId: true, status: true },
    });
    if (!restaurant) return NextResponse.json({ success: false, error: 'Not found' }, { status: 404 });

    const statusMap: Record<string, string> = {
      approve: 'ACTIVE',
      reject: 'REJECTED',
      suspend: 'SUSPENDED',
      reactivate: 'ACTIVE',
    };
    const dataMap: Record<string, any> = {
      approve: { status: 'ACTIVE', isVerified: true },
      reject: { status: 'REJECTED' },
      suspend: { status: 'SUSPENDED', isOpen: false },
      reactivate: { status: 'ACTIVE' },
      feature: { isFeatured: true },
      unfeature: { isFeatured: false },
    };

    const updated = await prisma.restaurant.update({
      where: { id: restaurantId },
      data: dataMap[validated.action],
    });

    // Log admin action
    await prisma.adminAction.create({
      data: {
        adminId: admin.id,
        targetType: 'restaurant',
        targetId: restaurantId,
        action: validated.action,
        notes: validated.notes,
      },
    });

    // Notify vendor for approval/rejection
    if (['approve', 'reject'].includes(validated.action)) {
      notifyBusinessApproval({
        vendorId: restaurant.ownerId,
        restaurantName: restaurant.name,
        approved: validated.action === 'approve',
        notes: validated.notes,
      }).catch(() => {});
    }

    return NextResponse.json({ success: true, data: updated });
  } catch (err: any) {
    if (err.name === 'ZodError') return NextResponse.json({ success: false, error: err.errors[0]?.message }, { status: 400 });
    return NextResponse.json({ success: false, error: 'Server error' }, { status: 500 });
  }
}
