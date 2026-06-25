'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { MapPin, ChevronRight, Truck, ShoppingBag } from 'lucide-react';
import { useUIStore } from '@/store/uiStore';
import { setServiceModeCookie, type ServiceMode } from '@/lib/active-address';
import { cn } from '@/lib/utils';

interface AddressBarProps {
  address: {
    id: string;
    label: string | null;
    street: string;
    suburb: string | null;
    city: string;
    latitude: number | null;
    longitude: number | null;
  };
  serviceMode: ServiceMode;
}

export function AddressBar({ address, serviceMode }: AddressBarProps) {
  const router = useRouter();
  const { setLocation } = useUIStore();

  useEffect(() => {
    if (address.latitude && address.longitude) {
      setLocation({ lat: address.latitude, lng: address.longitude, city: address.city, label: address.label || undefined });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [address.id]);

  const handleModeChange = (mode: ServiceMode) => {
    if (mode === serviceMode) return;
    setServiceModeCookie(mode);
    router.refresh();
  };

  const addressLine = address.label
    ? address.label + ': ' + address.street + (address.suburb ? ', ' + address.suburb : '')
    : address.street + (address.suburb ? ', ' + address.suburb : '');

  return (
    <div className="sticky top-16 z-30 bg-white border-b border-border">
      <div className="section-container py-3 flex items-center gap-3">
        <Link href="/addresses" className="flex items-center gap-2 flex-1 min-w-0 group">
          <div className="w-8 h-8 bg-primary-50 rounded-xl flex items-center justify-center flex-shrink-0">
            <MapPin className="w-4 h-4 text-primary" />
          </div>
          <div className="min-w-0">
            <p className="text-xs text-muted leading-none">{serviceMode === 'DELIVERY' ? 'Deliver to' : 'Pickup near'}</p>
            <p className="text-sm font-semibold text-stone-900 truncate group-hover:text-primary transition-colors">
              {addressLine}
            </p>
          </div>
          <ChevronRight className="w-4 h-4 text-muted flex-shrink-0" />
        </Link>

        <div className="flex-shrink-0 flex items-center bg-stone-100 rounded-xl p-1">
          <button
            onClick={() => handleModeChange('DELIVERY')}
            className={cn(
              'flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all',
              serviceMode === 'DELIVERY' ? 'bg-white text-primary shadow-sm' : 'text-stone-500'
            )}
          >
            <Truck className="w-3.5 h-3.5" /> <span className="hidden sm:inline">Delivery</span>
          </button>
          <button
            onClick={() => handleModeChange('PICKUP')}
            className={cn(
              'flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all',
              serviceMode === 'PICKUP' ? 'bg-white text-primary shadow-sm' : 'text-stone-500'
            )}
          >
            <ShoppingBag className="w-3.5 h-3.5" /> <span className="hidden sm:inline">Pickup</span>
          </button>
        </div>
      </div>
    </div>
  );
}
