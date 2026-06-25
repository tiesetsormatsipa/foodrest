import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession } from '@/lib/auth';

interface Params { params: { id: string } }

export async function POST(req: NextRequest, { params }: Params) {
  try {
    const session = await getSession();
    if (!session?.user) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });

    await prisma.savedRestaurant.upsert({
      where: { customerId_restaurantId: { customerId: session.user.id, restaurantId: params.id } },
      create: { customerId: session.user.id, restaurantId: params.id },
      update: {},
    });

    return NextResponse.json({ success: true, saved: true });
  } catch {
    return NextResponse.json({ success: false, error: 'Server error' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest, { params }: Params) {
  try {
    const session = await getSession();
    if (!session?.user) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });

    await prisma.savedRestaurant.deleteMany({
      where: { customerId: session.user.id, restaurantId: params.id },
    });

    return NextResponse.json({ success: true, saved: false });
  } catch {
    return NextResponse.json({ success: false, error: 'Server error' }, { status: 500 });
  }
}

export async function GET(req: NextRequest, { params }: Params) {
  try {
    const session = await getSession();
    if (!session?.user) return NextResponse.json({ saved: false });

    const saved = await prisma.savedRestaurant.findUnique({
      where: { customerId_restaurantId: { customerId: session.user.id, restaurantId: params.id } },
    });

    return NextResponse.json({ saved: !!saved });
  } catch {
    return NextResponse.json({ saved: false });
  }
}
