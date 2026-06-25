import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth';


export async function PATCH(req: NextRequest) {
  try {
    const admin = await requireAdmin();
    if (!admin) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });

    const { userId, action, role } = await req.json();
    if (!userId || !action) return NextResponse.json({ success: false, error: 'userId and action required' }, { status: 400 });

    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) return NextResponse.json({ success: false, error: 'User not found' }, { status: 404 });

    // Prevent admin from deactivating themselves
    if (userId === admin.id && action !== 'change_role') {
      return NextResponse.json({ success: false, error: 'Cannot modify your own account status' }, { status: 400 });
    }

    let updateData: any = {};
    switch (action) {
      case 'activate':   updateData = { isActive: true }; break;
      case 'deactivate': updateData = { isActive: false }; break;
      case 'change_role':
        if (!role || !['SUPERADMIN', 'CUSTOMER', 'VENDOR', 'DRIVER', 'ADMIN'].includes(role)) {
          return NextResponse.json({ success: false, error: 'Invalid role' }, { status: 400 });
        }
        updateData = { role };
        break;
      default:
        return NextResponse.json({ success: false, error: 'Unknown action' }, { status: 400 });
    }

    const updated = await prisma.user.update({
      where: { id: userId },
      data: updateData,
      select: { id: true, name: true, email: true, role: true, isActive: true },
    });

    await prisma.adminAction.create({
      data: { adminId: admin.id, targetType: 'user', targetId: userId, action, metadata: { role } },
    });

    return NextResponse.json({ success: true, data: updated });
  } catch (err: any) {
    console.error('[PATCH /api/admin/users]', err);
    return NextResponse.json({ success: false, error: 'Server error' }, { status: 500 });
  }
}
