import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession } from '@/lib/auth';

let lastDbUpdate = 0;
const DB_UPDATE_INTERVAL = 15000; // Update DB every 15s max

export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session?.user) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });

    const { lat, lng } = await req.json();
    if (!lat || !lng) return NextResponse.json({ success: false, error: 'lat and lng required' }, { status: 400 });

    const now = Date.now();
    if (now - lastDbUpdate > DB_UPDATE_INTERVAL) {
      lastDbUpdate = now;
      await prisma.driver.update({
        where: { userId: session.user.id },
        data: { currentLat: lat, currentLng: lng, lastSeenAt: new Date() },
      });
    }

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ success: false, error: 'Server error' }, { status: 500 });
  }
}
