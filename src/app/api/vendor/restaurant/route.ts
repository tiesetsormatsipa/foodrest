import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession } from '@/lib/auth';
import { restaurantSettingsSchema, hoursSchema } from '@/lib/validations';
import { getMyRestaurantAccess } from '@/lib/restaurant-access';
import { isVendorOperator } from '@/lib/rbac';

// GET vendor's own restaurant — any staff member (owner or accepted team member) can view
export async function GET(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session?.user || !isVendorOperator(session.user.role)) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const access = await getMyRestaurantAccess(session.user.id);
    if (!access.hasAccess || !access.restaurantId) {
      return NextResponse.json({ success: false, error: 'No restaurant found' }, { status: 404 });
    }

    const restaurant = await prisma.restaurant.findUnique({
      where: { id: access.restaurantId, deletedAt: null },
      include: {
        hours: { orderBy: { dayOfWeek: 'asc' } },
        deliveryZones: true,
        category: true,
        menuCategories: { include: { _count: { select: { items: true } } } },
        verifications: true,
        _count: { select: { orders: true, reviews: true, menuItems: true } },
      },
    });

    if (!restaurant) return NextResponse.json({ success: false, error: 'No restaurant found' }, { status: 404 });
    return NextResponse.json({ success: true, data: restaurant, access });
  } catch {
    return NextResponse.json({ success: false, error: 'Server error' }, { status: 500 });
  }
}

// PATCH vendor's own restaurant settings — requires canManageSettings permission
export async function PATCH(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session?.user || !isVendorOperator(session.user.role)) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const access = await getMyRestaurantAccess(session.user.id);
    if (!access.hasAccess || !access.restaurantId) {
      return NextResponse.json({ success: false, error: 'No restaurant found' }, { status: 404 });
    }
    if (!access.canManageSettings) {
      return NextResponse.json({ success: false, error: 'You do not have permission to manage restaurant settings' }, { status: 403 });
    }

    const restaurantId = access.restaurantId;
    const body = await req.json();

    // Update hours
    if (body.hours) {
      const validated = hoursSchema.parse(body.hours);
      await Promise.all(
        validated.map((h) =>
          prisma.restaurantHours.upsert({
            where: { restaurantId_dayOfWeek: { restaurantId, dayOfWeek: h.dayOfWeek } },
            create: { restaurantId, ...h },
            update: { openTime: h.openTime, closeTime: h.closeTime, isClosed: h.isClosed },
          })
        )
      );
      return NextResponse.json({ success: true, message: 'Hours updated' });
    }

    // Update delivery zones
    if (body.deliveryZones !== undefined) {
      await prisma.deliveryZone.deleteMany({ where: { restaurantId } });
      if (body.deliveryZones.length > 0) {
        await prisma.deliveryZone.createMany({
          data: body.deliveryZones.map((z: any) => ({ ...z, restaurantId })),
        });
      }
      return NextResponse.json({ success: true, message: 'Delivery zones updated' });
    }

    // General settings update
    const validated = restaurantSettingsSchema.partial().parse(body);
    const updated = await prisma.restaurant.update({
      where: { id: restaurantId },
      data: validated,
    });

    return NextResponse.json({ success: true, data: updated });
  } catch (err: any) {
    console.error('[PATCH /api/vendor/restaurant]', err);
    if (err.name === 'ZodError') return NextResponse.json({ success: false, error: err.errors[0]?.message }, { status: 400 });
    return NextResponse.json({ success: false, error: 'Server error' }, { status: 500 });
  }
}
