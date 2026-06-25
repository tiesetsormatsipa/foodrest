'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { DollarSign, TrendingUp, Package, Calendar, ChevronLeft, Loader2 } from 'lucide-react';
import { formatPrice, formatDate, cn } from '@/lib/utils';
import { toast } from '@/store/uiStore';

function WeekPicker({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <input
      type="week"
      value={value}
      onChange={e => onChange(e.target.value)}
      className="input text-sm py-2 w-auto"
    />
  );
}

export default function DriverEarningsPage() {
  const router = useRouter();
  const [earnings, setEarnings] = useState<any[]>([]);
  const [summary, setSummary] = useState({ total: 0, deliveries: 0, avgPerDelivery: 0, pending: 0 });
  const [loading, setLoading] = useState(true);
  const [selectedPeriod, setSelectedPeriod] = useState('all');

  useEffect(() => {
    fetch('/api/driver/earnings')
      .then(r => r.json())
      .then(json => {
        if (json.success) {
          setEarnings(json.data);
          setSummary(json.summary);
        }
      })
      .catch(() => toast.error('Failed to load earnings'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-dark flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-white" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-dark text-white">
      {/* Header */}
      <header className="px-5 pt-12 pb-5">
        <button onClick={() => router.push('/driver/dashboard')} className="flex items-center gap-2 text-white/60 hover:text-white mb-5 transition-colors text-sm">
          <ChevronLeft className="w-4 h-4" /> Back to Dashboard
        </button>
        <h1 className="font-display font-bold text-2xl">My Earnings</h1>
        <p className="text-white/60 text-sm">Track your income and payouts</p>
      </header>

      <div className="px-5 pb-10 space-y-5">
        {/* Summary cards */}
        <div className="grid grid-cols-2 gap-3">
          <div className="bg-green-900/40 border border-green-700 rounded-2xl p-4">
            <DollarSign className="w-5 h-5 text-green-400 mb-2" />
            <p className="font-display font-bold text-2xl text-white">{formatPrice(summary.total)}</p>
            <p className="text-xs text-green-400">Total Earned</p>
          </div>
          <div className="bg-stone-800 rounded-2xl p-4">
            <Package className="w-5 h-5 text-blue-400 mb-2" />
            <p className="font-display font-bold text-2xl text-white">{summary.deliveries}</p>
            <p className="text-xs text-white/50">Total Deliveries</p>
          </div>
          <div className="bg-stone-800 rounded-2xl p-4">
            <TrendingUp className="w-5 h-5 text-primary mb-2" />
            <p className="font-display font-bold text-2xl text-white">{formatPrice(summary.avgPerDelivery)}</p>
            <p className="text-xs text-white/50">Per Delivery Avg</p>
          </div>
          <div className="bg-amber-900/40 border border-amber-700 rounded-2xl p-4">
            <Calendar className="w-5 h-5 text-amber-400 mb-2" />
            <p className="font-display font-bold text-2xl text-white">{formatPrice(summary.pending)}</p>
            <p className="text-xs text-amber-400">Pending Payout</p>
          </div>
        </div>

        {/* Payout info */}
        <div className="bg-stone-800 rounded-2xl p-4">
          <p className="text-sm font-semibold mb-1">💳 Payout Schedule</p>
          <p className="text-xs text-white/60">Earnings are paid every Friday directly to your registered bank account. Minimum payout is R50. Contact support for payout issues.</p>
        </div>

        {/* Earnings list */}
        <div>
          <p className="text-sm font-semibold mb-3 text-white/80">Earnings History</p>
          {earnings.length === 0 ? (
            <div className="bg-stone-800 rounded-2xl p-8 text-center">
              <DollarSign className="w-10 h-10 text-stone-600 mx-auto mb-3" />
              <p className="text-white/60 text-sm">No earnings yet. Complete your first delivery to start earning!</p>
            </div>
          ) : (
            <div className="space-y-2">
              {earnings.map((e: any) => (
                <div key={e.id} className="bg-stone-800 rounded-xl p-4 flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-white">Delivery #{e.deliveryId?.slice(-6)}</p>
                    <p className="text-xs text-white/50">{formatDate(e.createdAt)}</p>
                    {e.delivery?.distanceKm && (
                      <p className="text-xs text-white/40">{e.delivery.distanceKm.toFixed(1)}km</p>
                    )}
                  </div>
                  <div className="text-right">
                    <p className={cn('font-bold', e.isPaid ? 'text-green-400' : 'text-amber-400')}>
                      {formatPrice(e.netEarning)}
                    </p>
                    <p className="text-[10px] text-white/40">
                      {e.isPaid ? `Paid ${e.paidAt ? formatDate(e.paidAt) : ''}` : 'Pending'}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Commission info */}
        <div className="bg-stone-800 rounded-2xl p-4 text-xs text-white/50 space-y-1">
          <p className="text-white/70 font-semibold text-sm mb-2">How Earnings Work</p>
          <p>• You earn 80% of the delivery fee charged to the customer</p>
          <p>• Foodrest retains 20% as a platform fee</p>
          <p>• Tips (if enabled) go 100% to you</p>
          <p>• Base delivery fees range from R15–R80 depending on distance</p>
        </div>
      </div>
    </div>
  );
}
