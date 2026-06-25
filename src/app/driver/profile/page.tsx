'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useSession, signOut } from 'next-auth/react';
import { ChevronLeft, Star, Bike, Car, LogOut, Loader2, Save, Camera } from 'lucide-react';
import { formatDate, cn } from '@/lib/utils';
import { toast } from '@/store/uiStore';

const VEHICLE_ICONS: Record<string, string> = {
  BICYCLE: '🚲', MOTORBIKE: '🏍️', CAR: '🚗', BAKKIE: '🛻', ON_FOOT: '🚶',
};

export default function DriverProfilePage() {
  const router = useRouter();
  const { data: session } = useSession();
  const [driver, setDriver] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState({ operatingRadius: 10, currentCity: '', bankName: '', bankAccountNumber: '', bankAccountHolder: '' });

  useEffect(() => {
    fetch('/api/driver')
      .then(r => r.json())
      .then(json => {
        if (json.success) {
          setDriver(json.data);
          setFormData({
            operatingRadius: json.data.operatingRadius,
            currentCity: json.data.currentCity || '',
            bankName: json.data.bankName || '',
            bankAccountNumber: json.data.bankAccountNumber || '',
            bankAccountHolder: json.data.bankAccountHolder || '',
          });
        }
      })
      .finally(() => setLoading(false));
  }, []);

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await fetch('/api/driver/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });
      const json = await res.json();
      if (!json.success) throw new Error(json.error);
      toast.success('Profile updated');
      setDriver((prev: any) => ({ ...prev, ...formData }));
      setEditing(false);
    } catch (err: any) { toast.error('Update failed', err.message); }
    finally { setSaving(false); }
  };

  if (loading) {
    return <div className="min-h-screen bg-dark flex items-center justify-center"><Loader2 className="w-8 h-8 animate-spin text-white" /></div>;
  }

  return (
    <div className="min-h-screen bg-dark text-white">
      <header className="px-5 pt-12 pb-5">
        <button onClick={() => router.push('/driver/dashboard')} className="flex items-center gap-2 text-white/60 hover:text-white mb-5 transition-colors text-sm">
          <ChevronLeft className="w-4 h-4" /> Back
        </button>
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 bg-primary rounded-full flex items-center justify-center text-2xl font-bold">
            {session?.user?.name?.[0]?.toUpperCase() || 'D'}
          </div>
          <div>
            <h1 className="font-display font-bold text-xl">{session?.user?.name}</h1>
            <p className="text-white/60 text-sm">{session?.user?.email}</p>
            <div className="flex items-center gap-2 mt-1">
              {driver?.avgRating > 0 && (
                <span className="flex items-center gap-1 text-xs"><Star className="w-3 h-3 text-gold fill-gold" /> {driver.avgRating.toFixed(1)} ({driver.totalRatings} ratings)</span>
              )}
            </div>
          </div>
        </div>
      </header>

      <div className="px-5 pb-10 space-y-5">
        {/* Application status */}
        <div className={cn('rounded-2xl p-4', driver?.applicationStatus === 'APPROVED' ? 'bg-green-900/30 border border-green-700' : 'bg-amber-900/30 border border-amber-700')}>
          <p className="text-sm font-semibold">
            {driver?.applicationStatus === 'APPROVED' ? '✅ Verified Driver' : '⏳ Application: ' + driver?.applicationStatus?.replace(/_/g, ' ')}
          </p>
        </div>

        {/* Vehicle info */}
        <div className="bg-stone-800 rounded-2xl p-5">
          <div className="flex items-center justify-between mb-4">
            <p className="font-semibold">Vehicle & Service Area</p>
            {!editing && <button onClick={() => setEditing(true)} className="text-xs text-primary">Edit</button>}
          </div>

          <div className="flex items-center gap-3 mb-4">
            <span className="text-3xl">{VEHICLE_ICONS[driver?.vehicleType] || '🚗'}</span>
            <div>
              <p className="font-medium">{driver?.vehicleType?.replace('_', ' ')}</p>
              {driver?.vehicleReg && <p className="text-xs text-white/50">{driver.vehicleReg}</p>}
            </div>
          </div>

          {editing ? (
            <div className="space-y-3">
              <div>
                <label className="text-xs text-white/50 block mb-1">Operating City</label>
                <input value={formData.currentCity} onChange={e => setFormData(f => ({ ...f, currentCity: e.target.value }))} className="w-full bg-stone-700 rounded-xl px-3 py-2 text-sm text-white border border-stone-600" />
              </div>
              <div>
                <label className="text-xs text-white/50 block mb-1">Delivery Radius (km)</label>
                <input type="number" value={formData.operatingRadius} onChange={e => setFormData(f => ({ ...f, operatingRadius: parseFloat(e.target.value) }))} className="w-full bg-stone-700 rounded-xl px-3 py-2 text-sm text-white border border-stone-600" />
              </div>
            </div>
          ) : (
            <div className="text-sm text-white/60 space-y-1">
              <p>📍 {driver?.currentCity || 'Not set'}</p>
              <p>📏 {driver?.operatingRadius}km radius</p>
            </div>
          )}
        </div>

        {/* Banking */}
        <div className="bg-stone-800 rounded-2xl p-5">
          <p className="font-semibold mb-4">Banking Details</p>
          {editing ? (
            <div className="space-y-3">
              <input placeholder="Bank Name" value={formData.bankName} onChange={e => setFormData(f => ({ ...f, bankName: e.target.value }))} className="w-full bg-stone-700 rounded-xl px-3 py-2 text-sm text-white border border-stone-600" />
              <input placeholder="Account Holder" value={formData.bankAccountHolder} onChange={e => setFormData(f => ({ ...f, bankAccountHolder: e.target.value }))} className="w-full bg-stone-700 rounded-xl px-3 py-2 text-sm text-white border border-stone-600" />
              <input placeholder="Account Number" value={formData.bankAccountNumber} onChange={e => setFormData(f => ({ ...f, bankAccountNumber: e.target.value }))} className="w-full bg-stone-700 rounded-xl px-3 py-2 text-sm text-white border border-stone-600" />
            </div>
          ) : (
            <div className="text-sm text-white/60 space-y-1">
              <p>{driver?.bankName || 'Not set'}</p>
              <p>{driver?.bankAccountHolder}</p>
              <p>•••• {driver?.bankAccountNumber?.slice(-4) || '----'}</p>
            </div>
          )}
        </div>

        {editing && (
          <div className="flex gap-3">
            <button onClick={() => setEditing(false)} className="flex-1 py-3 rounded-xl bg-stone-700 text-white font-medium">Cancel</button>
            <button onClick={handleSave} disabled={saving} className="flex-1 py-3 rounded-xl bg-primary text-white font-bold flex items-center justify-center gap-2">
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />} Save
            </button>
          </div>
        )}

        {/* Stats */}
        <div className="grid grid-cols-2 gap-3">
          <div className="bg-stone-800 rounded-2xl p-4 text-center">
            <p className="font-bold text-2xl">{driver?.totalDeliveries || 0}</p>
            <p className="text-xs text-white/50">Total Deliveries</p>
          </div>
          <div className="bg-stone-800 rounded-2xl p-4 text-center">
            <p className="font-bold text-2xl">{formatDate(driver?.createdAt || new Date()).split(',')[0]}</p>
            <p className="text-xs text-white/50">Driver Since</p>
          </div>
        </div>

        {/* Sign out */}
        <button onClick={() => signOut({ callbackUrl: '/' })} className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-red-900/30 text-red-400 font-medium border border-red-800">
          <LogOut className="w-4 h-4" /> Sign Out
        </button>
      </div>
    </div>
  );
}
