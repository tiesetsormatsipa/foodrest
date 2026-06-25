import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireVendor, requireAdmin, getSession } from '@/lib/auth';
import { restaurantSettingsSchema } from '@/lib/validations';
import { isPlatformAdmin } from '@/lib/rbac';

interface Params { params: { id: string } }

export async function GET(req: NextRequest, { params }: Params) {
  try {
    const restaurant = await prisma.restaurant.findUnique({
      where: { id: params.id },
      include: {
        category: true,
        owner: { select: { id: true, name: true, email: true } },
        hours: { orderBy: { dayOfWeek: 'asc' } },
        deliveryZones: true,
        menuCategories: {
          where: { isActive: true },
          orderBy: { sortOrder: 'asc' },
          include: { items: { where: { deletedAt: null }, orderBy: [{ isFeatured: 'desc' }, { sortOrder: 'asc' }], include: { variants: true, addons: true } } },
        },
        reviews: { where: { isVisible: true }, orderBy: { createdAt: 'desc' }, take: 20, include: { customer: { select: { name: true, avatar: true } } } },
        media: { orderBy: { sortOrder: 'asc' } },
        _count: { select: { savedBy: true } },
      },
    });

    if (!restaurant) return NextResponse.json({ success: false, error: 'Not found' }, { status: 404 });

    return NextResponse.json({ success: true, data: restaurant });
  } catch {
    return NextResponse.json({ success: false, error: 'Server error' }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest, { params }: Params) {
  try {
    const session = await getSession();
    if (!session?.user) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });

    const restaurant = await prisma.restaurant.findUnique({ where: { id: params.id } });
    if (!restaurant) return NextResponse.json({ success: false, error: 'Not found' }, { status: 404 });

    const isOwner = restaurant.ownerId === session.user.id;
    const isAdmin = isPlatformAdmin(session.user.role);
    if (!isOwner && !isAdmin) return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 });

    const body = await req.json();

    // Admins can update status fields
    if (isAdmin && body.status) {
      const updated = await prisma.restaurant.update({
        where: { id: params.id },
        data: {
          status: body.status,
          isFeatured: body.isFeatured !== undefined ? body.isFeatured : restaurant.isFeatured,
          isVerified: body.isVerified !== undefined ? body.isVerified : restaurant.isVerified,
        },
      });
      return NextResponse.json({ success: true, data: updated });
    }

    // Owners update their own settings
    const validated = restaurantSettingsSchema.partial().parse(body);
    const updated = await prisma.restaurant.update({
      where: { id: params.id },
      data: validated,
    });

    return NextResponse.json({ success: true, data: updated });
  } catch (err: any) {
    if (err.name === 'ZodError') return NextResponse.json({ success: false, error: err.errors[0]?.message }, { status: 400 });
    return NextResponse.json({ success: false, error: 'Server error' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest, { params }: Params) {
  try {
    const admin = await requireAdmin();
    if (!admin) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });

    await prisma.restaurant.update({
      where: { id: params.id },
      data: { deletedAt: new Date(), status: 'CLOSED' },
    });

    return NextResponse.json({ success: true, message: 'Restaurant closed' });
  } catch {
    return NextResponse.json({ success: false, error: 'Server error' }, { status: 500 });
  }
}
