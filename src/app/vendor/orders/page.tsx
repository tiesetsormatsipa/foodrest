'use client';

import { useState, useEffect, useCallback } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Modal, Badge } from '@/components/ui/index';
import { toast } from '@/store/uiStore';
import { formatPrice, formatDate, ORDER_STATUS_COLORS, cn } from '@/lib/utils';
import { Package, Phone, MapPin, Clock, ChevronDown, RefreshCw } from 'lucide-react';

const STATUS_TABS = ['ALL', 'PENDING', 'CONFIRMED', 'PREPARING', 'READY', 'COMPLETED', 'CANCELED'];

const NEXT_STATUS: Record<string, { label: string; status: string; color: string }[]> = {
  PENDING:    [{ label: 'Confirm Order', status: 'CONFIRMED', color: 'green' }, { label: 'Reject', status: 'REJECTED', color: 'red' }],
  CONFIRMED:  [{ label: 'Start Preparing', status: 'PREPARING', color: 'indigo' }],
  PREPARING:  [{ label: 'Mark Ready', status: 'READY', color: 'emerald' }],
  READY:      [{ label: 'Out for Delivery', status: 'OUT_FOR_DELIVERY', color: 'cyan' }, { label: 'Mark Completed', status: 'COMPLETED', color: 'green' }],
  OUT_FOR_DELIVERY: [{ label: 'Mark Delivered', status: 'COMPLETED', color: 'green' }],
};

export default function VendorOrdersPage() {
  const [orders, setOrders] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('ALL');
  const [selectedOrder, setSelectedOrder] = useState<any>(null);
  const [updating, setUpdating] = useState<string | null>(null);
  const [autoRefresh, setAutoRefresh] = useState(true);

  const loadOrders = useCallback(async () => {
    try {
      const params = new URLSearchParams();
      if (activeTab !== 'ALL') params.set('status', activeTab);
      const res = await fetch(`/api/orders?${params.toString()}`);
      const json = await res.json();
      if (json.success) { setOrders(json.data); setTotal(json.total); }
    } catch { toast.error('Failed to load orders'); }
    setLoading(false);
  }, [activeTab]);

  useEffect(() => {
    setLoading(true);
    loadOrders();
  }, [loadOrders]);

  // Auto-refresh every 30s for active orders
  useEffect(() => {
    if (!autoRefresh) return;
    const interval = setInterval(() => { loadOrders(); }, 30000);
    return () => clearInterval(interval);
  }, [autoRefresh, loadOrders]);

  const handleStatusUpdate = async (orderId: string, newStatus: string) => {
    setUpdating(orderId);
    try {
      const res = await fetch(`/api/orders/${orderId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus }),
      });
      const json = await res.json();
      if (!json.success) throw new Error(json.error);
      toast.success(`Order ${newStatus.toLowerCase().replace(/_/g, ' ')}`);
      setSelectedOrder(null);
      loadOrders();
    } catch (err: any) {
      toast.error('Update failed', err.message);
    } finally { setUpdating(null); }
  };

  const pendingCount = orders.filter(o => o.status === 'PENDING').length;

  return (
    <DashboardLayout title="Orders" subtitle={`${total} total orders`}>
      {/* Tab bar */}
      <div className="flex gap-2 mb-5 overflow-x-auto no-scrollbar pb-1">
        {STATUS_TABS.map(tab => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={cn(
              'flex-shrink-0 px-4 py-2 rounded-xl text-xs font-semibold border transition-colors',
              activeTab === tab
                ? 'bg-primary text-white border-primary'
                : 'bg-white border-border text-stone-600 hover:border-stone-300'
            )}
          >
            {tab.replace(/_/g, ' ')}
            {tab === 'PENDING' && pendingCount > 0 && (
              <span className="ml-1.5 bg-white/30 px-1.5 py-0.5 rounded-full">{pendingCount}</span>
            )}
          </button>
        ))}

        {/* Auto-refresh toggle */}
        <button
          onClick={() => setAutoRefresh(!autoRefresh)}
          className={cn('flex-shrink-0 ml-auto flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium border transition-colors', autoRefresh ? 'bg-green-50 border-green-200 text-green-700' : 'bg-white border-border text-muted')}
        >
          <RefreshCw className={cn('w-3.5 h-3.5', autoRefresh && 'animate-spin [animation-duration:3s]')} />
          {autoRefresh ? 'Live' : 'Paused'}
        </button>
      </div>

      {/* Orders list */}
      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3, 4].map(i => (
            <div key={i} className="card p-5 animate-pulse">
              <div className="flex gap-4">
                <div className="h-4 bg-stone-200 rounded w-1/4" />
                <div className="h-4 bg-stone-200 rounded w-1/3 ml-auto" />
              </div>
              <div className="h-3 bg-stone-100 rounded w-1/2 mt-3" />
            </div>
          ))}
        </div>
      ) : orders.length === 0 ? (
        <div className="card p-12 text-center">
          <Package className="w-14 h-14 text-stone-200 mx-auto mb-4" />
          <h2 className="font-semibold text-stone-700 mb-2">No {activeTab !== 'ALL' ? activeTab.toLowerCase() : ''} orders</h2>
          <p className="text-sm text-muted">Orders will appear here when customers place them.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {orders.map((order) => (
            <div
              key={order.id}
              className={cn(
                'card p-4 cursor-pointer transition-all duration-150',
                'hover:shadow-card-hover hover:border-primary/20',
                order.status === 'PENDING' && 'border-l-4 border-l-amber-400'
              )}
              onClick={() => setSelectedOrder(order)}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1 flex-wrap">
                    <span className="font-display font-bold text-stone-900">{order.orderNumber}</span>
                    <span className={cn('badge text-[10px]', ORDER_STATUS_COLORS[order.status])}>
                      {order.status.replace(/_/g, ' ')}
                    </span>
                    {order.serviceType === 'DELIVERY' ? (
                      <span className="badge bg-blue-50 text-blue-700 text-[10px]">🚚 Delivery</span>
                    ) : (
                      <span className="badge bg-stone-100 text-stone-600 text-[10px]">🛍️ Pickup</span>
                    )}
                  </div>
                  <p className="text-sm font-medium text-stone-800">{order.customer?.name || 'Customer'}</p>
                  <p className="text-xs text-muted mt-0.5">
                    {order.items?.length || 0} items ·{' '}
                    {order.items?.map((i: any) => `${i.quantity}× ${i.name}`).slice(0, 2).join(', ')}
                    {(order.items?.length || 0) > 2 && '…'}
                  </p>
                  <div className="flex items-center gap-3 mt-1.5 text-xs text-muted">
                    <span className="flex items-center gap-1"><Clock className="w-3 h-3" />{formatDate(order.createdAt)}</span>
                    {order.customer?.phone && (
                      <span className="flex items-center gap-1"><Phone className="w-3 h-3" />{order.customer.phone}</span>
                    )}
                  </div>
                </div>
                <div className="text-right flex-shrink-0">
                  <p className="font-bold text-stone-900 text-lg">{formatPrice(order.total)}</p>
                  {NEXT_STATUS[order.status] && (
                    <button
                      onClick={(e) => { e.stopPropagation(); handleStatusUpdate(order.id, NEXT_STATUS[order.status][0].status); }}
                      disabled={!!updating}
                      className={cn('mt-2 btn btn-sm', updating === order.id ? 'opacity-50' : `bg-${NEXT_STATUS[order.status][0].color}-600 text-white hover:bg-${NEXT_STATUS[order.status][0].color}-700`)}
                      style={{ backgroundColor: updating === order.id ? undefined : getActionColor(NEXT_STATUS[order.status][0].color) }}
                    >
                      {updating === order.id ? '…' : NEXT_STATUS[order.status][0].label}
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Order detail modal */}
      {selectedOrder && (
        <Modal isOpen onClose={() => setSelectedOrder(null)} title={`Order ${selectedOrder.orderNumber}`} size="md">
          <div className="p-5 space-y-5">
            {/* Status and customer */}
            <div className="flex items-center justify-between">
              <span className={cn('badge', ORDER_STATUS_COLORS[selectedOrder.status])}>{selectedOrder.status.replace(/_/g, ' ')}</span>
              <span className="text-sm text-muted">{formatDate(selectedOrder.createdAt)}</span>
            </div>

            {/* Customer info */}
            <div className="bg-stone-50 rounded-xl p-4">
              <p className="text-xs font-semibold text-muted uppercase tracking-wide mb-2">Customer</p>
              <p className="font-semibold text-stone-900">{selectedOrder.customer?.name}</p>
              {selectedOrder.customer?.phone && (
                <a href={`tel:${selectedOrder.customer.phone}`} className="text-sm text-primary flex items-center gap-1.5 mt-1">
                  <Phone className="w-4 h-4" /> {selectedOrder.customer.phone}
                </a>
              )}
            </div>

            {/* Delivery/pickup */}
            {selectedOrder.serviceType === 'DELIVERY' && selectedOrder.deliveryAddress && (
              <div className="bg-stone-50 rounded-xl p-4">
                <p className="text-xs font-semibold text-muted uppercase tracking-wide mb-1">Deliver to</p>
                <p className="text-sm text-stone-800 flex items-start gap-2">
                  <MapPin className="w-4 h-4 text-muted flex-shrink-0 mt-0.5" />
                  {selectedOrder.deliveryAddress}{selectedOrder.deliverySuburb ? `, ${selectedOrder.deliverySuburb}` : ''}{selectedOrder.deliveryCity ? `, ${selectedOrder.deliveryCity}` : ''}
                </p>
                {selectedOrder.deliveryNotes && <p className="text-xs text-muted ml-6 mt-1 italic">"{selectedOrder.deliveryNotes}"</p>}
              </div>
            )}

            {/* Items */}
            <div>
              <p className="text-xs font-semibold text-muted uppercase tracking-wide mb-2">Items</p>
              <ul className="space-y-2">
                {selectedOrder.items?.map((item: any) => (
                  <li key={item.id} className="flex justify-between text-sm">
                    <div>
                      <span className="font-medium text-stone-900">{item.quantity}× {item.name}</span>
                      {item.notes && <p className="text-xs text-muted italic">"{item.notes}"</p>}
                    </div>
                    <span className="text-stone-700 font-semibold">{formatPrice(item.subtotal)}</span>
                  </li>
                ))}
              </ul>
              {selectedOrder.notes && (
                <p className="text-xs text-muted mt-3 p-3 bg-amber-50 rounded-xl border border-amber-100">
                  📝 <span className="italic">{selectedOrder.notes}</span>
                </p>
              )}
            </div>

            {/* Total */}
            <div className="border-t border-border pt-3 flex justify-between font-bold text-stone-900">
              <span>Total</span>
              <span className="text-primary">{formatPrice(selectedOrder.total)}</span>
            </div>

            {/* Actions */}
            {NEXT_STATUS[selectedOrder.status] && (
              <div className="flex flex-col gap-2">
                {NEXT_STATUS[selectedOrder.status].map(action => (
                  <button
                    key={action.status}
                    onClick={() => handleStatusUpdate(selectedOrder.id, action.status)}
                    disabled={!!updating}
                    className="btn btn-lg w-full"
                    style={{ backgroundColor: getActionColor(action.color), color: 'white' }}
                  >
                    {updating ? '…' : action.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        </Modal>
      )}
    </DashboardLayout>
  );
}

function getActionColor(color: string): string {
  const map: Record<string, string> = {
    green: '#16A34A', red: '#DC2626', indigo: '#4F46E5',
    emerald: '#059669', cyan: '#0891B2', amber: '#D97706',
  };
  return map[color] || '#E05A28';
}
