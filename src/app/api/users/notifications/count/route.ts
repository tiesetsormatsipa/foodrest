import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession } from '@/lib/auth';

export async function GET(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session?.user) return NextResponse.json({ count: 0 });

    const count = await prisma.notification.count({
      where: { userId: session.user.id, isRead: false },
    });

    return NextResponse.json({ count });
  } catch {
    return NextResponse.json({ count: 0 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session?.user) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });

    const { notificationId } = await req.json();

    if (notificationId) {
      await prisma.notification.update({ where: { id: notificationId, userId: session.user.id }, data: { isRead: true, readAt: new Date() } });
    } else {
      // Mark all as read
      await prisma.notification.updateMany({ where: { userId: session.user.id, isRead: false }, data: { isRead: true, readAt: new Date() } });
    }

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ success: false, error: 'Server error' }, { status: 500 });
  }
}
