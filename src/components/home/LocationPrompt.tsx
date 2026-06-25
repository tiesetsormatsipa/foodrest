'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Crosshair, MapPin } from 'lucide-react';
import { toast, useUIStore } from '@/store/uiStore';

interface LocationPromptProps {
  hasAddress: boolean;
}

export function LocationPrompt({ hasAddress }: LocationPromptProps) {
  const [loading, setLoading] = useState(false);
  const { setLocation, setLocationDenied } = useUIStore();

  const requestLocation = () => {
    if (!navigator.geolocation) {
      toast.warning('Location unavailable', 'Your browser does not support location lookup.');
      return;
    }

    setLoading(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLocation({
          lat: position.coords.latitude,
          lng: position.coords.longitude,
          label: 'Current location',
        });
        setLoading(false);
        toast.success('Location set', 'Restaurant cards will estimate distance from your current area.');
      },
      () => {
        setLocationDenied(true);
        setLoading(false);
        toast.info('Location skipped', 'You can still search by area or add an address manually.');
      },
      { enableHighAccuracy: false, timeout: 8000, maximumAge: 10 * 60 * 1000 },
    );
  };

  return (
    <div className="rounded-xl border border-white/15 bg-white/10 p-3 backdrop-blur-md">
      <div className="flex items-start gap-3">
        <span className="mt-0.5 flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-lg bg-white/15 text-white">
          <MapPin className="h-4 w-4" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-white">
            {hasAddress ? 'Using your saved delivery area' : 'Find food near you'}
          </p>
          <p className="mt-0.5 text-xs leading-relaxed text-white/70">
            Share your location for better distance estimates, or enter a delivery address when you are ready to order.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={requestLocation}
              disabled={loading}
              className="inline-flex items-center gap-2 rounded-lg bg-white px-3 py-2 text-xs font-bold text-primary transition-colors hover:bg-primary-50 disabled:opacity-60"
            >
              <Crosshair className="h-3.5 w-3.5" />
              {loading ? 'Checking...' : 'Use my location'}
            </button>
            <Link
              href={hasAddress ? '/addresses' : '/restaurants'}
              className="inline-flex items-center rounded-lg border border-white/20 px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-white/10"
            >
              {hasAddress ? 'Change address' : 'Browse manually'}
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
