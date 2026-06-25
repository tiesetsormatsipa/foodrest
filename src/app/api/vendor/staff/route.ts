import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession } from '@/lib/auth';
import { createNotification, sendStaffInviteEmail } from '@/lib/notifications';

async function getOwnedRestaurant(userId: string) {
  return prisma.restaurant.findFirst({ where: { ownerId: userId } });
}

// GET /api/vendor/staff — list all staff members
export async function GET(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session?.user) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });

    const restaurant = await getOwnedRestaurant(session.user.id);
    if (!restaurant) return NextResponse.json({ success: false, error: 'No restaurant found' }, { status: 404 });

    const members = await prisma.restaurantMember.findMany({
      where: { restaurantId: restaurant.id },
      include: { user: { select: { id: true, name: true, email: true, phone: true, avatar: true } } },
      orderBy: [{ role: 'asc' }, { createdAt: 'asc' }],
    });

    // Include owner as first member
    const ownerMember = {
      id: `owner-${restaurant.ownerId}`,
      role: 'OWNER',
      restaurantId: restaurant.id,
      userId: restaurant.ownerId,
      user: await prisma.user.findUnique({ where: { id: restaurant.ownerId }, select: { id: true, name: true, email: true, phone: true } }),
      acceptedAt: restaurant.createdAt,
      createdAt: restaurant.createdAt,
      canManageOrders: true, canEditMenu: true, canManageQuotes: true, canViewAnalytics: true, canManageSettings: true,
    };

    return NextResponse.json({ success: true, data: [ownerMember, ...members] });
  } catch {
    return NextResponse.json({ success: false, error: 'Server error' }, { status: 500 });
  }
}

// POST /api/vendor/staff — invite a staff member
export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session?.user) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });

    const restaurant = await getOwnedRestaurant(session.user.id);
    if (!restaurant) return NextResponse.json({ success: false, error: 'No restaurant found' }, { status: 404 });

    const { email, role, canManageOrders, canEditMenu, canManageQuotes, canViewAnalytics, canManageSettings } = await req.json();

    if (!email) return NextResponse.json({ success: false, error: 'Email required' }, { status: 400 });
    const normalizedEmail = email.toLowerCase().trim();

    if (normalizedEmail === session.user.email?.toLowerCase()) {
      return NextResponse.json({ success: false, error: "You can't invite yourself" }, { status: 400 });
    }

    // Check if user exists
    const invitedUser = await prisma.user.findUnique({ where: { email: normalizedEmail } });

    // Check if already a member (only meaningful if the user account exists)
    if (invitedUser) {
      const existingMember = await prisma.restaurantMember.findUnique({
        where: { restaurantId_userId: { restaurantId: restaurant.id, userId: invitedUser.id } },
      });
      if (existingMember) return NextResponse.json({ success: false, error: 'This person is already a team member' }, { status: 400 });
    } else {
      // Also guard against a duplicate pending invite to the same email
      const pendingInvite = await prisma.restaurantMember.findFirst({
        where: { restaurantId: restaurant.id, inviteEmail: normalizedEmail, acceptedAt: null },
      });
      if (pendingInvite) return NextResponse.json({ success: false, error: 'An invite to this email is already pending' }, { status: 400 });
    }

    const inviteToken = `${Math.random().toString(36).slice(2)}${Date.now().toString(36)}${Math.random().toString(36).slice(2)}`;
    const inviteExpiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days

    const member = await prisma.restaurantMember.create({
      data: {
        restaurantId: restaurant.id,
        userId: invitedUser?.id ?? null, // null until the person registers/accepts
        invitedByUserId: session.user.id,
        inviteEmail: normalizedEmail,
        inviteToken,
        inviteExpiresAt,
        role: role || 'STAFF',
        canManageOrders: canManageOrders ?? true,
        canEditMenu: canEditMenu ?? false,
        canManageQuotes: canManageQuotes ?? false,
        canViewAnalytics: canViewAnalytics ?? false,
        canManageSettings: canManageSettings ?? false,
        acceptedAt: invitedUser ? new Date() : null, // Auto-accept if the user already has an account
      },
    });

    // If the invited person already has an account, elevate their role to VENDOR
    // so they pass middleware and can immediately access /vendor/* dashboard pages
    if (invitedUser && invitedUser.role === 'CUSTOMER') {
      await prisma.user.update({ where: { id: invitedUser.id }, data: { role: 'VENDOR' as any } });
    }

    // Notify existing user in-app
    if (invitedUser) {
      await createNotification({
        userId: invitedUser.id,
        type: 'SYSTEM_MESSAGE' as any,
        title: `You've been added to ${restaurant.name}`,
        message: `${session.user.name} added you as ${(role || 'staff').toLowerCase()} on Foodrest.`,
        data: { restaurantId: restaurant.id, restaurantName: restaurant.name },
      });
    }

    // Send email invite (works for both existing and brand-new users — the
    // accept-invite link handles registration if needed)
    const inviteUrl = `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3500'}/accept-invite?token=${inviteToken}`;
    await sendStaffInviteEmail({
      toEmail: normalizedEmail,
      inviterName: session.user.name || 'A Foodrest vendor',
      restaurantName: restaurant.name,
      role: role || 'STAFF',
      inviteUrl,
      isExistingUser: !!invitedUser,
    }).catch((err) => console.error('[Staff Invite Email] Failed to send:', err));

    return NextResponse.json({ success: true, data: member }, { status: 201 });
  } catch (err: any) {
    if (err.code === 'P2002') return NextResponse.json({ success: false, error: 'This person is already a team member' }, { status: 400 });
    return NextResponse.json({ success: false, error: 'Server error' }, { status: 500 });
  }
}
