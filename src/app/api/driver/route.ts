import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession } from '@/lib/auth';
import { socketEmit } from '@/lib/socket-server';

// GET /api/driver — Get driver profile for current user
export async function GET(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session?.user) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });

    const driver = await prisma.driver.findUnique({
      where: { userId: session.user.id },
      include: {
        user: { select: { id: true, name: true, email: true, phone: true } },
        deliveries: {
          where: { status: { in: ['ASSIGNED', 'DRIVER_EN_ROUTE', 'PICKED_UP'] } },
          include: { order: { include: { restaurant: { select: { id: true, name: true, address: true, latitude: true, longitude: true, logoImage: true } } } } },
          take: 1,
        },
        earnings: { orderBy: { createdAt: 'desc' }, take: 5 },
      },
    });

    if (!driver) {
      return NextResponse.json({ success: false, redirect: 'onboarding', error: 'No driver profile' }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      data: {
        ...driver,
        currentDelivery: driver.deliveries[0] || null,
      },
    });
  } catch {
    return NextResponse.json({ success: false, error: 'Server error' }, { status: 500 });
  }
}

// POST /api/driver — Register as a driver
export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session?.user) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });

    // Check if already registered
    const existing = await prisma.driver.findUnique({ where: { userId: session.user.id } });
    if (existing) return NextResponse.json({ success: false, error: 'Driver profile already exists' }, { status: 400 });

    const body = await req.json();
    const {
      vehicleType, vehicleReg, licenseNumber, idNumber, currentCity,
      operatingRadius, bankName, bankAccountNumber, bankAccountHolder, bankBranchCode,
    } = body;

    // Create driver profile
    const driver = await prisma.driver.create({
      data: {
        userId: session.user.id,
        vehicleType: vehicleType || 'MOTORBIKE',
        vehicleReg: vehicleReg || null,
        licenseNumber: licenseNumber || null,
        idNumber: idNumber || null,
        currentCity: currentCity || null,
        operatingRadius: parseFloat(operatingRadius) || 10,
        bankName: bankName || null,
        bankAccountNumber: bankAccountNumber || null,
        bankAccountHolder: bankAccountHolder || null,
        bankBranchCode: bankBranchCode || null,
        applicationStatus: 'PENDING',
        status: 'OFFLINE',
      },
    });

    // Update user role to DRIVER
    await prisma.user.update({
      where: { id: session.user.id },
      data: { role: 'DRIVER' as any },
    });

    // Record consent to the Driver Partner Agreement (independent contractor status, etc.)
    await prisma.legalAcceptance.create({
      data: {
        userId: session.user.id,
        documentType: 'driver_agreement',
        version: '2026-06-19',
        ipAddress: req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || null,
      },
    }).catch((err: any) => console.error('[Driver Registration] Failed to record agreement acceptance:', err));

    // Notify admins
    socketEmit.newNotification('admin', {
      type: 'DRIVER_APPLICATION',
      title: 'New Driver Application',
      message: `${session.user.name} applied to become a driver in ${currentCity}.`,
    });

    return NextResponse.json({ success: true, data: driver }, { status: 201 });
  } catch (err: any) {
    console.error('[POST /api/driver]', err);
    return NextResponse.json({ success: false, error: 'Failed to create driver profile' }, { status: 500 });
  }
}
