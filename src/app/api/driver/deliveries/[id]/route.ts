import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession } from '@/lib/auth';
import { socketEmit } from '@/lib/socket-server';
import { createNotification } from '@/lib/notifications';

interface Params { params: { id: string } }

const DRIVER_EARNING_RATE = 0.80; // Driver keeps 80% of delivery fee
const PLATFORM_RATE = 0.20;       // Platform keeps 20%
const MAX_BROADCAST_ROUNDS = 5;   // Stop auto re-broadcasting after this many rejection rounds

export async function PATCH(req: NextRequest, { params }: Params) {
  try {
    const session = await getSession();
    if (!session?.user) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });

    const driver = await prisma.driver.findUnique({ where: { userId: session.user.id } });
    if (!driver) return NextResponse.json({ success: false, error: 'Driver profile not found' }, { status: 404 });

    const delivery = await prisma.delivery.findUnique({
      where: { id: params.id },
      include: {
        order: { include: { restaurant: { select: { name: true, address: true, suburb: true, ownerId: true, city: true, latitude: true, longitude: true } }, customer: { select: { id: true, name: true } } } },
      },
    });

    if (!delivery) return NextResponse.json({ success: false, error: 'Delivery not found' }, { status: 404 });

    const { action } = await req.json();
    const now = new Date();

    let updateData: any = {};
    let orderStatusUpdate: string | null = null;

    switch (action) {
      case 'accept':
        if (delivery.driverId && delivery.driverId !== driver.id) {
          return NextResponse.json({ success: false, error: 'Already assigned to another driver' }, { status: 409 });
        }
        updateData = {
          driverId: driver.id,
          status: 'ASSIGNED',
          assignedAt: now,
          driverEarning: (delivery.order?.deliveryFee || 30) * DRIVER_EARNING_RATE,
          platformFee: (delivery.order?.deliveryFee || 30) * PLATFORM_RATE,
        };
        // Update driver to ON_DELIVERY
        await prisma.driver.update({ where: { id: driver.id }, data: { status: 'ON_DELIVERY' } });
        // Notify customer
        socketEmit.deliveryAssigned(delivery.orderId, {
          driverId: driver.id,
          driverName: session.user.name,
          vehicleType: driver.vehicleType,
          message: 'A driver has been assigned to your order!',
        });
        break;

      case 'reject': {
        // Record this driver's rejection so we don't re-offer it to them
        const rejectedDriverIds = Array.from(new Set([...(delivery.rejectedDriverIds || []), driver.id]));

        // If someone else already accepted in the meantime, nothing to do
        if (delivery.driverId && delivery.driverId !== driver.id) {
          return NextResponse.json({ success: true, data: delivery, message: 'Already assigned to another driver' });
        }

        const nextRound = (delivery.broadcastRound || 0) + 1;
        updateData = { rejectedDriverIds, broadcastRound: nextRound };

        const updatedDelivery = await prisma.delivery.update({ where: { id: params.id }, data: updateData });

        // Re-broadcast to other drivers in the city, excluding everyone who already rejected,
        // as long as we haven't exceeded the max retry rounds and the delivery is still unassigned
        if (nextRound <= MAX_BROADCAST_ROUNDS && delivery.order?.restaurant?.city && !delivery.driverId) {
          const restaurant = delivery.order.restaurant;
          let distanceKm = delivery.distanceKm || 5;

          socketEmit.broadcastDelivery(restaurant.city!, {
            deliveryId: delivery.id,
            orderId: delivery.orderId,
            restaurantName: restaurant.name,
            restaurantAddress: `${restaurant.address || ''}, ${restaurant.suburb || ''}`,
            restaurantLat: restaurant.latitude || 0,
            restaurantLng: restaurant.longitude || 0,
            customerAddress: delivery.order.deliveryAddress || '',
            estimatedDistanceKm: Math.round(distanceKm * 10) / 10,
            estimatedEarning: (delivery.order.deliveryFee || 25) * DRIVER_EARNING_RATE,
            expiresIn: 60,
            excludeDriverIds: rejectedDriverIds,
          });
        } else if (nextRound > MAX_BROADCAST_ROUNDS) {
          // Exhausted retries — flag for admin/restaurant attention
          console.warn(`[Delivery ${delivery.id}] Exceeded max broadcast rounds (${MAX_BROADCAST_ROUNDS}) with no driver acceptance.`);
          socketEmit.orderStatusUpdate(delivery.orderId, {
            orderId: delivery.orderId,
            status: delivery.order ? 'PREPARING' : 'PENDING',
            message: "We're having trouble finding a driver — your order may take a little longer than usual.",
            timestamp: now.toISOString(),
          });
        }

        return NextResponse.json({ success: true, data: updatedDelivery });
      }

      case 'picked_up':
        if (delivery.driverId !== driver.id) return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 });
        updateData = { status: 'PICKED_UP', pickedUpAt: now };
        orderStatusUpdate = 'OUT_FOR_DELIVERY';
        socketEmit.orderStatusUpdate(delivery.orderId, {
          orderId: delivery.orderId,
          status: 'OUT_FOR_DELIVERY',
          message: `${session.user.name} has picked up your order and is on the way!`,
          timestamp: now.toISOString(),
        });
        break;

      case 'delivered':
        if (delivery.driverId !== driver.id) return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 });
        updateData = { status: 'DELIVERED', deliveredAt: now };
        orderStatusUpdate = 'COMPLETED';

        // Record earnings
        const earning = delivery.driverEarning || 0;
        await prisma.driverEarning.create({
          data: {
            driverId: driver.id,
            deliveryId: delivery.id,
            orderId: delivery.orderId,
            amount: delivery.order?.deliveryFee || 30,
            platformCut: (delivery.order?.deliveryFee || 30) * PLATFORM_RATE,
            netEarning: earning,
          },
        });
        await prisma.driver.update({
          where: { id: driver.id },
          data: {
            status: 'AVAILABLE',
            totalDeliveries: { increment: 1 },
            totalEarnings: { increment: earning },
          },
        });
        socketEmit.orderStatusUpdate(delivery.orderId, {
          orderId: delivery.orderId,
          status: 'COMPLETED',
          message: 'Your order has been delivered! Enjoy your meal 🎉',
          timestamp: now.toISOString(),
        });
        break;

      case 'failed':
        updateData = { status: 'FAILED', failedAt: now, failReason: req.headers.get('x-fail-reason') || 'Unknown' };
        await prisma.driver.update({ where: { id: driver.id }, data: { status: 'AVAILABLE' } });
        break;

      default:
        return NextResponse.json({ success: false, error: 'Invalid action' }, { status: 400 });
    }

    const updated = await prisma.delivery.update({ where: { id: params.id }, data: updateData });

    // Update order status if needed
    if (orderStatusUpdate && delivery.orderId) {
      const timestamps: Record<string, Date> = {};
      if (orderStatusUpdate === 'COMPLETED') { timestamps.completedAt = now; }
      await prisma.order.update({
        where: { id: delivery.orderId },
        data: { status: orderStatusUpdate as any, ...timestamps },
      });
    }

    return NextResponse.json({ success: true, data: updated });
  } catch (err: any) {
    console.error('[PATCH /api/driver/deliveries/:id]', err);
    return NextResponse.json({ success: false, error: 'Server error' }, { status: 500 });
  }
}
