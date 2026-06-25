import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession, requireAdmin } from '@/lib/auth';
import { isPlatformAdmin } from '@/lib/rbac';
import { z } from 'zod';

const createPromoSchema = z.object({
  code: z.string().min(3).max(20).toUpperCase(),
  type: z.enum(['PERCENTAGE', 'FIXED_AMOUNT', 'FREE_DELIVERY']),
  title: z.string().min(1),
  description: z.string().optional(),
  value: z.number().min(0),
  minOrderAmount: z.number().min(0).default(0),
  maxDiscount: z.number().optional(),
  restaurantId: z.string().optional(),
  usageLimit: z.number().int().optional(),
  perUserLimit: z.number().int().default(1),
  startsAt: z.string().optional(),
  expiresAt: z.string().optional(),
  isActive: z.boolean().default(true),
});

// GET — list promotions
export async function GET(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session?.user) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });

    const { searchParams } = req.nextUrl;
    const isAdmin = isPlatformAdmin(session.user.role);

    let where: any = { isActive: true };

    if (!isAdmin) {
      // Vendors see their own + platform-wide promos
      const restaurant = await prisma.restaurant.findFirst({ where: { ownerId: session.user.id } });
      where = {
        isActive: true,
        OR: [{ restaurantId: null }, { restaurantId: restaurant?.id }],
      };
    }

    const promotions = await prisma.promotion.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      include: {
        restaurant: { select: { id: true, name: true } },
        _count: { select: { usages: true } },
      },
    });

    return NextResponse.json({ success: true, data: promotions });
  } catch {
    return NextResponse.json({ success: false, error: 'Server error' }, { status: 500 });
  }
}

// POST — create promotion (admin or vendor for their restaurant)
export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session?.user) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });

    const isAdmin = isPlatformAdmin(session.user.role);
    const isVendor = session.user.role === 'VENDOR';

    if (!isAdmin && !isVendor) {
      return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 });
    }

    const body = await req.json();
    const validated = createPromoSchema.parse(body);

    // Vendors can only create promos for their own restaurant
    if (isVendor && !isAdmin) {
      const restaurant = await prisma.restaurant.findFirst({ where: { ownerId: session.user.id } });
      if (!restaurant) return NextResponse.json({ success: false, error: 'No restaurant found' }, { status: 404 });
      validated.restaurantId = restaurant.id;
    }

    // Check duplicate code
    const existing = await prisma.promotion.findUnique({ where: { code: validated.code } });
    if (existing) return NextResponse.json({ success: false, error: 'This promo code already exists' }, { status: 400 });

    const promo = await prisma.promotion.create({
      data: {
        ...validated,
        code: validated.code.toUpperCase(),
        startsAt: validated.startsAt ? new Date(validated.startsAt) : new Date(),
        expiresAt: validated.expiresAt ? new Date(validated.expiresAt) : null,
        createdByAdminId: isAdmin ? session.user.id : null,
      },
    });

    return NextResponse.json({ success: true, data: promo }, { status: 201 });
  } catch (err: any) {
    if (err.name === 'ZodError') return NextResponse.json({ success: false, error: err.errors[0]?.message }, { status: 400 });
    if (err.code === 'P2002') return NextResponse.json({ success: false, error: 'Promo code already in use' }, { status: 400 });
    return NextResponse.json({ success: false, error: 'Server error' }, { status: 500 });
  }
}

// PATCH — toggle active/inactive
export async function PATCH(req: NextRequest) {
  try {
    const admin = await requireAdmin();
    if (!admin) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });

    const { id, isActive } = await req.json();
    const updated = await prisma.promotion.update({ where: { id }, data: { isActive } });
    return NextResponse.json({ success: true, data: updated });
  } catch {
    return NextResponse.json({ success: false, error: 'Server error' }, { status: 500 });
  }
}
