'use client';

import { useState, useEffect } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Modal } from '@/components/ui/index';
import { toast } from '@/store/uiStore';
import { formatDate, cn } from '@/lib/utils';
import { Search, Bike, Car, CheckCircle, XCircle, Clock, MapPin, Star } from 'lucide-react';

const STATUS_COLORS: Record<string, string> = {
  PENDING:      'bg-amber-100 text-amber-800',
  UNDER_REVIEW: 'bg-blue-100 text-blue-800',
  APPROVED:     'bg-green-100 text-green-800',
  REJECTED:     'bg-red-100 text-red-800',
  SUSPENDED:    'bg-red-100 text-red-700',
};

const ONLINE_COLORS: Record<string, string> = {
  AVAILABLE:    'bg-green-100 text-green-700',
  ON_DELIVERY:  'bg-blue-100 text-blue-700',
  OFFLINE:      'bg-stone-100 text-stone-500',
  SUSPENDED:    'bg-red-100 text-red-600',
};

const VEHICLE_ICONS: Record<string, string> = {
  BICYCLE: '🚲', MOTORBIKE: '🏍️', CAR: '🚗', BAKKIE: '🛻', ON_FOOT: '🚶',
};

export default function AdminDriversPage() {
  const [drivers, setDrivers] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('ALL');
  const [selected, setSelected] = useState<any>(null);
  const [actionNotes, setActionNotes] = useState('');
  const [actionLoading, setActionLoading] = useState(false);

  const loadDrivers = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (filter !== 'ALL') params.set('applicationStatus', filter);
      if (search) params.set('q', search);
      const res = await fetch(`/api/admin/drivers?${params.toString()}`);
      const json = await res.json();
      if (json.success) { setDrivers(json.data); setTotal(json.total); }
    } catch { toast.error('Failed to load drivers'); }
    setLoading(false);
  };

  useEffect(() => { loadDrivers(); }, [filter]);

  const handleAction = async (driverId: string, action: string) => {
    setActionLoading(true);
    try {
      const res = await fetch('/api/admin/drivers', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ driverId, action, notes: actionNotes }),
      });
      const json = await res.json();
      if (!json.success) throw new Error(json.error);
      toast.success(`Driver ${action}d`);
      setSelected(null);
      setActionNotes('');
      loadDrivers();
    } catch (err: any) { toast.error('Action failed', err.message); }
    finally { setActionLoading(false); }
  };

  const FILTER_TABS = ['ALL', 'PENDING', 'UNDER_REVIEW', 'APPROVED', 'SUSPENDED', 'REJECTED'];

  return (
    <DashboardLayout title="Driver Management" subtitle={`${total} registered drivers`}>
      {/* Filter tabs */}
      <div className="flex gap-2 mb-5 overflow-x-auto no-scrollbar pb-1">
        {FILTER_TABS.map(f => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={cn('flex-shrink-0 px-4 py-2 rounded-xl text-xs font-semibold border transition-colors',
              filter === f ? 'bg-primary text-white border-primary' : 'bg-white border-border text-stone-600')}
          >
            {f.replace(/_/g, ' ')}
          </button>
        ))}
      </div>

      {/* Search */}
      <div className="flex gap-3 mb-5">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted" />
          <input value={search} onChange={e => setSearch(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') loadDrivers(); }} placeholder="Search by name, city…" className="input pl-10" />
        </div>
        <button onClick={loadDrivers} className="btn btn-secondary btn-md">Search</button>
      </div>

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-stone-50 border-b border-border">
              <tr>
                {['Driver', 'Vehicle', 'City', 'Application', 'Status', 'Deliveries', 'Rating', 'Joined', 'Actions'].map(h => (
                  <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-muted uppercase tracking-wide whitespace-nowrap">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-50">
              {loading ? Array.from({ length: 6 }).map((_, i) => (
                <tr key={i} className="animate-pulse">
                  {Array.from({ length: 9 }).map((_, j) => <td key={j} className="px-4 py-3"><div className="h-4 bg-stone-100 rounded" /></td>)}
                </tr>
              )) : drivers.length === 0 ? (
                <tr><td colSpan={9} className="px-4 py-12 text-center text-muted">No drivers found</td></tr>
              ) : drivers.map((d: any) => (
                <tr key={d.id} className="hover:bg-stone-50 transition-colors">
                  <td className="px-4 py-3">
                    <p className="font-medium text-stone-900">{d.user?.name || '—'}</p>
                    <p className="text-xs text-muted">{d.user?.email}</p>
                    {d.user?.phone && <p className="text-xs text-stone-400">{d.user.phone}</p>}
                  </td>
                  <td className="px-4 py-3">
                    <span className="text-lg" title={d.vehicleType}>{VEHICLE_ICONS[d.vehicleType] || '🚗'}</span>
                    {d.vehicleReg && <p className="text-xs text-muted mt-0.5">{d.vehicleReg}</p>}
                  </td>
                  <td className="px-4 py-3">
                    <span className="flex items-center gap-1 text-stone-700"><MapPin className="w-3.5 h-3.5 text-muted" />{d.currentCity || '—'}</span>
                    <p className="text-xs text-muted">{d.operatingRadius}km radius</p>
                  </td>
                  <td className="px-4 py-3">
                    <span className={cn('badge text-[10px]', STATUS_COLORS[d.applicationStatus])}>{d.applicationStatus.replace(/_/g, ' ')}</span>
                  </td>
                  <td className="px-4 py-3">
                    <span className={cn('badge text-[10px]', ONLINE_COLORS[d.status] || 'bg-stone-100 text-stone-500')}>
                      {d.isOnline ? '🟢 ' : '⚫ '}{d.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-stone-700">{d.totalDeliveries}</td>
                  <td className="px-4 py-3">
                    {d.avgRating > 0 ? (
                      <span className="flex items-center gap-1 text-stone-700"><Star className="w-3.5 h-3.5 text-gold fill-gold" />{d.avgRating.toFixed(1)}</span>
                    ) : '—'}
                  </td>
                  <td className="px-4 py-3 text-xs text-muted whitespace-nowrap">{formatDate(d.createdAt)}</td>
                  <td className="px-4 py-3">
                    <button onClick={() => setSelected(d)} className="btn btn-secondary btn-sm">Manage</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Action Modal */}
      {selected && (
        <Modal isOpen onClose={() => { setSelected(null); setActionNotes(''); }} title={`Driver: ${selected.user?.name}`} size="sm">
          <div className="p-5 space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="bg-stone-50 p-3 rounded-xl"><p className="text-xs text-muted">Status</p><p className="text-sm font-medium">{selected.applicationStatus}</p></div>
              <div className="bg-stone-50 p-3 rounded-xl"><p className="text-xs text-muted">Vehicle</p><p className="text-sm font-medium">{VEHICLE_ICONS[selected.vehicleType]} {selected.vehicleType}</p></div>
              <div className="bg-stone-50 p-3 rounded-xl"><p className="text-xs text-muted">ID Number</p><p className="text-sm font-medium">{selected.idNumber || 'Not provided'}</p></div>
              <div className="bg-stone-50 p-3 rounded-xl"><p className="text-xs text-muted">License</p><p className="text-sm font-medium">{selected.licenseNumber || 'Not provided'}</p></div>
            </div>
            <div>
              <label className="label">Admin Notes</label>
              <textarea value={actionNotes} onChange={e => setActionNotes(e.target.value)} rows={2} className="input resize-none text-sm" placeholder="Reason for action…" />
            </div>
            <div className="grid grid-cols-2 gap-2">
              {selected.applicationStatus === 'PENDING' || selected.applicationStatus === 'UNDER_REVIEW' ? (<>
                <button onClick={() => handleAction(selected.id, 'approve')} disabled={actionLoading} className="btn btn-md bg-green-600 text-white hover:bg-green-700">✅ Approve</button>
                <button onClick={() => handleAction(selected.id, 'reject')} disabled={actionLoading} className="btn btn-md bg-red-600 text-white hover:bg-red-700">❌ Reject</button>
              </>) : selected.applicationStatus === 'APPROVED' ? (
                <button onClick={() => handleAction(selected.id, 'suspend')} disabled={actionLoading} className="btn btn-md bg-amber-500 text-white col-span-2">⏸ Suspend Driver</button>
              ) : (
                <button onClick={() => handleAction(selected.id, 'reactivate')} disabled={actionLoading} className="btn btn-md bg-green-600 text-white col-span-2">🔄 Reactivate Driver</button>
              )}
            </div>
          </div>
        </Modal>
      )}
    </DashboardLayout>
  );
}
