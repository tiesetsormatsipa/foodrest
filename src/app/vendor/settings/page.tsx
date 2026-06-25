'use client';

import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Input, Textarea, Select, Toggle } from '@/components/ui/index';
import { toast } from '@/store/uiStore';
import { restaurantSettingsSchema, type RestaurantSettingsInput } from '@/lib/validations';
import { getDayName, cn } from '@/lib/utils';
import { Save, Loader2, Clock, Truck, Store, Plus, Trash2 } from 'lucide-react';

const SA_PROVINCES = ['Gauteng', 'Western Cape', 'KwaZulu-Natal', 'Eastern Cape', 'Limpopo', 'Mpumalanga', 'North West', 'Northern Cape', 'Free State'];
const TABS = ['Profile', 'Hours', 'Delivery', 'Media'];

export default function VendorSettingsPage() {
  const [restaurant, setRestaurant] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState('Profile');
  const [hours, setHours] = useState<any[]>([]);
  const [zones, setZones] = useState<any[]>([]);

  const { register, handleSubmit, reset, watch, setValue, formState: { errors } } = useForm<RestaurantSettingsInput>({
    resolver: zodResolver(restaurantSettingsSchema.partial()),
  });

  const deliveryEnabled = watch('deliveryEnabled');
  const pickupEnabled = watch('pickupEnabled');

  useEffect(() => {
    fetch('/api/vendor/restaurant')
      .then(r => r.json())
      .then(json => {
        if (json.success) {
          const r = json.data;
          setRestaurant(r);
          reset({
            name: r.name, tagline: r.tagline || '', description: r.description || '',
            phone: r.phone || '', email: r.email || '', website: r.website || '',
            address: r.address || '', suburb: r.suburb || '', city: r.city || '',
            province: r.province || '', postalCode: r.postalCode || '',
            deliveryEnabled: r.deliveryEnabled ?? true, pickupEnabled: r.pickupEnabled ?? true,
            deliveryFee: r.deliveryFee || 0, minOrderAmount: r.minOrderAmount || 0,
            avgPrepTime: r.avgPrepTime || 30, maxDeliveryRadius: r.maxDeliveryRadius || 10,
            quotationLeadTime: r.quotationLeadTime || 48,
            isOpen: r.isOpen, isAcceptingOrders: r.isAcceptingOrders,
          });
          setHours(r.hours?.length > 0 ? r.hours : [0,1,2,3,4,5,6].map(d => ({ dayOfWeek: d, openTime: '08:00', closeTime: '21:00', isClosed: d === 0 })));
          setZones(r.deliveryZones || []);
        }
      })
      .catch(() => toast.error('Failed to load settings'))
      .finally(() => setLoading(false));
  }, [reset]);

  const saveProfile = async (data: any) => {
    setSaving(true);
    try {
      const res = await fetch('/api/vendor/restaurant', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      const json = await res.json();
      if (!json.success) throw new Error(json.error);
      toast.success('Settings saved!');
    } catch (err: any) { toast.error('Save failed', err.message); }
    finally { setSaving(false); }
  };

  const saveHours = async () => {
    setSaving(true);
    try {
      const res = await fetch('/api/vendor/restaurant', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ hours }),
      });
      const json = await res.json();
      if (!json.success) throw new Error(json.error);
      toast.success('Hours updated!');
    } catch (err: any) { toast.error('Save failed', err.message); }
    finally { setSaving(false); }
  };

  const saveZones = async () => {
    setSaving(true);
    try {
      const res = await fetch('/api/vendor/restaurant', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ deliveryZones: zones }),
      });
      const json = await res.json();
      if (!json.success) throw new Error(json.error);
      toast.success('Delivery zones updated!');
    } catch (err: any) { toast.error('Save failed', err.message); }
    finally { setSaving(false); }
  };

  const addZone = () => setZones([...zones, { name: '', radiusKm: 5, fee: 25, minOrder: 0, isActive: true }]);
  const removeZone = (i: number) => setZones(zones.filter((_, idx) => idx !== i));
  const updateZone = (i: number, field: string, value: any) => {
    const updated = [...zones];
    updated[i] = { ...updated[i], [field]: value };
    setZones(updated);
  };

  if (loading) {
    return <DashboardLayout title="Settings"><div className="space-y-4">{[1,2,3].map(i => <div key={i} className="card h-32 animate-pulse" />)}</div></DashboardLayout>;
  }

  return (
    <DashboardLayout title="Restaurant Settings" subtitle="Manage your profile, hours, and services">
      {/* Tab bar */}
      <div className="flex gap-2 mb-6 border-b border-border pb-0">
        {TABS.map(tab => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={cn('px-4 py-2.5 text-sm font-medium border-b-2 transition-colors -mb-px', activeTab === tab ? 'border-primary text-primary' : 'border-transparent text-muted hover:text-stone-700')}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Profile Tab */}
      {activeTab === 'Profile' && (
        <form onSubmit={handleSubmit(saveProfile)} className="space-y-5 max-w-2xl">
          <div className="card p-5 space-y-4">
            <h2 className="font-semibold text-stone-900 flex items-center gap-2"><Store className="w-4 h-4 text-primary" /> Business Info</h2>
            <Input label="Restaurant Name" {...register('name')} error={errors.name?.message} required />
            <Input label="Tagline" placeholder="e.g. The best kota in the township" {...register('tagline')} />
            <Textarea label="Description" rows={4} {...register('description')} error={errors.description?.message} hint="Describe your restaurant, cuisine, and what makes you special." />
            <div className="grid grid-cols-2 gap-3">
              <Input label="Phone" type="tel" {...register('phone')} />
              <Input label="Email" type="email" {...register('email')} />
            </div>
            <Input label="Website" type="url" placeholder="https://..." {...register('website')} />
          </div>

          <div className="card p-5 space-y-4">
            <h2 className="font-semibold text-stone-900">Location</h2>
            <Input label="Street Address" {...register('address')} />
            <div className="grid grid-cols-2 gap-3">
              <Input label="Suburb" {...register('suburb')} />
              <Input label="City" {...register('city')} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Select label="Province" options={SA_PROVINCES.map(p => ({ value: p, label: p }))} placeholder="Select province" {...register('province')} />
              <Input label="Postal Code" {...register('postalCode')} />
            </div>
          </div>

          <div className="card p-5 space-y-4">
            <h2 className="font-semibold text-stone-900">Services & Operations</h2>
            <div className="space-y-3">
              <Toggle checked={deliveryEnabled} onChange={v => setValue('deliveryEnabled', v)} label="Delivery" description="Accept delivery orders" />
              <Toggle checked={pickupEnabled} onChange={v => setValue('pickupEnabled', v)} label="Pickup" description="Accept pickup orders" />
              <Toggle checked={watch('isOpen')} onChange={v => setValue('isOpen', v)} label="Open Now" description="Toggle your live open/closed status" />
              <Toggle checked={watch('isAcceptingOrders')} onChange={v => setValue('isAcceptingOrders', v)} label="Accepting Orders" description="Temporarily pause orders without closing" />
            </div>
            <div className="grid grid-cols-2 gap-3 pt-2">
              <Input type="number" label="Delivery Fee (R)" step="0.01" min="0" {...register('deliveryFee', { valueAsNumber: true })} />
              <Input type="number" label="Minimum Order (R)" step="0.01" min="0" {...register('minOrderAmount', { valueAsNumber: true })} />
              <Input type="number" label="Avg Prep Time (mins)" min="1" max="240" {...register('avgPrepTime', { valueAsNumber: true })} />
              <Input type="number" label="Max Delivery Radius (km)" min="0" step="0.5" {...register('maxDeliveryRadius', { valueAsNumber: true })} />
              <Input type="number" label="Quotation Lead Time (hrs)" min="1" {...register('quotationLeadTime', { valueAsNumber: true })} hint="Min hours before event for quotation requests" />
            </div>
          </div>

          <button type="submit" disabled={saving} className="btn btn-primary btn-lg">
            {saving ? <><Loader2 className="w-4 h-4 animate-spin" /> Saving…</> : <><Save className="w-4 h-4" /> Save Settings</>}
          </button>
        </form>
      )}

      {/* Hours Tab */}
      {activeTab === 'Hours' && (
        <div className="max-w-lg space-y-4">
          <div className="card p-5">
            <h2 className="font-semibold text-stone-900 mb-4 flex items-center gap-2"><Clock className="w-4 h-4 text-primary" /> Operating Hours</h2>
            <div className="space-y-3">
              {hours.map((h, i) => (
                <div key={h.dayOfWeek} className={cn('flex items-center gap-3', h.isClosed && 'opacity-60')}>
                  <div className="w-20 text-sm font-medium text-stone-700 flex-shrink-0">{getDayName(h.dayOfWeek).slice(0, 3)}</div>
                  <Toggle checked={!h.isClosed} onChange={v => { const u = [...hours]; u[i] = { ...u[i], isClosed: !v }; setHours(u); }} />
                  {!h.isClosed ? (
                    <div className="flex items-center gap-2 flex-1">
                      <input type="time" value={h.openTime} onChange={e => { const u = [...hours]; u[i] = { ...u[i], openTime: e.target.value }; setHours(u); }} className="input text-sm py-2 flex-1" />
                      <span className="text-muted text-sm">–</span>
                      <input type="time" value={h.closeTime} onChange={e => { const u = [...hours]; u[i] = { ...u[i], closeTime: e.target.value }; setHours(u); }} className="input text-sm py-2 flex-1" />
                    </div>
                  ) : (
                    <span className="text-sm text-muted italic flex-1">Closed</span>
                  )}
                </div>
              ))}
            </div>
          </div>
          <button onClick={saveHours} disabled={saving} className="btn btn-primary btn-md">
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />} Save Hours
          </button>
        </div>
      )}

      {/* Delivery Zones Tab */}
      {activeTab === 'Delivery' && (
        <div className="max-w-xl space-y-4">
          <div className="card p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold text-stone-900 flex items-center gap-2"><Truck className="w-4 h-4 text-primary" /> Delivery Zones</h2>
              <button onClick={addZone} className="btn btn-secondary btn-sm"><Plus className="w-4 h-4" /> Add Zone</button>
            </div>
            {zones.length === 0 ? (
              <p className="text-sm text-muted text-center py-4">No delivery zones yet. Add a zone to enable delivery.</p>
            ) : (
              <div className="space-y-4">
                {zones.map((zone, i) => (
                  <div key={i} className="p-4 border border-border rounded-xl space-y-3">
                    <div className="flex items-center justify-between">
                      <Input label="Zone Name" value={zone.name} onChange={e => updateZone(i, 'name', e.target.value)} placeholder="e.g. Soweto Local" />
                      <button onClick={() => removeZone(i)} className="ml-3 mt-6 p-2 text-red-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      <div>
                        <label className="label">Radius (km)</label>
                        <input type="number" value={zone.radiusKm || ''} onChange={e => updateZone(i, 'radiusKm', parseFloat(e.target.value))} className="input text-sm" min="0" step="0.5" />
                      </div>
                      <div>
                        <label className="label">Fee (R)</label>
                        <input type="number" value={zone.fee || ''} onChange={e => updateZone(i, 'fee', parseFloat(e.target.value))} className="input text-sm" min="0" step="0.50" />
                      </div>
                      <div>
                        <label className="label">Min Order</label>
                        <input type="number" value={zone.minOrder || ''} onChange={e => updateZone(i, 'minOrder', parseFloat(e.target.value))} className="input text-sm" min="0" />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
          <button onClick={saveZones} disabled={saving} className="btn btn-primary btn-md">
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />} Save Zones
          </button>
        </div>
      )}

      {/* Media Tab */}
      {activeTab === 'Media' && (
        <div className="max-w-xl">
          <div className="card p-5">
            <h2 className="font-semibold text-stone-900 mb-4">Cover & Logo Images</h2>
            <p className="text-sm text-muted mb-4">Upload your restaurant cover photo and logo. Supported formats: JPEG, PNG, WebP. Max 10MB.</p>
            <div className="space-y-4">
              {/* Cover image */}
              <div>
                <label className="label">Cover Image</label>
                {restaurant?.coverImage && (
                  <div className="relative w-full h-40 rounded-xl overflow-hidden mb-2 bg-stone-100">
                    <img src={restaurant.coverImage} alt="Cover" className="w-full h-full object-cover" />
                  </div>
                )}
                <input type="url" placeholder="Paste image URL or upload below" className="input text-sm" defaultValue={restaurant?.coverImage || ''} />
              </div>
              {/* Logo */}
              <div>
                <label className="label">Logo / Profile Image</label>
                {restaurant?.logoImage && (
                  <div className="relative w-20 h-20 rounded-xl overflow-hidden mb-2 bg-stone-100">
                    <img src={restaurant.logoImage} alt="Logo" className="w-full h-full object-cover" />
                  </div>
                )}
                <input type="url" placeholder="Paste logo URL" className="input text-sm" defaultValue={restaurant?.logoImage || ''} />
              </div>
              <p className="text-xs text-muted">For best results, use high-quality images. Cover: 1200×630px. Logo: 400×400px.</p>
              <button className="btn btn-primary btn-md"><Save className="w-4 h-4" /> Save Images</button>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
