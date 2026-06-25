import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession, requireVendor } from '@/lib/auth';
import { slugify, generateOrderNumber } from '@/lib/utils';
import { onboardingStep1Schema, onboardingStep2Schema, onboardingStep3Schema } from '@/lib/validations';
import { geocodeOrFallback, getCityFallback } from '@/lib/geocoding';
import type { ApiResponse } from '@/types';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = req.nextUrl;
    const page = Math.max(1, parseInt(searchParams.get('page') || '1'));
    const pageSize = Math.min(50, parseInt(searchParams.get('pageSize') || '12'));
    const q = searchParams.get('q');
    const categorySlug = searchParams.get('category');
    const city = searchParams.get('city');
    const isOpen = searchParams.get('open');
    const delivery = searchParams.get('delivery');
    const pickup = searchParams.get('pickup');
    const verified = searchParams.get('verified');
    const featured = searchParams.get('featured');
    const sortBy = searchParams.get('sort') || '';

    const where: any = { status: 'ACTIVE', deletedAt: null };

    if (q) {
      where.OR = [
        { name: { contains: q, mode: 'insensitive' } },
        { description: { contains: q, mode: 'insensitive' } },
        { tagline: { contains: q, mode: 'insensitive' } },
      ];
    }
    if (categorySlug) {
      const cat = await prisma.category.findUnique({ where: { slug: categorySlug } });
      if (cat) where.categoryId = cat.id;
    }
    if (city) where.city = { contains: city, mode: 'insensitive' };
    if (isOpen === 'true') where.isOpen = true;
    if (delivery === 'true') where.deliveryEnabled = true;
    if (pickup === 'true') where.pickupEnabled = true;
    if (verified === 'true') where.isVerified = true;
    if (featured === 'true') where.isFeatured = true;

    const orderByMap: Record<string, any> = {
      rating: { avgRating: 'desc' },
      newest: { createdAt: 'desc' },
      orders: { totalOrders: 'desc' },
      deliveryFee: { deliveryFee: 'asc' },
    };
    const orderBy = orderByMap[sortBy] || [{ isFeatured: 'desc' }, { avgRating: 'desc' }];

    const [restaurants, total] = await Promise.all([
      prisma.restaurant.findMany({
        where,
        skip: (page - 1) * pageSize,
        take: pageSize,
        orderBy,
        include: {
          category: true,
          _count: { select: { reviews: true } },
        },
      }),
      prisma.restaurant.count({ where }),
    ]);

    return NextResponse.json({
      success: true,
      data: restaurants,
      total,
      page,
      pageSize,
      totalPages: Math.ceil(total / pageSize),
    });
  } catch (err) {
    console.error('[GET /api/restaurants]', err);
    return NextResponse.json({ success: false, error: 'Failed to fetch restaurants' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await requireVendor();
    if (!user) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });

    const body = await req.json();

    // Validate each onboarding step's slice of data — body contains the
    // merged result of steps 1–3 from the onboarding wizard
    const step1 = onboardingStep1Schema.parse(body);
    const step2 = onboardingStep2Schema.parse(body);
    const step3 = onboardingStep3Schema.parse(body);

    if (!body.acceptedAgreement) {
      return NextResponse.json({ success: false, error: 'You must accept the Vendor Agreement to continue' }, { status: 400 });
    }

    // Check if vendor already has a restaurant
    const existing = await prisma.restaurant.findFirst({ where: { ownerId: user.id, deletedAt: null } });
    if (existing) return NextResponse.json({ success: false, error: 'You already have a registered restaurant' }, { status: 400 });

    const baseSlug = slugify(step1.businessName);
    let slug = baseSlug;
    let counter = 1;
    while (await prisma.restaurant.findUnique({ where: { slug } })) {
      slug = `${baseSlug}-${counter++}`;
    }

    // Geocode the restaurant's address so it can be located on maps and used
    // for accurate delivery distance calculations
    const geocoded = await geocodeOrFallback(
      { address: step2.address, suburb: step2.suburb, city: step2.city, postalCode: step2.postalCode },
      getCityFallback(step2.city),
    );

    const restaurant = await prisma.restaurant.create({
      data: {
        slug,
        name: step1.businessName,
        tagline: step1.tagline,
        description: step1.description,
        ownerId: user.id,
        categoryId: step1.categoryId,
        phone: step1.phone,
        email: step1.email,
        website: step1.website || null,
        instagram: step1.instagram || null,
        status: 'PENDING_REVIEW',
        address: step2.address,
        suburb: step2.suburb || null,
        city: step2.city,
        province: step2.province,
        postalCode: step2.postalCode || null,
        latitude: geocoded.lat,
        longitude: geocoded.lng,
        deliveryEnabled: step3.deliveryEnabled,
        pickupEnabled: step3.pickupEnabled,
        deliveryFee: step3.deliveryFee ?? 25,
        minOrderAmount: step3.minOrderAmount ?? 0,
        avgPrepTime: step3.avgPrepTime ?? 30,
        maxDeliveryRadius: step3.maxDeliveryRadius ?? 10,
        quotationLeadTime: step3.quotationLeadTime ?? 48,
      },
    });

    // Create default operating hours
    await prisma.restaurantHours.createMany({
      data: [0, 1, 2, 3, 4, 5, 6].map((day) => ({
        restaurantId: restaurant.id,
        dayOfWeek: day,
        openTime: '08:00',
        closeTime: '21:00',
        isClosed: day === 0, // Closed Sundays by default
      })),
    });

    // Record consent to the Vendor Agreement for audit/compliance purposes
    await prisma.legalAcceptance.create({
      data: {
        userId: user.id,
        documentType: 'vendor_agreement',
        version: '2026-06-19',
        ipAddress: req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || null,
      },
    }).catch((err: any) => console.error('[Restaurant Registration] Failed to record agreement acceptance:', err));

    return NextResponse.json({ success: true, data: restaurant }, { status: 201 });
  } catch (err: any) {
    console.error('[POST /api/restaurants]', err);
    if (err.name === 'ZodError') return NextResponse.json({ success: false, error: err.errors[0]?.message || 'Validation failed' }, { status: 400 });
    return NextResponse.json({ success: false, error: 'Failed to create restaurant' }, { status: 500 });
  }
}
