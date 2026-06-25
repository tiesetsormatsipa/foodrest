import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession } from '@/lib/auth';
import { menuItemSchema, menuCategorySchema } from '@/lib/validations';
import { getRestaurantAccess } from '@/lib/restaurant-access';
import { isPlatformAdmin } from '@/lib/rbac';

// GET all menu data for a restaurant (vendor) — any staff member with restaurant access can view
export async function GET(req: NextRequest, { params }: { params: { restaurantId: string } }) {
  try {
    const session = await getSession();
    if (!session?.user) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });

    if (!isPlatformAdmin(session.user.role)) {
      const access = await getRestaurantAccess(session.user.id, params.restaurantId);
      if (!access.hasAccess) return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 });
    }

    const categories = await prisma.menuCategory.findMany({
      where: { restaurantId: params.restaurantId },
      orderBy: { sortOrder: 'asc' },
      include: {
        items: {
          where: { deletedAt: null },
          orderBy: [{ isFeatured: 'desc' }, { sortOrder: 'asc' }],
          include: { variants: true, addons: true },
        },
      },
    });

    return NextResponse.json({ success: true, data: categories });
  } catch {
    return NextResponse.json({ success: false, error: 'Server error' }, { status: 500 });
  }
}

// POST - create menu category or item — requires canEditMenu permission
export async function POST(req: NextRequest, { params }: { params: { restaurantId: string } }) {
  try {
    const session = await getSession();
    if (!session?.user) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });

    if (!isPlatformAdmin(session.user.role)) {
      const access = await getRestaurantAccess(session.user.id, params.restaurantId);
      if (!access.canEditMenu) {
        return NextResponse.json({ success: false, error: 'You do not have permission to edit the menu' }, { status: 403 });
      }
    }

    const body = await req.json();
    const { type, ...data } = body;

    if (type === 'category') {
      const validated = menuCategorySchema.parse(data);
      const category = await prisma.menuCategory.create({
        data: { ...validated, restaurantId: params.restaurantId },
      });
      return NextResponse.json({ success: true, data: category }, { status: 201 });
    }

    if (type === 'item') {
      const validated = menuItemSchema.parse(data);
      const item = await prisma.menuItem.create({
        data: { ...validated, restaurantId: params.restaurantId },
        include: { variants: true, addons: true },
      });
      return NextResponse.json({ success: true, data: item }, { status: 201 });
    }

    return NextResponse.json({ success: false, error: 'type must be "category" or "item"' }, { status: 400 });
  } catch (err: any) {
    if (err.name === 'ZodError') return NextResponse.json({ success: false, error: err.errors[0]?.message }, { status: 400 });
    return NextResponse.json({ success: false, error: 'Server error' }, { status: 500 });
  }
}

// PATCH - update menu item or category — requires canEditMenu permission
export async function PATCH(req: NextRequest, { params }: { params: { restaurantId: string } }) {
  try {
    const session = await getSession();
    if (!session?.user) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });

    if (!isPlatformAdmin(session.user.role)) {
      const access = await getRestaurantAccess(session.user.id, params.restaurantId);
      if (!access.canEditMenu) {
        return NextResponse.json({ success: false, error: 'You do not have permission to edit the menu' }, { status: 403 });
      }
    }

    const body = await req.json();
    const { type, id, ...data } = body;

    if (type === 'item') {
      const validated = menuItemSchema.partial().parse(data);
      const item = await prisma.menuItem.update({
        where: { id, restaurantId: params.restaurantId },
        data: validated,
        include: { variants: true, addons: true },
      });
      return NextResponse.json({ success: true, data: item });
    }

    if (type === 'category') {
      const validated = menuCategorySchema.partial().parse(data);
      const category = await prisma.menuCategory.update({
        where: { id, restaurantId: params.restaurantId },
        data: validated,
      });
      return NextResponse.json({ success: true, data: category });
    }

    return NextResponse.json({ success: false, error: 'Invalid type' }, { status: 400 });
  } catch (err: any) {
    if (err.name === 'ZodError') return NextResponse.json({ success: false, error: err.errors[0]?.message }, { status: 400 });
    return NextResponse.json({ success: false, error: 'Server error' }, { status: 500 });
  }
}

// DELETE - soft-delete item or hard-delete category — requires canEditMenu permission
export async function DELETE(req: NextRequest, { params }: { params: { restaurantId: string } }) {
  try {
    const session = await getSession();
    if (!session?.user) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });

    if (!isPlatformAdmin(session.user.role)) {
      const access = await getRestaurantAccess(session.user.id, params.restaurantId);
      if (!access.canEditMenu) {
        return NextResponse.json({ success: false, error: 'You do not have permission to edit the menu' }, { status: 403 });
      }
    }

    const { type, id } = await req.json();

    if (type === 'item') {
      await prisma.menuItem.update({ where: { id, restaurantId: params.restaurantId }, data: { deletedAt: new Date() } });
    } else if (type === 'category') {
      await prisma.menuCategory.delete({ where: { id, restaurantId: params.restaurantId } });
    }

    return NextResponse.json({ success: true, message: 'Deleted' });
  } catch {
    return NextResponse.json({ success: false, error: 'Server error' }, { status: 500 });
  }
}
