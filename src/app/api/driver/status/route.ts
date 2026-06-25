import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession } from '@/lib/auth';

export async function PATCH(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session?.user) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });

    const driver = await prisma.driver.findUnique({ where: { userId: session.user.id } });
    if (!driver) return NextResponse.json({ success: false, error: 'Driver profile not found' }, { status: 404 });

    if (driver.applicationStatus !== 'APPROVED') {
      return NextResponse.json({ success: false, error: 'Driver not yet approved' }, { status: 403 });
    }

    const { isOnline, status } = await req.json();

    const updated = await prisma.driver.update({
      where: { userId: session.user.id },
      data: {
        isOnline: isOnline ?? driver.isOnline,
        status: status || (isOnline ? 'AVAILABLE' : 'OFFLINE'),
        lastSeenAt: new Date(),
      },
    });

    return NextResponse.json({ success: true, data: updated });
  } catch {
    return NextResponse.json({ success: false, error: 'Server error' }, { status: 500 });
  }
}
