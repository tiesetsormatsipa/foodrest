import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession } from '@/lib/auth';
import { geocodeOrFallback, getCityFallback } from '@/lib/geocoding';
import { z } from 'zod';

const addressSchema = z.object({
  label: z.string().max(40).default('Home'),
  addressType: z.enum(['HOUSE', 'APARTMENT', 'COMPLEX', 'OFFICE', 'OTHER']).default('HOUSE'),
  formattedAddress: z.string().optional(),
  street: z.string().min(1, 'Street address is required'),
  unitInfo: z.string().optional(),
  suburb: z.string().optional(),
  city: z.string().min(1, 'City is required'),
  province: z.string().min(1, 'Province is required'),
  postalCode: z.string().optional(),
  country: z.string().default('South Africa'),
  latitude: z.number().nullable().optional(),
  longitude: z.number().nullable().optional(),
  gateCode: z.string().optional(),
  deliveryInstructions: z.string().optional(),
  hasPets: z.boolean().default(false),
  petInstructions: z.string().nullable().optional(),
  arrivalInstruction: z.enum(['HOOT', 'CALL', 'KNOCK', 'LEAVE_AT_DOOR']).default('KNOCK'),
  isDefault: z.boolean().default(false),
});

export async function GET() {
  try {
    const session = await getSession();
    if (!session?.user) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });

    const addresses = await prisma.userAddress.findMany({
      where: { userId: session.user.id },
      orderBy: [{ isDefault: 'desc' }, { createdAt: 'desc' }],
    });

    return NextResponse.json({ success: true, data: addresses });
  } catch {
    return NextResponse.json({ success: false, error: 'Server error' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session?.user) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });

    const body = await req.json();
    const validated = addressSchema.parse(body);

    let { latitude, longitude } = validated;
    if (!latitude || !longitude) {
      const geocoded = await geocodeOrFallback(
        { address: validated.street, suburb: validated.suburb, city: validated.city, postalCode: validated.postalCode },
        getCityFallback(validated.city)
      );
      latitude = geocoded.lat;
      longitude = geocoded.lng;
    }

    if (validated.isDefault) {
      await prisma.userAddress.updateMany({ where: { userId: session.user.id }, data: { isDefault: false } });
    }

    const address = await prisma.userAddress.create({
      data: {
        userId: session.user.id,
        label: validated.label,
        addressType: validated.addressType,
        formattedAddress: validated.formattedAddress || null,
        street: validated.street,
        unitInfo: validated.unitInfo || null,
        suburb: validated.suburb || null,
        city: validated.city,
        province: validated.province,
        postalCode: validated.postalCode || null,
        country: validated.country,
        latitude,
        longitude,
        gateCode: validated.gateCode || null,
        deliveryInstructions: validated.deliveryInstructions || null,
        hasPets: validated.hasPets,
        petInstructions: validated.petInstructions || null,
        arrivalInstruction: validated.arrivalInstruction,
        isDefault: validated.isDefault,
      },
    });

    return NextResponse.json({ success: true, data: address }, { status: 201 });
  } catch (err: any) {
    if (err.name === 'ZodError') return NextResponse.json({ success: false, error: err.errors[0]?.message }, { status: 400 });
    return NextResponse.json({ success: false, error: 'Server error' }, { status: 500 });
  }
}
