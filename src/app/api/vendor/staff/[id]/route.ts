import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession } from '@/lib/auth';

interface Params { params: { id: string } }

async function getOwnedRestaurant(userId: string) {
  return prisma.restaurant.findFirst({ where: { ownerId: userId } });
}

// PATCH — update member role/permissions
export async function PATCH(req: NextRequest, { params }: Params) {
  try {
    const session = await getSession();
    if (!session?.user) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });

    const restaurant = await getOwnedRestaurant(session.user.id);
    if (!restaurant) return NextResponse.json({ success: false, error: 'No restaurant found' }, { status: 404 });

    const member = await prisma.restaurantMember.findUnique({ where: { id: params.id } });
    if (!member || member.restaurantId !== restaurant.id) {
      return NextResponse.json({ success: false, error: 'Not found' }, { status: 404 });
    }

    const body = await req.json();
    const allowedFields = ['role', 'canManageOrders', 'canEditMenu', 'canManageQuotes', 'canViewAnalytics', 'canManageSettings'];
    const updateData: any = {};
    for (const field of allowedFields) {
      if (body[field] !== undefined) updateData[field] = body[field];
    }

    const updated = await prisma.restaurantMember.update({ where: { id: params.id }, data: updateData });
    return NextResponse.json({ success: true, data: updated });
  } catch {
    return NextResponse.json({ success: false, error: 'Server error' }, { status: 500 });
  }
}

// DELETE — remove staff member
export async function DELETE(req: NextRequest, { params }: Params) {
  try {
    const session = await getSession();
    if (!session?.user) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });

    const restaurant = await getOwnedRestaurant(session.user.id);
    if (!restaurant) return NextResponse.json({ success: false, error: 'No restaurant found' }, { status: 404 });

    const member = await prisma.restaurantMember.findUnique({ where: { id: params.id } });
    if (!member || member.restaurantId !== restaurant.id) {
      return NextResponse.json({ success: false, error: 'Not found' }, { status: 404 });
    }

    await prisma.restaurantMember.delete({ where: { id: params.id } });
    return NextResponse.json({ success: true, message: 'Staff member removed' });
  } catch {
    return NextResponse.json({ success: false, error: 'Server error' }, { status: 500 });
  }
}
