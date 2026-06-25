'use client';

import { useEffect, useRef, useState } from 'react';
import { Search, Loader2 } from 'lucide-react';

export interface PlaceResult {
  formattedAddress: string;
  street: string;
  suburb: string;
  city: string;
  province: string;
  postalCode: string;
  country: string;
  latitude: number;
  longitude: number;
}

interface GooglePlacesAutocompleteProps {
  onPlaceSelected: (place: PlaceResult) => void;
  placeholder?: string;
}

declare global {
  interface Window {
    google?: any;
    __googleMapsCallback?: () => void;
  }
}

let scriptLoadingPromise: Promise<void> | null = null;

function loadGoogleMapsScript(apiKey: string): Promise<void> {
  if (window.google?.maps?.places) return Promise.resolve();
  if (scriptLoadingPromise) return scriptLoadingPromise;

  scriptLoadingPromise = new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = `https://maps.googleapis.com/maps/api/js?key=${apiKey}&libraries=places&loading=async`;
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error('Failed to load Google Maps'));
    document.head.appendChild(script);
  });

  return scriptLoadingPromise;
}

function parseAddressComponents(place: any): PlaceResult {
  const components = place.address_components || [];
  const get = (type: string) => components.find((c: any) => c.types.includes(type))?.long_name || '';

  const streetNumber = get('street_number');
  const route = get('route');

  return {
    formattedAddress: place.formatted_address || '',
    street: [streetNumber, route].filter(Boolean).join(' ') || get('sublocality') || '',
    suburb: get('sublocality') || get('sublocality_level_1') || '',
    city: get('locality') || get('administrative_area_level_2') || '',
    province: get('administrative_area_level_1'),
    postalCode: get('postal_code'),
    country: get('country') || 'South Africa',
    latitude: place.geometry?.location?.lat() ?? 0,
    longitude: place.geometry?.location?.lng() ?? 0,
  };
}

/**
 * Google Places Autocomplete bound to a plain text input. Only activates
 * when NEXT_PUBLIC_GOOGLE_MAPS_API_KEY is configured — otherwise renders
 * nothing and the parent component should fall back to manual address fields
 * (see AddressForm.tsx, which handles this automatically).
 */
export function GooglePlacesAutocomplete({ onPlaceSelected, placeholder }: GooglePlacesAutocompleteProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);

  const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;

  useEffect(() => {
    if (!apiKey) { setLoading(false); return; }

    loadGoogleMapsScript(apiKey)
      .then(() => {
        if (!inputRef.current || !window.google) return;

        const autocomplete = new window.google.maps.places.Autocomplete(inputRef.current, {
          componentRestrictions: { country: 'za' },
          fields: ['address_components', 'formatted_address', 'geometry'],
          types: ['address'],
        });

        autocomplete.addListener('place_changed', () => {
          const place = autocomplete.getPlace();
          if (place?.geometry) {
            onPlaceSelected(parseAddressComponents(place));
          }
        });

        setLoading(false);
      })
      .catch(() => {
        setLoadError(true);
        setLoading(false);
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [apiKey]);

  if (!apiKey || loadError) return null; // parent renders manual fallback

  return (
    <div className="relative">
      {loading ? (
        <Loader2 className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted animate-spin" />
      ) : (
        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted" />
      )}
      <input
        ref={inputRef}
        type="text"
        placeholder={placeholder || 'Search for your address…'}
        className="input pl-10"
        disabled={loading}
      />
    </div>
  );
}

export function isGoogleMapsConfigured(): boolean {
  return !!process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;
}
