import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession } from '@/lib/auth';
import { notifyOrderStatusUpdate } from '@/lib/notifications';
import { getRestaurantAccess } from '@/lib/restaurant-access';
import { isPlatformAdmin } from '@/lib/rbac';

interface Params { params: { id: string } }

export async function GET(req: NextRequest, { params }: Params) {
  try {
    const session = await getSession();
    if (!session?.user) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });

    const order = await prisma.order.findUnique({
      where: { id: params.id },
      include: {
        customer: { select: { id: true, name: true, email: true, phone: true } },
        restaurant: { select: { id: true, name: true, slug: true, logoImage: true, phone: true, address: true, suburb: true, city: true, latitude: true, longitude: true } },
        items: true,
        payment: true,
        delivery: { include: { driver: { include: { user: { select: { name: true, phone: true } } } } } },
      },
    });

    if (!order) return NextResponse.json({ success: false, error: 'Order not found' }, { status: 404 });

    // Access control: customer, restaurant owner/staff, or admin
    const isCustomer = order.customerId === session.user.id;
    const isAdmin = isPlatformAdmin(session.user.role);

    let hasVendorAccess = false;
    if (!isCustomer && !isAdmin) {
      const access = await getRestaurantAccess(session.user.id, order.restaurantId);
      hasVendorAccess = access.hasAccess;
    }

    if (!isCustomer && !isAdmin && !hasVendorAccess) {
      return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 });
    }

    return NextResponse.json({ success: true, data: order });
  } catch {
    return NextResponse.json({ success: false, error: 'Server error' }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest, { params }: Params) {
  try {
    const session = await getSession();
    if (!session?.user) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });

    const order = await prisma.order.findUnique({ where: { id: params.id } });
    if (!order) return NextResponse.json({ success: false, error: 'Order not found' }, { status: 404 });

    const restaurant = await prisma.restaurant.findUnique({ where: { id: order.restaurantId } });
    const isCustomer = order.customerId === session.user.id;
    const isAdmin = isPlatformAdmin(session.user.role);

    let isVendor = false;
    if (!isCustomer && !isAdmin) {
      const access = await getRestaurantAccess(session.user.id, order.restaurantId);
      isVendor = access.canManageOrders;
    }

    if (!isCustomer && !isVendor && !isAdmin) {
      return NextResponse.json({ success: false, error: 'Forbidden — you do not have permission to manage orders for this restaurant' }, { status: 403 });
    }

    const { status, cancelReason } = await req.json();

    // Validate allowed transitions
    const customerAllowed = ['CANCELED'];
    const vendorAllowed = ['CONFIRMED', 'PREPARING', 'READY', 'DRIVER_ASSIGNED', 'PICKED_UP', 'NEAR_DESTINATION', 'DELIVERED', 'OUT_FOR_DELIVERY', 'COMPLETED', 'REJECTED'];
    const adminAllowed = [...customerAllowed, ...vendorAllowed, 'REFUNDED'];

    if (isCustomer && !customerAllowed.includes(status)) {
      return NextResponse.json({ success: false, error: 'Customers can only cancel orders' }, { status: 403 });
    }
    if (isVendor && !isAdmin && !vendorAllowed.includes(status)) {
      return NextResponse.json({ success: false, error: 'Invalid status transition' }, { status: 400 });
    }

    const timestampMap: Record<string, any> = {
      CONFIRMED: { confirmedAt: new Date() },
      PREPARING: { preparedAt: new Date() },
      READY: { readyAt: new Date() },
      DELIVERED: { deliveredAt: new Date() },
      COMPLETED: { completedAt: new Date() },
      CANCELED: { canceledAt: new Date() },
    };

    const updated = await prisma.order.update({
      where: { id: params.id },
      data: {
        status,
        cancelReason: status === 'CANCELED' ? cancelReason : undefined,
        ...timestampMap[status],
      },
    });

    // Notify customer of status change
    notifyOrderStatusUpdate({
      customerId: order.customerId,
      orderNumber: order.orderNumber,
      orderId: order.id,
      status,
      restaurantName: restaurant?.name || 'The restaurant',
    }).catch(() => {});

    return NextResponse.json({ success: true, data: updated });
  } catch {
    return NextResponse.json({ success: false, error: 'Server error' }, { status: 500 });
  }
}
