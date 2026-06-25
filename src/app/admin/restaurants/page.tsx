'use client';

import { useState, useEffect, useTransition } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Modal } from '@/components/ui/index';
import { toast } from '@/store/uiStore';
import { formatDate, RESTAURANT_STATUS_COLORS, cn } from '@/lib/utils';
import { Search, CheckCircle, XCircle, Pause, Star, StarOff, ChevronLeft, ChevronRight, Filter, ExternalLink, BadgeCheck } from 'lucide-react';
import Link from 'next/link';

const STATUS_FILTERS = ['ALL', 'PENDING_REVIEW', 'ACTIVE', 'SUSPENDED', 'REJECTED'];

export default function AdminRestaurantsPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();
  const [restaurants, setRestaurants] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedRestaurant, setSelectedRestaurant] = useState<any>(null);
  const [actionNotes, setActionNotes] = useState('');
  const [actionLoading, setActionLoading] = useState(false);

  const status = searchParams.get('status') || 'ALL';
  const page = parseInt(searchParams.get('page') || '1');

  const loadRestaurants = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (status !== 'ALL') params.set('status', status);
      if (search) params.set('q', search);
      params.set('page', String(page));
      const res = await fetch(`/api/admin/restaurants?${params.toString()}`);
      const json = await res.json();
      if (json.success) { setRestaurants(json.data); setTotal(json.total); }
    } catch { toast.error('Failed to load'); }
    setLoading(false);
  };

  useEffect(() => { loadRestaurants(); }, [status, page]);

  const handleAction = async (restaurantId: string, action: string) => {
    setActionLoading(true);
    try {
      const res = await fetch('/api/admin/restaurants', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ restaurantId, action, notes: actionNotes }),
      });
      const json = await res.json();
      if (!json.success) throw new Error(json.error);
      toast.success(`Action: ${action}`, 'Restaurant updated');
      setSelectedRestaurant(null);
      setActionNotes('');
      loadRestaurants();
    } catch (err: any) {
      toast.error('Action failed', err.message);
    } finally { setActionLoading(false); }
  };

  const setFilter = (s: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (s === 'ALL') params.delete('status'); else params.set('status', s);
    params.delete('page');
    startTransition(() => router.push(`/admin/restaurants?${params.toString()}`));
  };

  const totalPages = Math.ceil(total / 25);

  return (
    <DashboardLayout title="Restaurant Management" subtitle={`${total} total restaurants`}>
      {/* Filters */}
      <div className="flex flex-wrap gap-2 mb-5">
        {STATUS_FILTERS.map(s => (
          <button
            key={s}
            onClick={() => setFilter(s)}
            className={cn('px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors', status === s ? 'bg-primary text-white border-primary' : 'bg-white border-border text-stone-600 hover:border-stone-300')}
          >
            {s.replace(/_/g, ' ')}
          </button>
        ))}
      </div>

      {/* Search */}
      <div className="flex gap-3 mb-5">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted" />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter') loadRestaurants(); }}
            placeholder="Search by name or city…"
            className="input pl-10"
          />
        </div>
        <button onClick={loadRestaurants} className="btn btn-secondary btn-md">Search</button>
      </div>

      {/* Table */}
      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-stone-50 border-b border-border">
              <tr>
                {['Restaurant', 'Owner', 'Location', 'Status', 'Rating', 'Orders', 'Joined', 'Actions'].map(h => (
                  <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-muted uppercase tracking-wide whitespace-nowrap">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-50">
              {loading ? (
                Array.from({ length: 8 }).map((_, i) => (
                  <tr key={i} className="animate-pulse">
                    {Array.from({ length: 8 }).map((_, j) => (
                      <td key={j} className="px-4 py-3"><div className="h-4 bg-stone-100 rounded w-full" /></td>
                    ))}
                  </tr>
                ))
              ) : restaurants.length === 0 ? (
                <tr><td colSpan={8} className="px-4 py-12 text-center text-muted">No restaurants found</td></tr>
              ) : (
                restaurants.map((r: any) => (
                  <tr key={r.id} className="hover:bg-stone-50 transition-colors">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        {r.logoImage ? (
                          <img src={r.logoImage} alt="" className="w-9 h-9 rounded-xl object-cover flex-shrink-0 bg-stone-100" />
                        ) : (
                          <div className="w-9 h-9 bg-primary-100 rounded-xl flex items-center justify-center flex-shrink-0 text-sm">🍽️</div>
                        )}
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <p className="font-semibold text-stone-900 truncate">{r.name}</p>
                            {r.isVerified && <BadgeCheck className="w-3.5 h-3.5 text-primary flex-shrink-0" />}
                            {r.isFeatured && <Star className="w-3.5 h-3.5 text-gold fill-gold flex-shrink-0" />}
                          </div>
                          <p className="text-xs text-muted">{r.category?.name || 'Uncategorized'}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <p className="text-stone-700">{r.owner.name}</p>
                      <p className="text-xs text-muted truncate max-w-[140px]">{r.owner.email}</p>
                    </td>
                    <td className="px-4 py-3 text-stone-600 whitespace-nowrap">
                      {r.suburb ? `${r.suburb}, ` : ''}{r.city || '—'}
                    </td>
                    <td className="px-4 py-3">
                      <span className={cn('badge text-[10px]', RESTAURANT_STATUS_COLORS[r.status])}>
                        {r.status.replace(/_/g, ' ')}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-stone-700">{r.avgRating > 0 ? `⭐ ${r.avgRating.toFixed(1)}` : '—'}</td>
                    <td className="px-4 py-3 text-stone-700">{r._count.orders}</td>
                    <td className="px-4 py-3 text-stone-500 whitespace-nowrap text-xs">{formatDate(r.createdAt)}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1">
                        <button onClick={() => setSelectedRestaurant(r)} className="p-1.5 text-primary hover:bg-primary-50 rounded-lg transition-colors" title="Manage">
                          <Filter className="w-4 h-4" />
                        </button>
                        <Link href={`/restaurants/${r.slug}`} target="_blank" className="p-1.5 text-muted hover:bg-stone-100 rounded-lg transition-colors" title="View">
                          <ExternalLink className="w-4 h-4" />
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-border">
            <p className="text-xs text-muted">Showing {Math.min((page - 1) * 25 + 1, total)}–{Math.min(page * 25, total)} of {total}</p>
            <div className="flex gap-2">
              <button disabled={page === 1} onClick={() => { const p = new URLSearchParams(searchParams.toString()); p.set('page', String(page - 1)); router.push(`/admin/restaurants?${p.toString()}`); }} className="btn btn-secondary btn-sm disabled:opacity-40">
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button disabled={page === totalPages} onClick={() => { const p = new URLSearchParams(searchParams.toString()); p.set('page', String(page + 1)); router.push(`/admin/restaurants?${p.toString()}`); }} className="btn btn-secondary btn-sm disabled:opacity-40">
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Action Modal */}
      {selectedRestaurant && (
        <Modal isOpen onClose={() => { setSelectedRestaurant(null); setActionNotes(''); }} title={`Manage: ${selectedRestaurant.name}`} size="md">
          <div className="p-5 space-y-5">
            <div className="grid grid-cols-2 gap-3">
              <InfoBox label="Status" value={selectedRestaurant.status.replace(/_/g, ' ')} />
              <InfoBox label="City" value={selectedRestaurant.city || 'Not set'} />
              <InfoBox label="Owner" value={selectedRestaurant.owner.name} />
              <InfoBox label="Menu Items" value={String(selectedRestaurant._count.menuItems)} />
            </div>

            <div>
              <label className="label">Admin Notes (optional)</label>
              <textarea value={actionNotes} onChange={e => setActionNotes(e.target.value)} placeholder="Reason for this action…" rows={2} className="input resize-none text-sm" />
            </div>

            <div className="grid grid-cols-2 gap-2">
              {selectedRestaurant.status === 'PENDING_REVIEW' && <>
                <ActionBtn label="✅ Approve" color="green" onClick={() => handleAction(selectedRestaurant.id, 'approve')} loading={actionLoading} />
                <ActionBtn label="❌ Reject" color="red" onClick={() => handleAction(selectedRestaurant.id, 'reject')} loading={actionLoading} />
              </>}
              {selectedRestaurant.status === 'ACTIVE' && <>
                <ActionBtn label="⏸ Suspend" color="amber" onClick={() => handleAction(selectedRestaurant.id, 'suspend')} loading={actionLoading} />
                {selectedRestaurant.isFeatured
                  ? <ActionBtn label="★ Unfeature" color="stone" onClick={() => handleAction(selectedRestaurant.id, 'unfeature')} loading={actionLoading} />
                  : <ActionBtn label="★ Feature" color="gold" onClick={() => handleAction(selectedRestaurant.id, 'feature')} loading={actionLoading} />}
              </>}
              {['SUSPENDED', 'REJECTED'].includes(selectedRestaurant.status) && (
                <ActionBtn label="🔄 Reactivate" color="green" onClick={() => handleAction(selectedRestaurant.id, 'reactivate')} loading={actionLoading} />
              )}
            </div>
          </div>
        </Modal>
      )}
    </DashboardLayout>
  );
}

function InfoBox({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-stone-50 rounded-xl p-3">
      <p className="text-xs text-muted mb-0.5">{label}</p>
      <p className="text-sm font-medium text-stone-900">{value}</p>
    </div>
  );
}

function ActionBtn({ label, color, onClick, loading }: { label: string; color: string; onClick: () => void; loading: boolean }) {
  const colors: Record<string, string> = {
    green: 'bg-green-600 text-white hover:bg-green-700',
    red: 'bg-red-600 text-white hover:bg-red-700',
    amber: 'bg-amber-500 text-white hover:bg-amber-600',
    gold: 'bg-yellow-500 text-white hover:bg-yellow-600',
    stone: 'bg-stone-200 text-stone-700 hover:bg-stone-300',
  };
  return (
    <button onClick={onClick} disabled={loading} className={cn('btn btn-md justify-center', colors[color])}>
      {loading ? <span className="animate-pulse">…</span> : label}
    </button>
  );
}
