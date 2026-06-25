'use client';

import { useState, useEffect, useCallback } from 'react';
import { useForm } from 'react-hook-form';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Modal, EmptyState } from '@/components/ui/index';
import { toast } from '@/store/uiStore';
import { formatPrice, formatDate, QUOTATION_STATUS_COLORS, cn } from '@/lib/utils';
import { FileText, Calendar, Users, Loader2, CheckCircle, XCircle, RefreshCcw } from 'lucide-react';

const STATUS_TABS = ['ALL', 'PENDING', 'VIEWED', 'ACCEPTED', 'REVISED', 'DECLINED', 'PAYMENT_PENDING', 'PAID', 'FULFILLED'];

export default function VendorQuotationsPage() {
  const [quotations, setQuotations] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('ALL');
  const [selected, setSelected] = useState<any>(null);
  const [responseModal, setResponseModal] = useState<{ open: boolean; action: 'accept' | 'decline' | 'revise' } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const { register, handleSubmit, reset, watch } = useForm({
    defaultValues: { businessNotes: '', revisionNotes: '', subtotal: 0, deliveryFee: 0 },
  });
  const action = responseModal?.action;

  const loadQuotations = useCallback(async () => {
    try {
      const params = new URLSearchParams();
      if (activeTab !== 'ALL') params.set('status', activeTab);
      const res = await fetch(`/api/quotations?${params.toString()}`);
      const json = await res.json();
      if (json.success) { setQuotations(json.data); setTotal(json.total); }
    } catch { toast.error('Failed to load'); }
    setLoading(false);
  }, [activeTab]);

  useEffect(() => { setLoading(true); loadQuotations(); }, [loadQuotations]);

  const handleResponse = async (data: any) => {
    if (!selected || !responseModal) return;
    setSubmitting(true);
    try {
      const res = await fetch(`/api/quotations/${selected.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: responseModal.action, ...data }),
      });
      const json = await res.json();
      if (!json.success) throw new Error(json.error);
      toast.success(`Quotation ${responseModal.action}ed`, 'Customer has been notified.');
      setResponseModal(null);
      setSelected(null);
      reset();
      loadQuotations();
    } catch (err: any) {
      toast.error('Failed', err.message);
    } finally { setSubmitting(false); }
  };

  const pendingCount = quotations.filter(q => ['PENDING', 'VIEWED'].includes(q.status)).length;

  return (
    <DashboardLayout title="Quotations" subtitle="Review and respond to customer quote requests">
      {/* Tabs */}
      <div className="flex gap-2 mb-5 overflow-x-auto no-scrollbar pb-1">
        {STATUS_TABS.map(tab => (
          <button key={tab} onClick={() => setActiveTab(tab)}
            className={cn('flex-shrink-0 px-4 py-2 rounded-xl text-xs font-semibold border transition-colors',
              activeTab === tab ? 'bg-primary text-white border-primary' : 'bg-white border-border text-stone-600 hover:border-stone-300')}
          >
            {tab.replace(/_/g, ' ')}
            {tab === 'PENDING' && pendingCount > 0 && <span className="ml-1.5 bg-white/30 px-1.5 py-0.5 rounded-full">{pendingCount}</span>}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map(i => <div key={i} className="card p-5 animate-pulse h-24" />)}
        </div>
      ) : quotations.length === 0 ? (
        <EmptyState icon={<FileText className="w-16 h-16" />} title="No quotations yet" description="Quotation requests from customers will appear here." />
      ) : (
        <div className="space-y-3">
          {quotations.map(q => (
            <div key={q.id} onClick={() => setSelected(q)}
              className={cn('card p-4 cursor-pointer hover:shadow-card-hover hover:border-primary/20 transition-all',
                ['PENDING', 'VIEWED'].includes(q.status) && 'border-l-4 border-l-primary')}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1 flex-wrap">
                    <span className="font-semibold text-stone-900">{q.quotationNumber}</span>
                    <span className={cn('badge text-[10px]', QUOTATION_STATUS_COLORS[q.status])}>{q.status}</span>
                  </div>
                  <p className="text-sm text-stone-700">{q.customer?.name} · {q.eventType || 'Bulk Order'}</p>
                  {q.eventDate && (
                    <p className="text-xs text-muted flex items-center gap-1 mt-0.5">
                      <Calendar className="w-3 h-3" /> Event: {formatDate(q.eventDate)}
                    </p>
                  )}
                  {q.headCount && (
                    <p className="text-xs text-muted flex items-center gap-1">
                      <Users className="w-3 h-3" /> ~{q.headCount} people
                    </p>
                  )}
                  <p className="text-xs text-muted mt-1">{q.items?.length || 0} items · Submitted {formatDate(q.createdAt)}</p>
                </div>
                <div className="text-right flex-shrink-0">
                  {q.total > 0 && <p className="font-bold text-primary">{formatPrice(q.total)}</p>}
                  {['PENDING', 'VIEWED'].includes(q.status) && (
                    <span className="text-xs bg-amber-100 text-amber-800 px-2 py-1 rounded-full font-medium">Needs response</span>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Quotation detail modal */}
      {selected && (
        <Modal isOpen onClose={() => setSelected(null)} title={`Quotation ${selected.quotationNumber}`} size="lg">
          <div className="p-5 space-y-5">
            {/* Customer and event */}
            <div className="grid grid-cols-2 gap-3">
              <InfoBox label="Customer" value={selected.customer?.name} sub={selected.customer?.email} />
              <InfoBox label="Service" value={selected.serviceType} sub={selected.serviceType === 'DELIVERY' ? selected.deliveryAddress || 'Address TBD' : 'Pickup'} />
              {selected.eventDate && <InfoBox label="Event Date" value={formatDate(selected.eventDate)} sub={selected.eventType || ''} />}
              {selected.headCount && <InfoBox label="Head Count" value={`~${selected.headCount} people`} sub="" />}
            </div>

            {/* Items requested */}
            <div>
              <p className="text-xs font-semibold text-muted uppercase tracking-wide mb-2">Items Requested</p>
              <div className="space-y-2">
                {selected.items?.map((item: any) => (
                  <div key={item.id} className="flex items-center justify-between text-sm p-3 bg-stone-50 rounded-xl">
                    <div>
                      <span className="font-medium text-stone-900">{item.quantity}× {item.name}</span>
                      {item.notes && <p className="text-xs text-muted italic">"{item.notes}"</p>}
                    </div>
                    {item.unitPrice > 0 && <span className="text-muted">@ {formatPrice(item.unitPrice)} ea</span>}
                  </div>
                ))}
              </div>
            </div>

            {/* Customer notes */}
            {selected.notes && (
              <div className="bg-amber-50 border border-amber-100 rounded-xl p-4">
                <p className="text-xs font-semibold text-amber-800 mb-1">Customer Notes</p>
                <p className="text-sm text-amber-900">{selected.notes}</p>
              </div>
            )}

            {/* Current total */}
            {selected.total > 0 && (
              <div className="flex justify-between text-sm font-semibold bg-stone-50 p-3 rounded-xl">
                <span className="text-stone-700">Quoted Total</span>
                <span className="text-primary">{formatPrice(selected.total)}</span>
              </div>
            )}

            {/* Vendor notes (if already responded) */}
            {selected.businessNotes && (
              <div className="bg-blue-50 border border-blue-100 rounded-xl p-4">
                <p className="text-xs font-semibold text-blue-800 mb-1">Your Response</p>
                <p className="text-sm text-blue-900">{selected.businessNotes}</p>
              </div>
            )}

            {/* Action buttons */}
            {['PENDING', 'VIEWED'].includes(selected.status) && (
              <div className="grid grid-cols-3 gap-2 pt-2 border-t border-border">
                <button onClick={() => setResponseModal({ open: true, action: 'accept' })} className="btn btn-md bg-green-600 text-white hover:bg-green-700">
                  <CheckCircle className="w-4 h-4" /> Accept
                </button>
                <button onClick={() => setResponseModal({ open: true, action: 'revise' })} className="btn btn-md bg-indigo-600 text-white hover:bg-indigo-700">
                  <RefreshCcw className="w-4 h-4" /> Revise
                </button>
                <button onClick={() => setResponseModal({ open: true, action: 'decline' })} className="btn btn-md bg-red-600 text-white hover:bg-red-700">
                  <XCircle className="w-4 h-4" /> Decline
                </button>
              </div>
            )}

            {selected.status === 'PAID' && (
              <div className="bg-green-50 border border-green-200 rounded-xl p-4 flex items-center gap-3">
                <CheckCircle className="w-5 h-5 text-green-600" />
                <div>
                  <p className="font-semibold text-green-800">Payment Received</p>
                  <p className="text-sm text-green-700">This quotation has been paid. Prepare for the scheduled date.</p>
                </div>
              </div>
            )}
          </div>
        </Modal>
      )}

      {/* Response modal */}
      {responseModal?.open && selected && (
        <Modal isOpen onClose={() => { setResponseModal(null); reset(); }} title={
          action === 'accept' ? '✅ Accept Quotation' :
          action === 'revise' ? '📝 Revise Quotation' :
          '❌ Decline Quotation'
        } size="sm">
          <form onSubmit={handleSubmit(handleResponse)} className="p-5 space-y-4">
            {action === 'revise' && (
              <>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="label">Total (R)</label>
                    <input type="number" step="0.01" min="0" {...register('subtotal', { valueAsNumber: true })} className="input" placeholder="0.00" />
                  </div>
                  <div>
                    <label className="label">Delivery Fee (R)</label>
                    <input type="number" step="0.01" min="0" {...register('deliveryFee', { valueAsNumber: true })} className="input" placeholder="0.00" />
                  </div>
                </div>
                <div>
                  <label className="label">Reason for Revision</label>
                  <textarea {...register('revisionNotes')} rows={2} className="input resize-none text-sm" placeholder="Explain the pricing change…" />
                </div>
              </>
            )}
            <div>
              <label className="label">{action === 'decline' ? 'Reason for Declining' : 'Message to Customer'}</label>
              <textarea {...register('businessNotes')} rows={3} className="input resize-none text-sm"
                placeholder={action === 'accept' ? 'e.g. Confirmed for the date. We will start prep 2 hours before the event.' : action === 'decline' ? 'e.g. Unfortunately fully booked on that date.' : ''}
              />
            </div>
            <div className="flex gap-3">
              <button type="button" onClick={() => { setResponseModal(null); reset(); }} className="btn btn-secondary btn-md flex-1">Cancel</button>
              <button type="submit" disabled={submitting} className={cn('btn btn-md flex-1', action === 'accept' ? 'bg-green-600 text-white' : action === 'revise' ? 'bg-indigo-600 text-white' : 'bg-red-600 text-white')}>
                {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : action === 'accept' ? 'Confirm Accept' : action === 'revise' ? 'Send Revision' : 'Confirm Decline'}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </DashboardLayout>
  );
}

function InfoBox({ label, value, sub }: { label: string; value: string; sub: string }) {
  return (
    <div className="bg-stone-50 rounded-xl p-3">
      <p className="text-xs text-muted mb-0.5">{label}</p>
      <p className="text-sm font-semibold text-stone-900">{value}</p>
      {sub && <p className="text-xs text-muted">{sub}</p>}
    </div>
  );
}
