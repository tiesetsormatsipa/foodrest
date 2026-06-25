import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession } from '@/lib/auth';

// GET /api/invites/accept?token=xxx — look up invite details (for the accept-invite page)
export async function GET(req: NextRequest) {
  try {
    const token = req.nextUrl.searchParams.get('token');
    if (!token) return NextResponse.json({ success: false, error: 'Token required' }, { status: 400 });

    const invite = await prisma.restaurantMember.findUnique({
      where: { inviteToken: token },
      include: { restaurant: { select: { name: true, logoImage: true } } },
    });

    if (!invite) return NextResponse.json({ success: false, error: 'Invite not found' }, { status: 404 });
    if (invite.acceptedAt) return NextResponse.json({ success: false, error: 'This invite has already been accepted', alreadyAccepted: true }, { status: 400 });
    if (invite.inviteExpiresAt && invite.inviteExpiresAt < new Date()) {
      return NextResponse.json({ success: false, error: 'This invite has expired', expired: true }, { status: 400 });
    }

    return NextResponse.json({
      success: true,
      data: {
        restaurantName: invite.restaurant.name,
        restaurantLogo: invite.restaurant.logoImage,
        role: invite.role,
        inviteEmail: invite.inviteEmail,
      },
    });
  } catch {
    return NextResponse.json({ success: false, error: 'Server error' }, { status: 500 });
  }
}

// POST /api/invites/accept — accept the invite (requires the user to be logged in
// with an account matching the invited email, or just created one)
export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session?.user) {
      return NextResponse.json({ success: false, error: 'Please log in or create an account first', requiresAuth: true }, { status: 401 });
    }

    const { token } = await req.json();
    if (!token) return NextResponse.json({ success: false, error: 'Token required' }, { status: 400 });

    const invite = await prisma.restaurantMember.findUnique({ where: { inviteToken: token } });
    if (!invite) return NextResponse.json({ success: false, error: 'Invite not found' }, { status: 404 });
    if (invite.acceptedAt) return NextResponse.json({ success: false, error: 'This invite has already been accepted' }, { status: 400 });
    if (invite.inviteExpiresAt && invite.inviteExpiresAt < new Date()) {
      return NextResponse.json({ success: false, error: 'This invite has expired — ask the restaurant owner to resend it' }, { status: 400 });
    }

    // Ensure the logged-in user's email matches the invite (case-insensitive)
    if (invite.inviteEmail && session.user.email?.toLowerCase() !== invite.inviteEmail.toLowerCase()) {
      return NextResponse.json({
        success: false,
        error: `This invite was sent to ${invite.inviteEmail}. Please log in with that email address.`,
      }, { status: 403 });
    }

    // Link the invite to this user's account and mark accepted
    const updated = await prisma.restaurantMember.update({
      where: { id: invite.id },
      data: { userId: session.user.id, acceptedAt: new Date() },
    });

    // Elevate role to VENDOR so they can access /vendor/* dashboard pages
    if (session.user.role === 'CUSTOMER') {
      await prisma.user.update({ where: { id: session.user.id }, data: { role: 'VENDOR' as any } });
    }

    return NextResponse.json({ success: true, data: updated, redirectTo: '/vendor/dashboard' });
  } catch (err: any) {
    if (err.code === 'P2002') {
      return NextResponse.json({ success: false, error: 'You are already a member of this restaurant team' }, { status: 400 });
    }
    return NextResponse.json({ success: false, error: 'Server error' }, { status: 500 });
  }
}
