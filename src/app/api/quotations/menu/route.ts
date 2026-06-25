import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    const restaurantRef = req.nextUrl.searchParams.get('restaurant');
    if (!restaurantRef) {
      return NextResponse.json({ success: false, error: 'Restaurant is required' }, { status: 400 });
    }

    const restaurant = await prisma.restaurant.findFirst({
      where: {
        OR: [{ id: restaurantRef }, { slug: restaurantRef }],
        status: 'ACTIVE',
        deletedAt: null,
      },
      select: {
        id: true,
        slug: true,
        name: true,
        tagline: true,
        logoImage: true,
        coverImage: true,
        deliveryEnabled: true,
        pickupEnabled: true,
        deliveryFee: true,
        quotationLeadTime: true,
        minOrderAmount: true,
        avgRating: true,
        totalReviews: true,
        city: true,
        suburb: true,
        menuCategories: {
          where: { isActive: true },
          orderBy: { sortOrder: 'asc' },
          select: {
            id: true,
            name: true,
            description: true,
            items: {
              where: { deletedAt: null },
              orderBy: [{ isFeatured: 'desc' }, { sortOrder: 'asc' }],
              select: {
                id: true,
                name: true,
                description: true,
                price: true,
                image: true,
                tags: true,
                allergens: true,
                isAvailable: true,
                isFeatured: true,
                variants: true,
                addons: true,
              },
            },
          },
        },
      },
    });

    if (!restaurant) {
      return NextResponse.json({ success: false, error: 'Restaurant not found' }, { status: 404 });
    }

    return NextResponse.json({ success: true, data: restaurant });
  } catch (err) {
    console.error('[GET /api/quotations/menu]', err);
    return NextResponse.json({ success: false, error: 'Failed to load quotation menu' }, { status: 500 });
  }
}
