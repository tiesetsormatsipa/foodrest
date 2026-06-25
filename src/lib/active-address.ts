'use client';

// Lightweight client-side cookie helpers for the two pieces of state that
// drive the home feed: which saved address is "active" right now, and
// whether the customer wants Delivery or Pickup. Both are stored as plain
// (non-httpOnly) cookies so the Next.js Server Component homepage can read
// them server-side via next/headers' cookies() on the very first render —
// no flash of the wrong content, no extra client round-trip.

import { ACTIVE_ADDRESS_COOKIE, SERVICE_MODE_COOKIE, type ServiceMode } from './cookie-names';

export { ACTIVE_ADDRESS_COOKIE, SERVICE_MODE_COOKIE };
export type { ServiceMode };

const ONE_YEAR = 60 * 60 * 24 * 365;

function setCookie(name: string, value: string, maxAgeSeconds: number) {
  if (typeof document === 'undefined') return;
  document.cookie = `${name}=${encodeURIComponent(value)}; path=/; max-age=${maxAgeSeconds}; SameSite=Lax`;
}

function getCookie(name: string): string | null {
  if (typeof document === 'undefined') return null;
  const match = document.cookie.match(new RegExp(`(?:^|; )${name}=([^;]*)`));
  return match ? decodeURIComponent(match[1]) : null;
}

export function setActiveAddressCookie(addressId: string) {
  setCookie(ACTIVE_ADDRESS_COOKIE, addressId, ONE_YEAR);
}

export function getActiveAddressCookie(): string | null {
  return getCookie(ACTIVE_ADDRESS_COOKIE);
}

export function setServiceModeCookie(mode: ServiceMode) {
  setCookie(SERVICE_MODE_COOKIE, mode, ONE_YEAR);
}

export function getServiceModeCookie(): ServiceMode {
  return (getCookie(SERVICE_MODE_COOKIE) as ServiceMode) || 'DELIVERY';
}
