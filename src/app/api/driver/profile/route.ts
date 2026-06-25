import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession } from '@/lib/auth';

export async function PATCH(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session?.user) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });

    const driver = await prisma.driver.findUnique({ where: { userId: session.user.id } });
    if (!driver) return NextResponse.json({ success: false, error: 'Not found' }, { status: 404 });

    const body = await req.json();
    const allowed = ['operatingRadius', 'currentCity', 'bankName', 'bankAccountNumber', 'bankAccountHolder', 'bankBranchCode', 'vehicleReg', 'profilePhotoUrl'];
    const updateData: any = {};
    for (const key of allowed) {
      if (body[key] !== undefined) updateData[key] = body[key];
    }

    const updated = await prisma.driver.update({ where: { userId: session.user.id }, data: updateData });
    return NextResponse.json({ success: true, data: updated });
  } catch {
    return NextResponse.json({ success: false, error: 'Server error' }, { status: 500 });
  }
}
