'use client';

import { useState, useEffect } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Modal } from '@/components/ui/index';
import { toast } from '@/store/uiStore';
import { formatDate, cn } from '@/lib/utils';
import { Plus, Percent, DollarSign, Truck, Pencil, ToggleLeft, ToggleRight, Loader2 } from 'lucide-react';

const TYPE_CONFIG = {
  PERCENTAGE:   { icon: Percent,     label: 'Percentage Off',  color: 'bg-purple-100 text-purple-800' },
  FIXED_AMOUNT: { icon: DollarSign,  label: 'Fixed Amount Off', color: 'bg-blue-100 text-blue-800' },
  FREE_DELIVERY:{ icon: Truck,       label: 'Free Delivery',    color: 'bg-green-100 text-green-800' },
};

export default function AdminPromotionsPage() {
  const [promos, setPromos] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState<{ open: boolean; promo?: any }>({ open: false });
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState({
    code: '', type: 'PERCENTAGE', title: '', description: '',
    value: '', minOrderAmount: '0', maxDiscount: '', usageLimit: '',
    perUserLimit: '1', expiresAt: '', isActive: true,
  });

  const loadPromos = async () => {
    const res = await fetch('/api/promotions');
    const json = await res.json();
    if (json.success) setPromos(json.data);
    setLoading(false);
  };

  useEffect(() => { loadPromos(); }, []);

  const openCreate = () => {
    setFormData({ code: '', type: 'PERCENTAGE', title: '', description: '', value: '', minOrderAmount: '0', maxDiscount: '', usageLimit: '', perUserLimit: '1', expiresAt: '', isActive: true });
    setModal({ open: true });
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await fetch('/api/promotions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          code: formData.code.toUpperCase(),
          type: formData.type,
          title: formData.title,
          description: formData.description || undefined,
          value: parseFloat(formData.value) || 0,
          minOrderAmount: parseFloat(formData.minOrderAmount) || 0,
          maxDiscount: formData.maxDiscount ? parseFloat(formData.maxDiscount) : undefined,
          usageLimit: formData.usageLimit ? parseInt(formData.usageLimit) : undefined,
          perUserLimit: parseInt(formData.perUserLimit) || 1,
          expiresAt: formData.expiresAt || undefined,
          isActive: formData.isActive,
        }),
      });
      const json = await res.json();
      if (!json.success) throw new Error(json.error);
      toast.success('Promotion created!');
      setModal({ open: false });
      loadPromos();
    } catch (err: any) { toast.error('Failed', err.message); }
    finally { setSaving(false); }
  };

  const handleToggle = async (id: string, isActive: boolean) => {
    await fetch('/api/promotions', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, isActive: !isActive }),
    });
    loadPromos();
  };

  return (
    <DashboardLayout title="Promotions & Coupons" subtitle="Manage discount codes and offers">
      <div className="flex justify-end mb-5">
        <button onClick={openCreate} className="btn btn-primary btn-md">
          <Plus className="w-4 h-4" /> New Promotion
        </button>
      </div>

      {loading ? (
        <div className="card h-64 animate-pulse" />
      ) : promos.length === 0 ? (
        <div className="card p-12 text-center">
          <Percent className="w-14 h-14 text-stone-200 mx-auto mb-4" />
          <h2 className="font-semibold text-stone-700 mb-2">No promotions yet</h2>
          <p className="text-sm text-muted mb-6">Create discount codes to drive orders.</p>
          <button onClick={openCreate} className="btn btn-primary btn-md">Create First Promotion</button>
        </div>
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-stone-50 border-b border-border">
                <tr>
                  {['Code', 'Title', 'Type', 'Value', 'Usage', 'Min Order', 'Expires', 'Status', 'Actions'].map(h => (
                    <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-muted uppercase tracking-wide whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-50">
                {promos.map((p: any) => {
                  const typeConf = TYPE_CONFIG[p.type as keyof typeof TYPE_CONFIG] || TYPE_CONFIG.PERCENTAGE;
                  const TypeIcon = typeConf.icon;
                  return (
                    <tr key={p.id} className="hover:bg-stone-50">
                      <td className="px-4 py-3">
                        <code className="font-mono font-bold text-primary bg-primary-50 px-2 py-0.5 rounded text-sm">{p.code}</code>
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-stone-900">{p.title}</p>
                        {p.restaurant && <p className="text-xs text-muted">📍 {p.restaurant.name}</p>}
                        {!p.restaurant && <p className="text-xs text-muted">🌍 Platform-wide</p>}
                      </td>
                      <td className="px-4 py-3">
                        <span className={cn('badge text-[10px] flex items-center gap-1 w-fit', typeConf.color)}>
                          <TypeIcon className="w-3 h-3" /> {typeConf.label}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-semibold text-stone-900">
                        {p.type === 'PERCENTAGE' ? `${p.value}%` : p.type === 'FREE_DELIVERY' ? 'Free delivery' : `R${p.value.toFixed(2)}`}
                        {p.maxDiscount && <span className="text-xs text-muted block">max R{p.maxDiscount}</span>}
                      </td>
                      <td className="px-4 py-3 text-stone-600">
                        {p._count.usages}{p.usageLimit ? `/${p.usageLimit}` : ' used'}
                      </td>
                      <td className="px-4 py-3 text-stone-600">
                        {p.minOrderAmount > 0 ? `R${p.minOrderAmount}` : 'Any'}
                      </td>
                      <td className="px-4 py-3 text-xs text-muted">
                        {p.expiresAt ? formatDate(p.expiresAt) : 'Never'}
                      </td>
                      <td className="px-4 py-3">
                        <span className={cn('badge text-[10px]', p.isActive ? 'bg-green-100 text-green-700' : 'bg-stone-100 text-stone-500')}>
                          {p.isActive ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <button
                          onClick={() => handleToggle(p.id, p.isActive)}
                          className="p-1.5 text-muted hover:text-stone-700 hover:bg-stone-100 rounded-lg transition-colors"
                          title={p.isActive ? 'Deactivate' : 'Activate'}
                        >
                          {p.isActive ? <ToggleRight className="w-5 h-5 text-green-600" /> : <ToggleLeft className="w-5 h-5 text-stone-400" />}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Create Modal */}
      <Modal isOpen={modal.open} onClose={() => setModal({ open: false })} title="New Promotion" size="md">
        <div className="p-5 space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Code <span className="text-red-500">*</span></label>
              <input value={formData.code} onChange={e => setFormData(f => ({ ...f, code: e.target.value.toUpperCase() }))} placeholder="SAVE20" className="input uppercase" />
            </div>
            <div>
              <label className="label">Type</label>
              <select value={formData.type} onChange={e => setFormData(f => ({ ...f, type: e.target.value }))} className="input">
                <option value="PERCENTAGE">Percentage Off</option>
                <option value="FIXED_AMOUNT">Fixed Amount Off</option>
                <option value="FREE_DELIVERY">Free Delivery</option>
              </select>
            </div>
          </div>
          <div>
            <label className="label">Title <span className="text-red-500">*</span></label>
            <input value={formData.title} onChange={e => setFormData(f => ({ ...f, title: e.target.value }))} placeholder="20% off your next order" className="input" />
          </div>
          <div>
            <label className="label">Description</label>
            <input value={formData.description} onChange={e => setFormData(f => ({ ...f, description: e.target.value }))} placeholder="Optional details about this promotion" className="input" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            {formData.type !== 'FREE_DELIVERY' && (
              <div>
                <label className="label">Value ({formData.type === 'PERCENTAGE' ? '%' : 'R'})</label>
                <input type="number" value={formData.value} onChange={e => setFormData(f => ({ ...f, value: e.target.value }))} placeholder={formData.type === 'PERCENTAGE' ? '20' : '50'} className="input" min="0" />
              </div>
            )}
            {formData.type === 'PERCENTAGE' && (
              <div>
                <label className="label">Max Discount (R)</label>
                <input type="number" value={formData.maxDiscount} onChange={e => setFormData(f => ({ ...f, maxDiscount: e.target.value }))} placeholder="100" className="input" min="0" />
              </div>
            )}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Min Order (R)</label>
              <input type="number" value={formData.minOrderAmount} onChange={e => setFormData(f => ({ ...f, minOrderAmount: e.target.value }))} className="input" min="0" />
            </div>
            <div>
              <label className="label">Total Usage Limit</label>
              <input type="number" value={formData.usageLimit} onChange={e => setFormData(f => ({ ...f, usageLimit: e.target.value }))} placeholder="Unlimited" className="input" min="1" />
            </div>
            <div>
              <label className="label">Per-user Limit</label>
              <input type="number" value={formData.perUserLimit} onChange={e => setFormData(f => ({ ...f, perUserLimit: e.target.value }))} className="input" min="1" />
            </div>
            <div>
              <label className="label">Expires On</label>
              <input type="date" value={formData.expiresAt} onChange={e => setFormData(f => ({ ...f, expiresAt: e.target.value }))} className="input" min={new Date().toISOString().split('T')[0]} />
            </div>
          </div>
          <div className="flex gap-3 pt-2">
            <button onClick={() => setModal({ open: false })} className="btn btn-secondary btn-md flex-1">Cancel</button>
            <button onClick={handleSave} disabled={saving || !formData.code || !formData.title} className="btn btn-primary btn-md flex-1">
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Create Promotion'}
            </button>
          </div>
        </div>
      </Modal>
    </DashboardLayout>
  );
}
