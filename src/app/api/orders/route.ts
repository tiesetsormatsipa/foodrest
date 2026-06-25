import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession } from '@/lib/auth';
import { generateOrderNumber, calculateDistance } from '@/lib/utils';
import { notifyOrderConfirmation, notifyVendorNewOrder } from '@/lib/notifications';
import { checkoutSchema } from '@/lib/validations';
import { socketEmit } from '@/lib/socket-server';
import { geocodeOrFallback, getCityFallback } from '@/lib/geocoding';
import { getMyRestaurantAccess } from '@/lib/restaurant-access';
import { isPlatformAdmin } from '@/lib/rbac';

export async function GET(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session?.user) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });

    const { searchParams } = req.nextUrl;
    const page = parseInt(searchParams.get('page') || '1');
    const pageSize = 20;

    const where: any = isPlatformAdmin(session.user.role) ? {} : { customerId: session.user.id };
    if (session.user.role === 'VENDOR') {
      // Resolve restaurant access for owners AND accepted staff members
      const access = await getMyRestaurantAccess(session.user.id);
      if (!access.hasAccess || !access.restaurantId) return NextResponse.json({ success: true, data: [], total: 0 });
      where.restaurantId = access.restaurantId;
      delete where.customerId;
    }

    const status = searchParams.get('status');
    if (status) where.status = status;

    const [orders, total] = await Promise.all([
      prisma.order.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
        include: {
          customer: { select: { id: true, name: true, phone: true, email: true } },
          restaurant: { select: { id: true, name: true, slug: true, logoImage: true } },
          items: true,
          payment: true,
        },
      }),
      prisma.order.count({ where }),
    ]);


    return NextResponse.json({ success: true, data: orders, total, page, pageSize });
  } catch (err) {
    console.error('[GET /api/orders]', err);
    return NextResponse.json({ success: false, error: 'Server error' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session?.user) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });

    const body = await req.json();
    const { items, restaurantId, subtotal, deliveryFee, serviceFee, discountAmount, total, couponCode, ...rest } = body;

    if (!restaurantId || !items?.length) {
      return NextResponse.json({ success: false, error: 'Restaurant and items are required' }, { status: 400 });
    }

    const restaurant = await prisma.restaurant.findUnique({ where: { id: restaurantId, status: 'ACTIVE' } });
    if (!restaurant) return NextResponse.json({ success: false, error: 'Restaurant not found or unavailable' }, { status: 404 });
    if (!restaurant.isOpen) return NextResponse.json({ success: false, error: 'Restaurant is currently closed' }, { status: 400 });

    // Validate min order
    if (subtotal < restaurant.minOrderAmount) {
      return NextResponse.json({ success: false, error: `Minimum order is ${restaurant.minOrderAmount}` }, { status: 400 });
    }

    const orderNumber = generateOrderNumber();
    const commissionRate = Number(process.env.FOODREST_COMMISSION_RATE || 0.15);
    const commissionAmount = Math.round((subtotal * commissionRate) * 100) / 100;
    const restaurantPayoutAmount = Math.max(0, Math.round((subtotal - commissionAmount) * 100) / 100);

    const order = await prisma.order.create({
      data: {
        orderNumber,
        customerId: session.user.id,
        restaurantId,
        status: 'PENDING',
        serviceType: rest.serviceType || 'DELIVERY',
        subtotal,
        deliveryFee: deliveryFee || 0,
        serviceFee: serviceFee || 0,
        discountAmount: discountAmount || 0,
        total,
        deliveryAddress: rest.deliveryAddress,
        deliverySuburb: rest.deliverySuburb,
        deliveryCity: rest.deliveryCity,
        deliveryNotes: rest.deliveryNotes,
        notes: rest.notes,
        couponCode,
        scheduledAt: rest.scheduledAt ? new Date(rest.scheduledAt) : null,
        items: {
          create: items.map((item: any) => ({
            menuItemId: item.menuItemId || null,
            name: item.name,
            price: item.price,
            quantity: item.quantity,
            variants: item.variants || null,
            addons: item.addons || null,
            notes: item.notes || null,
            subtotal: item.subtotal,
          })),
        },
        payment: {
          create: {
            amount: total,
            currency: 'ZAR',
            status: rest.paymentProvider === 'test' ? 'COMPLETED' : 'PENDING',
            provider: rest.paymentProvider || 'test',
            providerRef: rest.paymentProvider === 'test' ? `TEST-${Date.now()}` : null,
            platformCommissionRate: commissionRate,
            commissionAmount,
            restaurantPayoutAmount,
          },
        },
      },
      include: { items: true, restaurant: { select: { name: true } } },
    });

    // Auto-confirm test payments
    if (rest.paymentProvider === 'test') {
      await prisma.order.update({ where: { id: order.id }, data: { status: 'CONFIRMED', confirmedAt: new Date() } });
      await prisma.restaurantBalance.upsert({
        where: { restaurantId },
        update: {
          grossRevenue: { increment: total },
          commissionTotal: { increment: commissionAmount },
          pendingPayoutAmount: { increment: restaurantPayoutAmount },
          lastCalculatedAt: new Date(),
        },
        create: {
          restaurantId,
          grossRevenue: total,
          commissionTotal: commissionAmount,
          pendingPayoutAmount: restaurantPayoutAmount,
        },
      });
    }

    // Create Delivery record + broadcast to nearby drivers (DELIVERY orders only)
    if (rest.serviceType === 'DELIVERY') {
      // Resolve delivery coordinates: use provided lat/lng, else geocode the address,
      // else fall back to the city center so the order can still proceed
      let dropoffLat = rest.deliveryLat || null;
      let dropoffLng = rest.deliveryLng || null;

      if (!dropoffLat || !dropoffLng) {
        const geocoded = await geocodeOrFallback(
          {
            address: rest.deliveryAddress,
            suburb: rest.deliverySuburb,
            city: rest.deliveryCity,
          },
          getCityFallback(rest.deliveryCity || restaurant.city),
        );
        dropoffLat = geocoded.lat;
        dropoffLng = geocoded.lng;
      }

      // Calculate real distance via Haversine formula (restaurant -> dropoff)
      let distanceKm = 5; // sane default if either coordinate pair is missing
      if (restaurant.latitude && restaurant.longitude && dropoffLat && dropoffLng) {
        distanceKm = calculateDistance(restaurant.latitude, restaurant.longitude, dropoffLat, dropoffLng);
      }

      const delivery = await prisma.delivery.create({
        data: {
          orderId: order.id,
          status: 'UNASSIGNED',
          pickupLat: restaurant.latitude,
          pickupLng: restaurant.longitude,
          dropoffLat,
          dropoffLng,
          distanceKm,
        },
      });

      // Broadcast to available drivers in the restaurant's city
      if (restaurant.city) {
        await prisma.delivery.update({ where: { id: delivery.id }, data: { status: 'BROADCAST', broadcastedAt: new Date() } });
        socketEmit.broadcastDelivery(restaurant.city, {
          deliveryId: delivery.id,
          orderId: order.id,
          restaurantName: restaurant.name,
          restaurantAddress: `${restaurant.address || ''}, ${restaurant.suburb || ''}`,
          restaurantLat: restaurant.latitude || 0,
          restaurantLng: restaurant.longitude || 0,
          customerAddress: `${rest.deliveryAddress || ''}, ${rest.deliveryCity || ''}`,
          estimatedDistanceKm: Math.round(distanceKm * 10) / 10,
          estimatedEarning: (deliveryFee || 25) * 0.8,
          expiresIn: 60,
          excludeDriverIds: [],
        });
      }
    }

    // Update menu item sold counts
    for (const item of items) {
      if (item.menuItemId) {
        prisma.menuItem.update({ where: { id: item.menuItemId }, data: { totalSold: { increment: item.quantity } } }).catch(() => {});
      }
    }
    prisma.restaurant.update({ where: { id: restaurantId }, data: { totalOrders: { increment: 1 } } }).catch(() => {});

    // Real-time: notify restaurant dashboard of new order
    socketEmit.newOrder(restaurantId, { ...order, items });

    // Notifications
    const customer = await prisma.user.findUnique({ where: { id: session.user.id } });
    if (customer) {
      notifyOrderConfirmation({
        customerId: session.user.id,
        customerEmail: customer.email!,
        customerPhone: customer.phone,
        customerName: customer.name || 'Customer',
        orderNumber,
        orderId: order.id,
        restaurantName: restaurant.name,
        total,
        serviceType: rest.serviceType,
      }).catch(() => {});
    }
    notifyVendorNewOrder({ vendorId: restaurant.ownerId, orderNumber, orderId: order.id, restaurantName: restaurant.name, total }).catch(() => {});

    return NextResponse.json({ success: true, data: order }, { status: 201 });
  } catch (err: any) {
    console.error('[POST /api/orders]', err);
    return NextResponse.json({ success: false, error: err.message || 'Failed to place order' }, { status: 500 });
  }
}
