// Geocoding using OpenStreetMap Nominatim — free, no API key required
// Rate limit: max 1 request/second per Nominatim usage policy
// For production at scale, consider a paid provider (Google Geocoding, LocationIQ) for higher throughput

interface GeocodeResult {
  lat: number;
  lng: number;
  displayName: string;
  confidence: 'high' | 'medium' | 'low';
}

const NOMINATIM_BASE = 'https://nominatim.openstreetmap.org/search';
const USER_AGENT = 'Foodrest/1.0 (South African Food Marketplace; contact@foodrest.co.za)';

// Simple in-memory rate limiter — Nominatim requires max 1 req/sec
let lastRequestTime = 0;
const MIN_REQUEST_INTERVAL = 1100; // 1.1s to be safe

async function rateLimit(): Promise<void> {
  const now = Date.now();
  const elapsed = now - lastRequestTime;
  if (elapsed < MIN_REQUEST_INTERVAL) {
    await new Promise((resolve) => setTimeout(resolve, MIN_REQUEST_INTERVAL - elapsed));
  }
  lastRequestTime = Date.now();
}

/**
 * Geocode a South African address into lat/lng coordinates.
 * Returns null if the address could not be resolved.
 */
export async function geocodeAddress(params: {
  address?: string | null;
  suburb?: string | null;
  city?: string | null;
  province?: string | null;
  postalCode?: string | null;
}): Promise<GeocodeResult | null> {
  const parts = [params.address, params.suburb, params.city, params.province, params.postalCode, 'South Africa']
    .filter(Boolean)
    .join(', ');

  if (!parts || parts === 'South Africa') return null;

  try {
    await rateLimit();

    const url = `${NOMINATIM_BASE}?q=${encodeURIComponent(parts)}&format=json&limit=1&countrycodes=za`;
    const res = await fetch(url, {
      headers: { 'User-Agent': USER_AGENT },
      // Nominatim can be slow — give it a reasonable timeout
      signal: AbortSignal.timeout(8000),
    });

    if (!res.ok) {
      console.warn(`[Geocode] Nominatim returned ${res.status} for "${parts}"`);
      return null;
    }

    const results = await res.json();
    if (!Array.isArray(results) || results.length === 0) {
      console.warn(`[Geocode] No results for "${parts}"`);
      return null;
    }

    const top = results[0];
    const lat = parseFloat(top.lat);
    const lng = parseFloat(top.lon);

    if (isNaN(lat) || isNaN(lng)) return null;

    // Confidence heuristic based on Nominatim's "importance" score and place type
    const importance = top.importance || 0;
    const confidence: GeocodeResult['confidence'] =
      importance > 0.5 ? 'high' : importance > 0.3 ? 'medium' : 'low';

    return { lat, lng, displayName: top.display_name, confidence };
  } catch (err) {
    console.error('[Geocode] Failed:', err);
    return null;
  }
}

/**
 * Reverse geocode lat/lng into a human-readable address.
 * Useful for confirming driver-reported GPS positions.
 */
export async function reverseGeocode(lat: number, lng: number): Promise<string | null> {
  try {
    await rateLimit();

    const url = `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lng}&format=json`;
    const res = await fetch(url, {
      headers: { 'User-Agent': USER_AGENT },
      signal: AbortSignal.timeout(8000),
    });

    if (!res.ok) return null;

    const result = await res.json();
    return result.display_name || null;
  } catch (err) {
    console.error('[Reverse Geocode] Failed:', err);
    return null;
  }
}

/**
 * Best-effort geocode with graceful fallback.
 * If geocoding fails, returns null coordinates rather than throwing —
 * callers should handle missing coordinates by falling back to city-center
 * coordinates or skipping precise distance calculations.
 */
export async function geocodeOrFallback(
  params: Parameters<typeof geocodeAddress>[0],
  fallback?: { lat: number; lng: number },
): Promise<{ lat: number | null; lng: number | null }> {
  const result = await geocodeAddress(params);
  if (result) return { lat: result.lat, lng: result.lng };
  if (fallback) return { lat: fallback.lat, lng: fallback.lng };
  return { lat: null, lng: null };
}

// City-center fallback coordinates for major SA cities — used when geocoding
// fails or as an initial estimate before precise geocoding completes
export const SA_CITY_CENTERS: Record<string, { lat: number; lng: number }> = {
  johannesburg:   { lat: -26.2041, lng: 28.0473 },
  'cape town':    { lat: -33.9249, lng: 18.4241 },
  durban:         { lat: -29.8587, lng: 31.0218 },
  pretoria:       { lat: -25.7479, lng: 28.2293 },
  'port elizabeth': { lat: -33.9608, lng: 25.6022 },
  bloemfontein:   { lat: -29.0852, lng: 26.1596 },
  'east london':  { lat: -33.0153, lng: 27.9116 },
  polokwane:      { lat: -23.9045, lng: 29.4689 },
  nelspruit:      { lat: -25.4753, lng: 30.9694 },
  kimberley:      { lat: -28.7282, lng: 24.7499 },
  soweto:         { lat: -26.2678, lng: 27.8585 },
  tembisa:        { lat: -25.9963, lng: 28.2293 },
};

export function getCityFallback(city?: string | null): { lat: number; lng: number } {
  const key = city?.toLowerCase().trim() || '';
  return SA_CITY_CENTERS[key] || SA_CITY_CENTERS['johannesburg'];
}
