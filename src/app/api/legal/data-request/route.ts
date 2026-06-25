import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession } from '@/lib/auth';
import { notifyDataSubjectRequest } from '@/lib/notifications';
import { isPlatformAdmin } from '@/lib/rbac';
import { z } from 'zod';

const requestSchema = z.object({
  requesterName: z.string().min(1, 'Name is required'),
  requesterEmail: z.string().email('Valid email is required'),
  type: z.enum(['ACCESS', 'CORRECTION', 'DELETION', 'OBJECTION', 'PORTABILITY']),
  details: z.string().max(2000).optional(),
});

export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    const body = await req.json();
    const validated = requestSchema.parse(body);

    const request = await prisma.dataSubjectRequest.create({
      data: {
        userId: session?.user?.id || null,
        requesterName: validated.requesterName,
        requesterEmail: validated.requesterEmail.toLowerCase().trim(),
        type: validated.type,
        details: validated.details || null,
      },
    });

    await notifyDataSubjectRequest({
      requesterEmail: validated.requesterEmail,
      requesterName: validated.requesterName,
      requestType: validated.type.toLowerCase() as any,
      details: validated.details,
    }).catch((err) => console.error('[Data Subject Request] Notification failed:', err));

    return NextResponse.json({
      success: true,
      message: "Your request has been received. We'll respond within 30 days as required under POPIA.",
      requestId: request.id,
    });
  } catch (err: any) {
    if (err.name === 'ZodError') return NextResponse.json({ success: false, error: err.errors[0]?.message }, { status: 400 });
    console.error('[POST /api/legal/data-request]', err);
    return NextResponse.json({ success: false, error: 'Server error' }, { status: 500 });
  }
}

// GET — admin only: list data subject requests for handling
export async function GET(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session?.user || !isPlatformAdmin(session.user.role)) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const requests = await prisma.dataSubjectRequest.findMany({
      orderBy: { createdAt: 'desc' },
      include: { user: { select: { name: true, email: true } } },
    });

    return NextResponse.json({ success: true, data: requests });
  } catch {
    return NextResponse.json({ success: false, error: 'Server error' }, { status: 500 });
  }
}
