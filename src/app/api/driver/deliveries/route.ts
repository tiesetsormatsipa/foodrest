import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession } from '@/lib/auth';

export async function GET(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session?.user) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });

    const driver = await prisma.driver.findUnique({ where: { userId: session.user.id } });
    if (!driver) return NextResponse.json({ success: false, error: 'Not found' }, { status: 404 });

    const { searchParams } = req.nextUrl;
    const limit = parseInt(searchParams.get('limit') || '20');
    const page = parseInt(searchParams.get('page') || '1');
    const status = searchParams.get('status');

    const where: any = { driverId: driver.id };
    if (status) where.status = status;

    const [deliveries, total] = await Promise.all([
      prisma.delivery.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
        include: {
          order: {
            include: {
              restaurant: { select: { name: true, address: true, logoImage: true } },
              customer: { select: { name: true } },
            },
          },
        },
      }),
      prisma.delivery.count({ where }),
    ]);

    return NextResponse.json({ success: true, data: deliveries, total, page });
  } catch {
    return NextResponse.json({ success: false, error: 'Server error' }, { status: 500 });
  }
}
