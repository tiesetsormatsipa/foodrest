import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession } from '@/lib/auth';

// POST /api/promotions/validate — validate a coupon code at checkout
export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session?.user) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });

    const { code, restaurantId, orderAmount } = await req.json();
    if (!code) return NextResponse.json({ success: false, error: 'Coupon code required' }, { status: 400 });

    const promo = await prisma.promotion.findUnique({
      where: { code: code.toUpperCase().trim() },
      include: { _count: { select: { usages: true } } },
    });

    if (!promo || !promo.isActive) {
      return NextResponse.json({ success: false, error: 'Invalid or expired coupon code' }, { status: 404 });
    }

    const now = new Date();
    if (promo.startsAt && promo.startsAt > now) {
      return NextResponse.json({ success: false, error: 'This coupon is not yet active' }, { status: 400 });
    }
    if (promo.expiresAt && promo.expiresAt < now) {
      return NextResponse.json({ success: false, error: 'This coupon has expired' }, { status: 400 });
    }

    // Check restaurant restriction
    if (promo.restaurantId && promo.restaurantId !== restaurantId) {
      return NextResponse.json({ success: false, error: 'This coupon is not valid for this restaurant' }, { status: 400 });
    }

    // Check minimum order
    if (orderAmount && orderAmount < promo.minOrderAmount) {
      return NextResponse.json({
        success: false,
        error: `Minimum order of R${promo.minOrderAmount.toFixed(2)} required for this coupon`,
      }, { status: 400 });
    }

    // Check usage limit
    if (promo.usageLimit && promo._count.usages >= promo.usageLimit) {
      return NextResponse.json({ success: false, error: 'This coupon has reached its usage limit' }, { status: 400 });
    }

    // Check per-user limit
    const userUsageCount = await prisma.promotionUsage.count({
      where: { promotionId: promo.id, userId: session.user.id },
    });
    if (userUsageCount >= promo.perUserLimit) {
      return NextResponse.json({ success: false, error: `You've already used this coupon the maximum number of times` }, { status: 400 });
    }

    // Calculate discount
    let discountAmount = 0;
    if (promo.type === 'PERCENTAGE') {
      discountAmount = (orderAmount || 0) * (promo.value / 100);
      if (promo.maxDiscount) discountAmount = Math.min(discountAmount, promo.maxDiscount);
    } else if (promo.type === 'FIXED_AMOUNT') {
      discountAmount = Math.min(promo.value, orderAmount || promo.value);
    } else if (promo.type === 'FREE_DELIVERY') {
      discountAmount = 0; // Will be applied to delivery fee at checkout
    }

    return NextResponse.json({
      success: true,
      data: {
        id: promo.id,
        code: promo.code,
        title: promo.title,
        type: promo.type,
        value: promo.value,
        discountAmount: Math.round(discountAmount * 100) / 100,
        freeDelivery: promo.type === 'FREE_DELIVERY',
        description: promo.description,
      },
    });
  } catch {
    return NextResponse.json({ success: false, error: 'Server error' }, { status: 500 });
  }
}
