'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { MapPin, Home, Building2, Briefcase, Plus, Trash2, CheckCircle, Loader2, PawPrint } from 'lucide-react';
import { toast } from '@/store/uiStore';
import { cn } from '@/lib/utils';
import { setActiveAddressCookie } from '@/lib/active-address';

const TYPE_ICONS: Record<string, any> = { HOUSE: Home, APARTMENT: Building2, COMPLEX: Building2, OFFICE: Briefcase, OTHER: MapPin };

export default function AddressesPage() {
  const router = useRouter();
  const [addresses, setAddresses] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [settingDefault, setSettingDefault] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);

  const load = async () => {
    const res = await fetch('/api/addresses');
    const json = await res.json();
    if (json.success) setAddresses(json.data);
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const handleSetDefault = async (id: string) => {
    setSettingDefault(id);
    try {
      const res = await fetch('/api/addresses/' + id, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isDefault: true }),
      });
      const json = await res.json();
      if (!json.success) throw new Error(json.error);
      setActiveAddressCookie(id);
      toast.success('Default address updated');
      router.push('/');
      router.refresh();
    } catch (err: any) { toast.error('Failed', err.message); }
    finally { setSettingDefault(null); }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Remove this address?')) return;
    setDeleting(id);
    try {
      const res = await fetch('/api/addresses/' + id, { method: 'DELETE' });
      const json = await res.json();
      if (!json.success) throw new Error(json.error);
      toast.success('Address removed');
      load();
    } catch (err: any) { toast.error('Failed', err.message); }
    finally { setDeleting(null); }
  };

  return (
    <>
      <Navbar />
      <main className="min-h-screen bg-stone-50 py-8 pb-24 md:pb-8">
        <div className="section-container max-w-2xl">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h1 className="font-display font-bold text-2xl text-stone-900">Delivery Addresses</h1>
              <p className="text-sm text-muted mt-0.5">{addresses.length} saved address{addresses.length !== 1 ? 'es' : ''}</p>
            </div>
            <Link href="/onboarding/address?mode=add" className="btn btn-primary btn-md">
              <Plus className="w-4 h-4" /> Add Address
            </Link>
          </div>

          {loading ? (
            <div className="space-y-3">{[1, 2].map((i) => <div key={i} className="card h-28 animate-pulse" />)}</div>
          ) : addresses.length === 0 ? (
            <div className="card p-12 text-center">
              <MapPin className="w-14 h-14 text-stone-200 mx-auto mb-4" />
              <h2 className="font-semibold text-stone-700 mb-2">No addresses yet</h2>
              <p className="text-sm text-muted mb-6">Add a delivery address to start ordering.</p>
              <Link href="/onboarding/address?mode=add" className="btn btn-primary btn-md">Add Your First Address</Link>
            </div>
          ) : (
            <div className="space-y-3">
              {addresses.map((addr) => {
                const Icon = TYPE_ICONS[addr.addressType] || MapPin;
                return (
                  <div key={addr.id} className={cn('card p-4', addr.isDefault && 'border-primary ring-1 ring-primary/20')}>
                    <div className="flex items-start gap-3">
                      <div className={cn('w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0', addr.isDefault ? 'bg-primary text-white' : 'bg-stone-100 text-stone-500')}>
                        <Icon className="w-5 h-5" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-0.5">
                          <p className="font-semibold text-stone-900">{addr.label || 'Address'}</p>
                          {addr.isDefault && <span className="badge bg-primary-50 text-primary text-[10px]">Default</span>}
                          {addr.hasPets && <PawPrint className="w-3.5 h-3.5 text-amber-500" />}
                        </div>
                        <p className="text-sm text-muted">
                          {addr.unitInfo ? addr.unitInfo + ', ' : ''}{addr.street}, {addr.suburb ? addr.suburb + ', ' : ''}{addr.city}
                        </p>
                      </div>
                      <button onClick={() => handleDelete(addr.id)} disabled={deleting === addr.id} className="p-1.5 text-muted hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors flex-shrink-0">
                        {deleting === addr.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
                      </button>
                    </div>
                    {!addr.isDefault && (
                      <button onClick={() => handleSetDefault(addr.id)} disabled={!!settingDefault} className="mt-3 w-full btn btn-secondary btn-sm">
                        {settingDefault === addr.id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle className="w-3.5 h-3.5" />} Use This Address
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </main>
      <Footer />
    </>
  );
}
