'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { useSession } from 'next-auth/react';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { MobileBottomNav } from '@/components/layout/MobileBottomNav';
import { Modal } from '@/components/ui/index';
import { toast } from '@/store/uiStore';
import { formatPrice, formatDate, QUOTATION_STATUS_COLORS, cn } from '@/lib/utils';
import { ArrowLeft, Calendar, Users, CheckCircle, XCircle, CreditCard, Clock, Loader2, FileText, AlertCircle } from 'lucide-react';

const STATUS_HELP: Record<string, { icon: any; color: string; title: string; desc: string }> = {
  PENDING:         { icon: Clock,         color: 'amber',  title: 'Awaiting Response',        desc: 'The restaurant will respond to your request soon.' },
  VIEWED:          { icon: Clock,         color: 'blue',   title: 'Restaurant Has Seen This',  desc: 'They have viewed your request and are preparing a response.' },
  ACCEPTED:        { icon: CheckCircle,   color: 'green',  title: 'Quote Accepted!',           desc: 'The restaurant accepted your request. Proceed to payment to confirm your booking.' },
  REVISED:         { icon: AlertCircle,   color: 'indigo', title: 'Revised Quote',             desc: 'The restaurant proposed new pricing or terms. Review and decide.' },
  DECLINED:        { icon: XCircle,       color: 'red',    title: 'Quote Declined',            desc: 'The restaurant could not fulfill this request. Try another restaurant.' },
  PAYMENT_PENDING: { icon: CreditCard,    color: 'orange', title: 'Payment Required',          desc: 'Complete payment to confirm your booking.' },
  PAID:            { icon: CheckCircle,   color: 'green',  title: 'Paid & Confirmed',          desc: 'Payment received! Your order is confirmed for the event date.' },
  SCHEDULED:       { icon: Calendar,      color: 'teal',   title: 'Scheduled',                 desc: 'Your order is confirmed and scheduled for the event date.' },
  FULFILLED:       { icon: CheckCircle,   color: 'green',  title: 'Fulfilled',                 desc: 'This quotation has been fulfilled. Thank you!' },
  CANCELED:        { icon: XCircle,       color: 'red',    title: 'Canceled',                  desc: 'This quotation has been canceled.' },
  EXPIRED:         { icon: Clock,         color: 'gray',   title: 'Expired',                   desc: 'This quotation has expired. Please submit a new request.' },
};

export default function QuotationDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { data: session } = useSession();
  const router = useRouter();
  const searchParams = useSearchParams();
  const paymentSuccess = searchParams.get('payment') === 'success';

  const [quotation, setQuotation] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [paying, setPaying] = useState(false);
  const [cancelModal, setCancelModal] = useState(false);
  const [canceling, setCanceling] = useState(false);

  useEffect(() => {
    fetch(`/api/quotations/${id}`)
      .then(r => r.json())
      .then(json => { if (json.success) setQuotation(json.data); })
      .catch(() => toast.error('Failed to load quotation'))
      .finally(() => setLoading(false));
  }, [id]);

  const handlePay = async () => {
    if (!quotation) return;
    setPaying(true);
    try {
      const res = await fetch(`/api/quotations/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'pay', provider: 'test' }),
      });
      const json = await res.json();
      if (!json.success) throw new Error(json.error);
      toast.success('Payment complete!', 'Your booking is confirmed.');
      // Reload
      const updated = await fetch(`/api/quotations/${id}`).then(r => r.json());
      if (updated.success) setQuotation(updated.data);
    } catch (err: any) {
      toast.error('Payment failed', err.message);
    } finally { setPaying(false); }
  };

  const handleCancel = async () => {
    setCanceling(true);
    try {
      const res = await fetch(`/api/quotations/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ customerAction: 'cancel' }),
      });
      const json = await res.json();
      if (!json.success) throw new Error(json.error);
      toast.success('Quotation canceled');
      setCancelModal(false);
      const updated = await fetch(`/api/quotations/${id}`).then(r => r.json());
      if (updated.success) setQuotation(updated.data);
    } catch (err: any) {
      toast.error('Cancel failed', err.message);
    } finally { setCanceling(false); }
  };

  if (loading) {
    return (
      <>
        <Navbar />
        <main className="min-h-screen bg-stone-50 flex items-center justify-center">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </main>
        <Footer />
      </>
    );
  }

  if (!quotation) {
    return (
      <>
        <Navbar />
        <main className="min-h-screen bg-stone-50 flex items-center justify-center">
          <div className="text-center p-8">
            <FileText className="w-12 h-12 text-stone-300 mx-auto mb-4" />
            <h1 className="font-bold text-stone-900 mb-2">Quotation not found</h1>
            <p className="text-muted mb-4">This quotation doesn't exist or you don't have access.</p>
            <Link href="/dashboard" className="btn btn-primary btn-md">Back to Dashboard</Link>
          </div>
        </main>
        <Footer />
      </>
    );
  }

  const statusInfo = STATUS_HELP[quotation.status] || STATUS_HELP['PENDING'];
  const StatusIcon = statusInfo.icon;
  const colorMap: Record<string, string> = {
    amber: 'bg-amber-50 border-amber-200 text-amber-800',
    blue: 'bg-blue-50 border-blue-200 text-blue-800',
    green: 'bg-green-50 border-green-200 text-green-800',
    indigo: 'bg-indigo-50 border-indigo-200 text-indigo-800',
    red: 'bg-red-50 border-red-200 text-red-800',
    orange: 'bg-orange-50 border-orange-200 text-orange-800',
    teal: 'bg-teal-50 border-teal-200 text-teal-800',
    gray: 'bg-stone-50 border-stone-200 text-stone-600',
  };
  const iconColorMap: Record<string, string> = {
    amber: 'text-amber-500', blue: 'text-blue-500', green: 'text-green-500',
    indigo: 'text-indigo-500', red: 'text-red-500', orange: 'text-orange-500',
    teal: 'text-teal-500', gray: 'text-stone-400',
  };

  const canPay = ['ACCEPTED', 'PAYMENT_PENDING'].includes(quotation.status);
  const canCancel = ['PENDING', 'VIEWED', 'REVISED'].includes(quotation.status);

  return (
    <>
      <Navbar />
      <main className="min-h-screen bg-stone-50 py-6 pb-24 md:pb-8">
        <div className="section-container max-w-2xl">
          <Link href="/dashboard" className="inline-flex items-center gap-2 text-sm text-muted hover:text-stone-900 mb-6 transition-colors">
            <ArrowLeft className="w-4 h-4" /> Back to dashboard
          </Link>

          {/* Payment success */}
          {paymentSuccess && (
            <div className="bg-green-50 border border-green-200 rounded-2xl p-4 mb-5 flex items-start gap-3">
              <CheckCircle className="w-5 h-5 text-green-500 flex-shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-green-800">Payment Successful!</p>
                <p className="text-sm text-green-700">Your booking is confirmed. See you at the event!</p>
              </div>
            </div>
          )}

          {/* Status banner */}
          <div className={cn('border rounded-2xl p-4 mb-5 flex items-start gap-3', colorMap[statusInfo.color])}>
            <StatusIcon className={cn('w-5 h-5 flex-shrink-0 mt-0.5', iconColorMap[statusInfo.color])} />
            <div>
              <p className="font-semibold">{statusInfo.title}</p>
              <p className="text-sm opacity-80 mt-0.5">{statusInfo.desc}</p>
            </div>
          </div>

          {/* Quotation header */}
          <div className="card p-5 mb-4">
            <div className="flex items-start justify-between gap-3 mb-4">
              <div>
                <p className="text-xs text-muted">Quotation reference</p>
                <h1 className="font-display font-bold text-xl text-stone-900">{quotation.quotationNumber}</h1>
                <p className="text-xs text-muted mt-1">Submitted {formatDate(quotation.createdAt)}</p>
              </div>
              <span className={cn('badge', QUOTATION_STATUS_COLORS[quotation.status])}>{quotation.status.replace(/_/g, ' ')}</span>
            </div>

            {/* Restaurant */}
            <div className="flex items-center gap-3 p-3 bg-stone-50 rounded-xl mb-4">
              {quotation.restaurant?.logoImage ? (
                <img src={quotation.restaurant.logoImage} alt="" className="w-10 h-10 rounded-xl object-cover" />
              ) : (
                <div className="w-10 h-10 bg-primary-100 rounded-xl flex items-center justify-center text-xl">🍽️</div>
              )}
              <div>
                <p className="font-semibold text-stone-900">{quotation.restaurant?.name}</p>
                <Link href={`/restaurants/${quotation.restaurant?.slug}`} className="text-xs text-primary hover:underline">View restaurant →</Link>
              </div>
            </div>

            {/* Event details */}
            <div className="grid grid-cols-2 gap-3 text-sm">
              {quotation.eventDate && (
                <div className="bg-stone-50 rounded-xl p-3">
                  <p className="text-xs text-muted mb-0.5 flex items-center gap-1"><Calendar className="w-3 h-3" /> Event Date</p>
                  <p className="font-semibold text-stone-900">{formatDate(quotation.eventDate)}</p>
                </div>
              )}
              {quotation.eventType && (
                <div className="bg-stone-50 rounded-xl p-3">
                  <p className="text-xs text-muted mb-0.5">Event Type</p>
                  <p className="font-semibold text-stone-900">{quotation.eventType}</p>
                </div>
              )}
              {quotation.headCount && (
                <div className="bg-stone-50 rounded-xl p-3">
                  <p className="text-xs text-muted mb-0.5 flex items-center gap-1"><Users className="w-3 h-3" /> Head Count</p>
                  <p className="font-semibold text-stone-900">~{quotation.headCount} people</p>
                </div>
              )}
              <div className="bg-stone-50 rounded-xl p-3">
                <p className="text-xs text-muted mb-0.5">Service</p>
                <p className="font-semibold text-stone-900">{quotation.serviceType}</p>
              </div>
            </div>
          </div>

          {/* Items */}
          <div className="card p-5 mb-4">
            <h2 className="font-semibold text-stone-900 mb-3">Items Requested</h2>
            <ul className="space-y-2">
              {quotation.items?.map((item: any) => (
                <li key={item.id} className="flex items-center justify-between text-sm p-3 bg-stone-50 rounded-xl">
                  <div>
                    <span className="font-medium text-stone-900">{item.quantity}× {item.name}</span>
                    {item.notes && <p className="text-xs text-muted italic">"{item.notes}"</p>}
                  </div>
                  <div className="text-right">
                    {item.unitPrice > 0 && <span className="text-xs text-muted">@ {formatPrice(item.unitPrice)} ea</span>}
                    {item.total > 0 && <p className="font-semibold text-stone-900">{formatPrice(item.total)}</p>}
                  </div>
                </li>
              ))}
            </ul>
          </div>

          {/* Customer notes */}
          {quotation.notes && (
            <div className="card p-5 mb-4">
              <h2 className="font-semibold text-stone-900 mb-2">Your Notes</h2>
              <p className="text-sm text-stone-600 leading-relaxed">{quotation.notes}</p>
            </div>
          )}

          {/* Business response */}
          {quotation.businessNotes && (
            <div className="card p-5 mb-4 border-l-4 border-primary">
              <h2 className="font-semibold text-stone-900 mb-2 flex items-center gap-2">
                <img src={quotation.restaurant?.logoImage || ''} alt="" className="w-5 h-5 rounded object-cover" onError={e => { (e.target as HTMLImageElement).style.display = 'none'; }} />
                {quotation.restaurant?.name}'s Response
              </h2>
              <p className="text-sm text-stone-600 leading-relaxed">{quotation.businessNotes}</p>
            </div>
          )}

          {/* Revision notes */}
          {quotation.revisionNotes && (
            <div className="card p-5 mb-4 bg-indigo-50 border border-indigo-100">
              <h2 className="font-semibold text-indigo-900 mb-2">Revision Details</h2>
              <p className="text-sm text-indigo-800">{quotation.revisionNotes}</p>
            </div>
          )}

          {/* Total */}
          {quotation.total > 0 && (
            <div className="card p-5 mb-4">
              <div className="space-y-2 text-sm">
                {quotation.subtotal > 0 && (
                  <div className="flex justify-between text-stone-600"><span>Subtotal</span><span>{formatPrice(quotation.subtotal)}</span></div>
                )}
                {quotation.deliveryFee > 0 && (
                  <div className="flex justify-between text-stone-600"><span>Delivery</span><span>{formatPrice(quotation.deliveryFee)}</span></div>
                )}
                <div className="flex justify-between font-bold text-stone-900 text-base border-t border-border pt-2">
                  <span>Total</span>
                  <span className="text-primary">{formatPrice(quotation.total)}</span>
                </div>
              </div>
            </div>
          )}

          {/* Expiry */}
          {quotation.expiresAt && !['PAID', 'FULFILLED', 'CANCELED', 'DECLINED'].includes(quotation.status) && (
            <div className="text-xs text-center text-muted mb-4">
              This quotation expires on {formatDate(quotation.expiresAt)}
            </div>
          )}

          {/* Action buttons */}
          <div className="space-y-3">
            {canPay && (
              <button onClick={handlePay} disabled={paying} className="btn btn-primary btn-xl w-full">
                {paying ? <><Loader2 className="w-5 h-5 animate-spin" /> Processing…</> : <><CreditCard className="w-5 h-5" /> Pay {formatPrice(quotation.total)} to Confirm</>}
              </button>
            )}
            {canCancel && (
              <button onClick={() => setCancelModal(true)} className="btn btn-secondary btn-md w-full text-red-600 hover:bg-red-50 hover:border-red-200">
                Cancel Quotation
              </button>
            )}
            {['DECLINED', 'EXPIRED', 'CANCELED'].includes(quotation.status) && (
              <Link href={`/quotations/request?restaurant=${quotation.restaurant?.id}`} className="btn btn-primary btn-lg w-full">
                Submit New Request
              </Link>
            )}
          </div>
        </div>
      </main>
      <Footer />
      <MobileBottomNav />

      {/* Cancel confirmation */}
      {cancelModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/40" onClick={() => setCancelModal(false)} />
          <div className="relative bg-white rounded-2xl p-6 max-w-sm w-full shadow-xl animate-slide-up">
            <h2 className="font-bold text-stone-900 mb-2">Cancel this quotation?</h2>
            <p className="text-sm text-muted mb-5">This will notify the restaurant. You can submit a new request at any time.</p>
            <div className="flex gap-3">
              <button onClick={() => setCancelModal(false)} className="btn btn-secondary btn-md flex-1">Keep it</button>
              <button onClick={handleCancel} disabled={canceling} className="btn btn-danger btn-md flex-1">
                {canceling ? '…' : 'Yes, Cancel'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
