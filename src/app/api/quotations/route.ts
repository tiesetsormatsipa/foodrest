import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession } from '@/lib/auth';
import { generateQuotationNumber } from '@/lib/utils';
import { quotationRequestSchema } from '@/lib/validations';
import { notifyQuotationReceived } from '@/lib/notifications';
import { getMyRestaurantAccess } from '@/lib/restaurant-access';
import { isPlatformAdmin } from '@/lib/rbac';

export async function GET(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session?.user) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });

    const { searchParams } = req.nextUrl;
    const page = parseInt(searchParams.get('page') || '1');
    const status = searchParams.get('status');

    let where: any = {};

    if (isPlatformAdmin(session.user.role)) {
      // Platform staff see all quotations.
    } else if (session.user.role === 'CUSTOMER') {
      where.customerId = session.user.id;
    } else if (session.user.role === 'VENDOR') {
      const access = await getMyRestaurantAccess(session.user.id);
      if (!access.hasAccess || !access.restaurantId) return NextResponse.json({ success: true, data: [], total: 0 });
      where.restaurantId = access.restaurantId;
    }

    if (status) where.status = status;

    const [quotations, total] = await Promise.all([
      prisma.quotation.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * 20,
        take: 20,
        include: {
          customer: { select: { id: true, name: true, email: true, phone: true } },
          restaurant: { select: { id: true, name: true, slug: true, logoImage: true } },
          items: true,
          payment: true,
        },
      }),
      prisma.quotation.count({ where }),
    ]);


    return NextResponse.json({ success: true, data: quotations, total, page });
  } catch {
    return NextResponse.json({ success: false, error: 'Server error' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session?.user) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });

    const body = await req.json();
    const validated = quotationRequestSchema.parse(body);

    const restaurant = await prisma.restaurant.findFirst({
      where: {
        OR: [{ id: validated.restaurantId }, { slug: validated.restaurantId }],
        status: 'ACTIVE',
      },
    });

    if (!restaurant) {
      return NextResponse.json({ success: false, error: 'Restaurant not found or not active' }, { status: 404 });
    }

    const menuItemIds = validated.items.map((item) => item.menuItemId).filter(Boolean) as string[];
    const menuItems = menuItemIds.length
      ? await prisma.menuItem.findMany({
          where: { id: { in: menuItemIds }, restaurantId: restaurant.id, deletedAt: null },
          select: { id: true, name: true, price: true, description: true },
        })
      : [];
    const menuItemMap = new Map(menuItems.map((item) => [item.id, item]));

    const normalizedItems = validated.items.map((item) => {
      if (item.menuItemId) {
        const menuItem = menuItemMap.get(item.menuItemId);
        if (!menuItem) {
          throw new Error(`Menu item "${item.name}" is not available at this restaurant`);
        }
        return {
          menuItemId: menuItem.id,
          name: menuItem.name,
          description: item.notes || menuItem.description || null,
          quantity: item.quantity,
          unitPrice: menuItem.price,
          total: menuItem.price * item.quantity,
          notes: item.notes,
        };
      }

      const unitPrice = item.unitPrice || 0;
      return {
        menuItemId: null,
        name: item.name,
        description: item.notes || null,
        quantity: item.quantity,
        unitPrice,
        total: unitPrice * item.quantity,
        notes: item.notes,
      };
    });

    const subtotal = normalizedItems.reduce((sum, item) => sum + item.total, 0);
    const deliveryFee = validated.serviceType === 'DELIVERY' ? restaurant.deliveryFee : 0;

    const quotationNumber = generateQuotationNumber();
    const eventDate = new Date(validated.eventDate);
    const expiresAt = new Date(Date.now() + restaurant.quotationLeadTime * 60 * 60 * 1000 + 7 * 24 * 60 * 60 * 1000);

    const quotation = await prisma.quotation.create({
      data: {
        quotationNumber,
        customerId: session.user.id,
        restaurantId: restaurant.id,
        status: 'PENDING',
        eventDate,
        eventType: validated.eventType,
        headCount: validated.headCount,
        serviceType: validated.serviceType,
        deliveryAddress: validated.deliveryAddress,
        notes: validated.notes || null,
        subtotal,
        deliveryFee,
        total: subtotal + deliveryFee,
        expiresAt,
        items: {
          create: normalizedItems.map((item) => ({
            menuItemId: item.menuItemId,
            name: item.name,
            description: item.description,
            quantity: item.quantity,
            unitPrice: item.unitPrice,
            total: item.total,
            notes: item.notes,
          })),
        },
      },
      include: { items: true },
    });

    // Notify vendor
    const customer = await prisma.user.findUnique({ where: { id: session.user.id }, select: { name: true } });
    notifyQuotationReceived({
      vendorId: restaurant.ownerId,
      quotationNumber,
      quotationId: quotation.id,
      customerName: customer?.name || 'A customer',
      eventType: validated.eventType,
    }).catch(() => {});

    return NextResponse.json({ success: true, data: quotation }, { status: 201 });
  } catch (err: any) {
    console.error('[POST /api/quotations]', err);
    if (err.name === 'ZodError') return NextResponse.json({ success: false, error: err.errors[0]?.message }, { status: 400 });
    return NextResponse.json({ success: false, error: 'Failed to submit quotation' }, { status: 500 });
  }
}
