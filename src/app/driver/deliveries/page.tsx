'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Package, ChevronLeft, MapPin, Clock, CheckCircle, XCircle, Loader2 } from 'lucide-react';
import { formatPrice, formatDate, cn } from '@/lib/utils';
import { toast } from '@/store/uiStore';

const STATUS_STYLES: Record<string, { color: string; icon: any; label: string }> = {
  DELIVERED: { color: 'text-green-400', icon: CheckCircle, label: 'Delivered' },
  FAILED:    { color: 'text-red-400',   icon: XCircle,    label: 'Failed' },
  PICKED_UP: { color: 'text-blue-400',  icon: Package,    label: 'In Transit' },
  ASSIGNED:  { color: 'text-amber-400', icon: Clock,      label: 'Assigned' },
  CANCELED:  { color: 'text-stone-500', icon: XCircle,    label: 'Canceled' },
};

export default function DriverDeliveriesPage() {
  const router = useRouter();
  const [deliveries, setDeliveries] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('ALL');

  useEffect(() => {
    setLoading(true);
    const params = filter !== 'ALL' ? `?status=${filter}` : '';
    fetch(`/api/driver/deliveries${params}`)
      .then(r => r.json())
      .then(json => {
        if (json.success) { setDeliveries(json.data); setTotal(json.total); }
      })
      .catch(() => toast.error('Failed to load deliveries'))
      .finally(() => setLoading(false));
  }, [filter]);

  const FILTERS = ['ALL', 'DELIVERED', 'PICKED_UP', 'ASSIGNED', 'FAILED', 'CANCELED'];

  return (
    <div className="min-h-screen bg-dark text-white">
      {/* Header */}
      <header className="px-5 pt-12 pb-5">
        <button onClick={() => router.push('/driver/dashboard')} className="flex items-center gap-2 text-white/60 hover:text-white mb-5 transition-colors text-sm">
          <ChevronLeft className="w-4 h-4" /> Back
        </button>
        <h1 className="font-display font-bold text-2xl">Delivery History</h1>
        <p className="text-white/60 text-sm">{total} total deliveries</p>
      </header>

      <div className="px-5 pb-10 space-y-4">
        {/* Filter tabs */}
        <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
          {FILTERS.map(f => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={cn(
                'flex-shrink-0 px-4 py-2 rounded-xl text-xs font-semibold border transition-colors',
                filter === f ? 'bg-primary text-white border-primary' : 'bg-stone-800 border-stone-700 text-white/60'
              )}
            >
              {f.replace('_', ' ')}
            </button>
          ))}
        </div>

        {/* Deliveries */}
        {loading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
          </div>
        ) : deliveries.length === 0 ? (
          <div className="bg-stone-800 rounded-2xl p-12 text-center">
            <Package className="w-12 h-12 text-stone-600 mx-auto mb-3" />
            <p className="text-white/60">No deliveries found</p>
          </div>
        ) : (
          <div className="space-y-3">
            {deliveries.map((d: any) => {
              const statusConf = STATUS_STYLES[d.status] || STATUS_STYLES['ASSIGNED'];
              const StatusIcon = statusConf.icon;
              return (
                <div key={d.id} className="bg-stone-800 rounded-2xl p-4">
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <div className="flex items-center gap-2">
                      <StatusIcon className={cn('w-4 h-4 flex-shrink-0', statusConf.color)} />
                      <div>
                        <p className="text-sm font-semibold text-white">
                          {d.order?.restaurant?.name || 'Restaurant'}
                        </p>
                        <p className="text-xs text-white/50">{formatDate(d.createdAt)}</p>
                      </div>
                    </div>
                    <div className="text-right flex-shrink-0">
                      <p className={cn('font-bold', d.status === 'DELIVERED' ? 'text-green-400' : 'text-white/60')}>
                        {d.driverEarning > 0 ? formatPrice(d.driverEarning) : '—'}
                      </p>
                      <p className={cn('text-xs', statusConf.color)}>{statusConf.label}</p>
                    </div>
                  </div>

                  <div className="space-y-1.5 text-xs text-white/50">
                    {d.pickupLat && (
                      <div className="flex items-start gap-2">
                        <span className="text-primary mt-0.5">↑</span>
                        <span>Picked up from {d.order?.restaurant?.address || 'restaurant'}</span>
                      </div>
                    )}
                    {d.order?.customer && (
                      <div className="flex items-start gap-2">
                        <span className="text-green-400 mt-0.5">↓</span>
                        <span>Delivered to {d.order?.deliveryAddress || 'customer'}</span>
                      </div>
                    )}
                    <div className="flex items-center gap-4 pt-1">
                      {d.distanceKm && <span>📍 {d.distanceKm.toFixed(1)}km</span>}
                      {d.durationMins && <span>⏱ {d.durationMins}min</span>}
                      {d.pickedUpAt && d.deliveredAt && (
                        <span>🕐 {Math.round((new Date(d.deliveredAt).getTime() - new Date(d.pickedUpAt).getTime()) / 60000)}min trip</span>
                      )}
                    </div>
                  </div>

                  {d.failReason && (
                    <div className="mt-2 text-xs text-red-400 bg-red-900/20 rounded-lg p-2">
                      Failed: {d.failReason}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
