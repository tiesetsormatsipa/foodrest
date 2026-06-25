import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession } from '@/lib/auth';
import { quotationResponseSchema } from '@/lib/validations';
import { notifyQuotationUpdate } from '@/lib/notifications';
import { createQuotationPayment } from '@/lib/payment';
import { getRestaurantAccess } from '@/lib/restaurant-access';
import { isPlatformAdmin } from '@/lib/rbac';

interface Params { params: { id: string } }

export async function GET(req: NextRequest, { params }: Params) {
  try {
    const session = await getSession();
    if (!session?.user) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });

    const quotation = await prisma.quotation.findUnique({
      where: { id: params.id },
      include: {
        customer: { select: { id: true, name: true, email: true, phone: true } },
        restaurant: { select: { id: true, name: true, slug: true, logoImage: true, phone: true, ownerId: true } },
        items: true,
        payment: true,
      },
    });

    if (!quotation) return NextResponse.json({ success: false, error: 'Not found' }, { status: 404 });

    const isCustomer = quotation.customerId === session.user.id;
    const isAdmin = isPlatformAdmin(session.user.role);

    let vendorAccess = { hasAccess: false, canManageQuotes: false } as { hasAccess: boolean; canManageQuotes: boolean };
    if (!isCustomer && !isAdmin) {
      const access = await getRestaurantAccess(session.user.id, quotation.restaurantId);
      vendorAccess = { hasAccess: access.hasAccess, canManageQuotes: access.canManageQuotes };
    }
    const isVendor = vendorAccess.hasAccess;

    if (!isCustomer && !isVendor && !isAdmin) {
      return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 });
    }

    // Mark as VIEWED if vendor is seeing it for the first time
    if (isVendor && quotation.status === 'PENDING') {
      await prisma.quotation.update({ where: { id: params.id }, data: { status: 'VIEWED' } }).catch(() => {});
    }

    return NextResponse.json({ success: true, data: quotation });
  } catch {
    return NextResponse.json({ success: false, error: 'Server error' }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest, { params }: Params) {
  try {
    const session = await getSession();
    if (!session?.user) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });

    const quotation = await prisma.quotation.findUnique({
      where: { id: params.id },
      include: { restaurant: { select: { id: true, ownerId: true, name: true } }, customer: { select: { id: true, name: true, email: true } } },
    });

    if (!quotation) return NextResponse.json({ success: false, error: 'Not found' }, { status: 404 });

    const isCustomer = quotation.customerId === session.user.id;
    const isAdmin = isPlatformAdmin(session.user.role);

    let canRespondAsVendor = false;
    let hasVendorAccess = false;
    if (!isCustomer && !isAdmin) {
      const access = await getRestaurantAccess(session.user.id, quotation.restaurantId);
      hasVendorAccess = access.hasAccess;
      canRespondAsVendor = access.canManageQuotes;
    }

    if (!isCustomer && !hasVendorAccess && !isAdmin) {
      return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 });
    }

    // Staff with restaurant access but without canManageQuotes can view but not respond
    const isVendor = (hasVendorAccess && canRespondAsVendor) || isAdmin;

    const body = await req.json();

    // Customer actions
    if (isCustomer && body.customerAction) {
      if (body.customerAction === 'accept_revision') {
        // Customer accepts vendor's revised quote
        const updated = await prisma.quotation.update({
          where: { id: params.id },
          data: { status: 'PAYMENT_PENDING' },
        });
        return NextResponse.json({ success: true, data: updated });
      }
      if (body.customerAction === 'cancel') {
        const updated = await prisma.quotation.update({ where: { id: params.id }, data: { status: 'CANCELED' } });
        return NextResponse.json({ success: true, data: updated });
      }
    }

    // Customer initiates payment after vendor accepts
    if (isCustomer && body.action === 'pay') {
      if (!['ACCEPTED', 'PAYMENT_PENDING'].includes(quotation.status)) {
        return NextResponse.json({ success: false, error: 'Quotation is not ready for payment' }, { status: 400 });
      }
      const customer = await prisma.user.findUnique({ where: { id: session.user.id } });
      const intent = await createQuotationPayment(
        quotation.id,
        quotation.total,
        customer?.email || '',
        customer?.name || '',
        body.provider || 'test',
      );

      // Test: auto-complete
      if (body.provider === 'test' || !body.provider) {
        await prisma.quotation.update({ where: { id: params.id }, data: { status: 'PAID', scheduledAt: quotation.eventDate } });
      }

      return NextResponse.json({ success: true, data: { checkoutUrl: intent.checkoutUrl, providerRef: intent.providerRef } });
    }

    // Vendor response
    if (isVendor) {
      const validated = quotationResponseSchema.parse(body);

      const statusMap: Record<string, string> = {
        accept:  'ACCEPTED',
        decline: 'DECLINED',
        revise:  'REVISED',
      };
      const newStatus = statusMap[validated.action];
      if (!newStatus) return NextResponse.json({ success: false, error: 'Invalid action' }, { status: 400 });

      const updateData: any = { status: newStatus, businessNotes: validated.businessNotes };

      if (validated.action === 'revise') {
        updateData.revisionNotes = validated.revisionNotes;
        if (validated.subtotal !== undefined) {
          updateData.subtotal = validated.subtotal;
          updateData.deliveryFee = validated.deliveryFee || 0;
          updateData.total = (validated.subtotal || 0) + (validated.deliveryFee || 0);
        }
        if (validated.expiresAt) updateData.expiresAt = new Date(validated.expiresAt);
      }

      if (validated.action === 'accept') {
        updateData.status = 'ACCEPTED';
      }

      const updated = await prisma.quotation.update({ where: { id: params.id }, data: updateData });

      // Notify customer
      notifyQuotationUpdate({
        customerId: quotation.customerId,
        quotationNumber: quotation.quotationNumber,
        quotationId: quotation.id,
        status: newStatus,
        restaurantName: quotation.restaurant.name,
        notes: validated.businessNotes,
      }).catch(() => {});

      return NextResponse.json({ success: true, data: updated });
    }

    return NextResponse.json({ success: false, error: 'No valid action' }, { status: 400 });
  } catch (err: any) {
    console.error('[PATCH /api/quotations/:id]', err);
    if (err.name === 'ZodError') return NextResponse.json({ success: false, error: err.errors[0]?.message }, { status: 400 });
    return NextResponse.json({ success: false, error: 'Server error' }, { status: 500 });
  }
}
