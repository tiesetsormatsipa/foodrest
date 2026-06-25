import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession } from '@/lib/auth';

export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session?.user) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });

    const { driverId, orderId, rating, comment } = await req.json();

    if (!driverId || !rating || rating < 1 || rating > 5) {
      return NextResponse.json({ success: false, error: 'Valid driverId and rating (1-5) required' }, { status: 400 });
    }

    // Create rating record
    await prisma.driverRating.create({
      data: {
        driverId,
        customerId: session.user.id,
        orderId: orderId || null,
        rating,
        comment: comment || null,
      },
    });

    // Recalculate driver's average rating
    const stats = await prisma.driverRating.aggregate({
      where: { driverId },
      _avg: { rating: true },
      _count: { rating: true },
    });

    await prisma.driver.update({
      where: { id: driverId },
      data: {
        avgRating: stats._avg.rating || 0,
        totalRatings: stats._count.rating,
      },
    });

    return NextResponse.json({ success: true, avgRating: stats._avg.rating });
  } catch (err: any) {
    if (err.code === 'P2002') return NextResponse.json({ success: false, error: 'Already rated this driver for this order' }, { status: 409 });
    return NextResponse.json({ success: false, error: 'Server error' }, { status: 500 });
  }
}
