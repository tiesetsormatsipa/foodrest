'use client';

import { useState, useEffect, useTransition } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { toast } from '@/store/uiStore';
import { formatPrice, formatDate, ORDER_STATUS_COLORS, cn } from '@/lib/utils';
import { Search, ChevronLeft, ChevronRight, ExternalLink } from 'lucide-react';
import Link from 'next/link';

const STATUS_FILTERS = ['ALL', 'PENDING', 'CONFIRMED', 'PREPARING', 'READY', 'COMPLETED', 'CANCELED', 'REJECTED'];

export default function AdminOrdersPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();
  const [orders, setOrders] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  const status = searchParams.get('status') || 'ALL';
  const page = parseInt(searchParams.get('page') || '1');

  const loadOrders = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (status !== 'ALL') params.set('status', status);
      params.set('page', String(page));
      const res = await fetch(`/api/orders?${params.toString()}`);
      const json = await res.json();
      if (json.success) { setOrders(json.data); setTotal(json.total); }
    } catch { toast.error('Failed to load orders'); }
    setLoading(false);
  };

  useEffect(() => { loadOrders(); }, [status, page]);

  const setFilter = (s: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (s === 'ALL') params.delete('status'); else params.set('status', s);
    params.delete('page');
    startTransition(() => router.push(`/admin/orders?${params.toString()}`));
  };

  const totalPages = Math.ceil(total / 20);

  return (
    <DashboardLayout title="All Orders" subtitle={`${total} total orders across all restaurants`}>
      {/* Status filters */}
      <div className="flex flex-wrap gap-2 mb-5">
        {STATUS_FILTERS.map(s => (
          <button
            key={s}
            onClick={() => setFilter(s)}
            className={cn(
              'px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors',
              status === s ? 'bg-primary text-white border-primary' : 'bg-white border-border text-stone-600 hover:border-stone-300'
            )}
          >
            {s.replace(/_/g, ' ')}
          </button>
        ))}
      </div>

      {/* Table */}
      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-stone-50 border-b border-border">
              <tr>
                {['Order #', 'Customer', 'Restaurant', 'Items', 'Total', 'Service', 'Status', 'Date', 'Actions'].map(h => (
                  <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-muted uppercase tracking-wide whitespace-nowrap">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-50">
              {loading ? (
                Array.from({ length: 10 }).map((_, i) => (
                  <tr key={i} className="animate-pulse">
                    {Array.from({ length: 9 }).map((_, j) => (
                      <td key={j} className="px-4 py-3"><div className="h-4 bg-stone-100 rounded" /></td>
                    ))}
                  </tr>
                ))
              ) : orders.length === 0 ? (
                <tr><td colSpan={9} className="px-4 py-12 text-center text-muted">No orders found</td></tr>
              ) : (
                orders.map((order: any) => (
                  <tr key={order.id} className="hover:bg-stone-50 transition-colors">
                    <td className="px-4 py-3">
                      <p className="font-mono text-xs font-semibold text-stone-900">{order.orderNumber}</p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="text-stone-800 font-medium">{order.customer?.name || '—'}</p>
                      <p className="text-xs text-muted">{order.customer?.phone || order.customer?.email || ''}</p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="text-stone-700 truncate max-w-[140px]">{order.restaurant?.name || '—'}</p>
                    </td>
                    <td className="px-4 py-3 text-stone-600">{order.items?.length || 0}</td>
                    <td className="px-4 py-3 font-semibold text-stone-900">{formatPrice(order.total)}</td>
                    <td className="px-4 py-3">
                      <span className={cn('badge text-[10px]', order.serviceType === 'DELIVERY' ? 'bg-blue-50 text-blue-700' : 'bg-stone-100 text-stone-600')}>
                        {order.serviceType}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span className={cn('badge text-[10px]', ORDER_STATUS_COLORS[order.status])}>
                        {order.status.replace(/_/g, ' ')}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs text-muted whitespace-nowrap">{formatDate(order.createdAt)}</td>
                    <td className="px-4 py-3">
                      <Link
                        href={`/orders/${order.id}`}
                        target="_blank"
                        className="p-1.5 text-muted hover:text-primary hover:bg-primary-50 rounded-lg transition-colors inline-flex"
                        title="View order"
                      >
                        <ExternalLink className="w-4 h-4" />
                      </Link>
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
            <p className="text-xs text-muted">
              Showing {Math.min((page - 1) * 20 + 1, total)}–{Math.min(page * 20, total)} of {total}
            </p>
            <div className="flex gap-2">
              <button
                disabled={page === 1 || isPending}
                onClick={() => {
                  const p = new URLSearchParams(searchParams.toString());
                  p.set('page', String(page - 1));
                  startTransition(() => router.push(`/admin/orders?${p.toString()}`));
                }}
                className="btn btn-secondary btn-sm disabled:opacity-40"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                disabled={page === totalPages || isPending}
                onClick={() => {
                  const p = new URLSearchParams(searchParams.toString());
                  p.set('page', String(page + 1));
                  startTransition(() => router.push(`/admin/orders?${p.toString()}`));
                }}
                className="btn btn-secondary btn-sm disabled:opacity-40"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
