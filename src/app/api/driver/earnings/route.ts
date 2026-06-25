import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession } from '@/lib/auth';

export async function GET(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session?.user) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });

    const driver = await prisma.driver.findUnique({ where: { userId: session.user.id } });
    if (!driver) return NextResponse.json({ success: false, error: 'Driver not found' }, { status: 404 });

    const [earnings, aggregates, pending] = await Promise.all([
      prisma.driverEarning.findMany({
        where: { driverId: driver.id },
        orderBy: { createdAt: 'desc' },
        take: 50,
        include: {
          delivery: { select: { distanceKm: true, durationMins: true } },
        },
      }),
      prisma.driverEarning.aggregate({
        where: { driverId: driver.id },
        _sum: { netEarning: true, amount: true },
        _count: { id: true },
        _avg: { netEarning: true },
      }),
      prisma.driverEarning.aggregate({
        where: { driverId: driver.id, isPaid: false },
        _sum: { netEarning: true },
      }),
    ]);

    return NextResponse.json({
      success: true,
      data: earnings,
      summary: {
        total: aggregates._sum.netEarning || 0,
        deliveries: aggregates._count.id,
        avgPerDelivery: aggregates._avg.netEarning || 0,
        pending: pending._sum.netEarning || 0,
      },
    });
  } catch {
    return NextResponse.json({ success: false, error: 'Server error' }, { status: 500 });
  }
}
