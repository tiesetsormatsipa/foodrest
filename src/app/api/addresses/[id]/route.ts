import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession } from '@/lib/auth';

interface Params { params: { id: string } }

export async function PATCH(req: NextRequest, { params }: Params) {
  try {
    const session = await getSession();
    if (!session?.user) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });

    const address = await prisma.userAddress.findUnique({ where: { id: params.id } });
    if (!address || address.userId !== session.user.id) {
      return NextResponse.json({ success: false, error: 'Not found' }, { status: 404 });
    }

    const body = await req.json();

    if (body.isDefault === true) {
      await prisma.userAddress.updateMany({ where: { userId: session.user.id }, data: { isDefault: false } });
    }

    const allowedFields = [
      'label', 'addressType', 'unitInfo', 'gateCode', 'deliveryInstructions',
      'hasPets', 'petInstructions', 'arrivalInstruction', 'isDefault',
    ];
    const updateData: any = {};
    for (const field of allowedFields) {
      if (body[field] !== undefined) updateData[field] = body[field];
    }

    const updated = await prisma.userAddress.update({ where: { id: params.id }, data: updateData });
    return NextResponse.json({ success: true, data: updated });
  } catch {
    return NextResponse.json({ success: false, error: 'Server error' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest, { params }: Params) {
  try {
    const session = await getSession();
    if (!session?.user) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });

    const address = await prisma.userAddress.findUnique({ where: { id: params.id } });
    if (!address || address.userId !== session.user.id) {
      return NextResponse.json({ success: false, error: 'Not found' }, { status: 404 });
    }

    await prisma.userAddress.delete({ where: { id: params.id } });

    // If the deleted address was the default, promote the most recently created remaining one
    if (address.isDefault) {
      const next = await prisma.userAddress.findFirst({ where: { userId: session.user.id }, orderBy: { createdAt: 'desc' } });
      if (next) await prisma.userAddress.update({ where: { id: next.id }, data: { isDefault: true } });
    }

    return NextResponse.json({ success: true, message: 'Address removed' });
  } catch {
    return NextResponse.json({ success: false, error: 'Server error' }, { status: 500 });
  }
}
