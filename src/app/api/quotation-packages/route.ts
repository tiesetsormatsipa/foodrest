import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession } from '@/lib/auth';
import { getRestaurantAccess, getMyRestaurantAccess } from '@/lib/restaurant-access';
import { isPlatformAdmin } from '@/lib/rbac';
import { slugify } from '@/lib/utils';
import { quotationPackageSchema } from '@/lib/validations';
import { z } from 'zod';

const quotationPackageUpdateSchema = z.object({
  type: z.enum(['CATERING', 'EVENT', 'BIRTHDAY', 'WEDDING', 'CORPORATE', 'SCHOOL_EVENT', 'COMMUNITY_EVENT', 'CUSTOM']).optional(),
  title: z.string().min(2).max(120).optional(),
  slug: z.string().min(2).max(140).optional(),
  description: z.string().min(20).max(3000).optional(),
  images: z.array(z.string()).optional(),
  includedItems: z.array(z.string().min(1)).optional(),
  minQuantity: z.number().int().min(1).optional(),
  maxQuantity: z.number().int().min(1).optional(),
  basePrice: z.number().min(0).optional(),
  pricePerPerson: z.number().min(0).optional(),
  leadTimeHours: z.number().int().min(1).max(720).optional(),
  pickupAvailable: z.boolean().optional(),
  deliveryAvailable: z.boolean().optional(),
  deliveryCost: z.number().min(0).optional(),
  estimatedCompletionTime: z.number().int().min(1).optional(),
  isActive: z.boolean().optional(),
  sortOrder: z.number().int().min(0).optional(),
  items: z.array(z.object({
    name: z.string().min(1).max(120),
    description: z.string().max(500).optional(),
    quantity: z.number().int().min(1).default(1),
    unit: z.string().max(40).optional(),
    sortOrder: z.number().int().min(0).default(0),
  })).optional(),
}).refine((data) => !(data.pickupAvailable === false && data.deliveryAvailable === false), {
  message: 'At least one fulfilment option must be available',
  path: ['pickupAvailable'],
});

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = req.nextUrl;
    const restaurantId = searchParams.get('restaurantId');
    const type = searchParams.get('type');
    const includeInactive = searchParams.get('includeInactive') === 'true';

    const where: any = {};
    if (restaurantId) where.restaurantId = restaurantId;
    if (type) where.type = type;
    if (!includeInactive) where.isActive = true;

    const packages = await prisma.quotationPackage.findMany({
      where,
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'desc' }],
      include: {
        items: { orderBy: { sortOrder: 'asc' } },
        restaurant: { select: { id: true, name: true, slug: true, logoImage: true, city: true, province: true } },
      },
    });

    return NextResponse.json({ success: true, data: packages });
  } catch (err) {
    console.error('[GET /api/quotation-packages]', err);
    return NextResponse.json({ success: false, error: 'Server error' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session?.user) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });

    const body = await req.json();
    const validated = quotationPackageSchema.parse(body);

    const restaurantId = validated.restaurantId || (await getMyRestaurantAccess(session.user.id)).restaurantId;
    if (!restaurantId) return NextResponse.json({ success: false, error: 'Restaurant is required' }, { status: 400 });

    if (!isPlatformAdmin(session.user.role)) {
      const access = await getRestaurantAccess(session.user.id, restaurantId);
      if (!access.canManageQuotes) {
        return NextResponse.json({ success: false, error: 'You do not have permission to manage quotation packages' }, { status: 403 });
      }
    }

    const { items, restaurantId: _ignoredRestaurantId, slug, ...data } = validated;
    const packageSlug = slug || slugify(validated.title);

    const created = await prisma.quotationPackage.create({
      data: {
        ...data,
        slug: packageSlug,
        restaurantId,
        items: { create: items },
      },
      include: { items: true },
    });

    return NextResponse.json({ success: true, data: created }, { status: 201 });
  } catch (err: any) {
    console.error('[POST /api/quotation-packages]', err);
    if (err.name === 'ZodError') return NextResponse.json({ success: false, error: err.errors[0]?.message }, { status: 400 });
    if (err.code === 'P2002') return NextResponse.json({ success: false, error: 'A package with this slug already exists for the restaurant' }, { status: 400 });
    return NextResponse.json({ success: false, error: 'Server error' }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session?.user) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });

    const body = await req.json();
    const { id, ...input } = body;
    if (!id) return NextResponse.json({ success: false, error: 'Package id is required' }, { status: 400 });

    const existing = await prisma.quotationPackage.findUnique({ where: { id }, select: { restaurantId: true } });
    if (!existing) return NextResponse.json({ success: false, error: 'Package not found' }, { status: 404 });

    if (!isPlatformAdmin(session.user.role)) {
      const access = await getRestaurantAccess(session.user.id, existing.restaurantId);
      if (!access.canManageQuotes) {
        return NextResponse.json({ success: false, error: 'You do not have permission to manage quotation packages' }, { status: 403 });
      }
    }

    const validated = quotationPackageUpdateSchema.parse(input);
    const { items, slug, title, ...data } = validated;

    const updated = await prisma.$transaction(async (tx) => {
      if (items) {
        await tx.quotationPackageItem.deleteMany({ where: { quotationPackageId: id } });
      }

      return tx.quotationPackage.update({
        where: { id },
        data: {
          ...data,
          ...(title ? { title } : {}),
          ...(slug ? { slug } : title ? { slug: slugify(title) } : {}),
          ...(items ? { items: { create: items } } : {}),
        },
        include: { items: { orderBy: { sortOrder: 'asc' } } },
      });
    });

    return NextResponse.json({ success: true, data: updated });
  } catch (err: any) {
    console.error('[PATCH /api/quotation-packages]', err);
    if (err.name === 'ZodError') return NextResponse.json({ success: false, error: err.errors[0]?.message }, { status: 400 });
    return NextResponse.json({ success: false, error: 'Server error' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session?.user) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });

    const { id } = await req.json();
    if (!id) return NextResponse.json({ success: false, error: 'Package id is required' }, { status: 400 });

    const existing = await prisma.quotationPackage.findUnique({ where: { id }, select: { restaurantId: true } });
    if (!existing) return NextResponse.json({ success: false, error: 'Package not found' }, { status: 404 });

    if (!isPlatformAdmin(session.user.role)) {
      const access = await getRestaurantAccess(session.user.id, existing.restaurantId);
      if (!access.canManageQuotes) {
        return NextResponse.json({ success: false, error: 'You do not have permission to manage quotation packages' }, { status: 403 });
      }
    }

    await prisma.quotationPackage.update({ where: { id }, data: { isActive: false } });
    return NextResponse.json({ success: true, message: 'Package archived' });
  } catch (err) {
    console.error('[DELETE /api/quotation-packages]', err);
    return NextResponse.json({ success: false, error: 'Server error' }, { status: 500 });
  }
}
