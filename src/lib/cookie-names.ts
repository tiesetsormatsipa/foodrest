// Cookie names shared between client-side helpers (src/lib/active-address.ts)
// and server components that need to read the same cookies via next/headers'
// cookies(). Kept in their own file with no 'use client' directive and no
// browser APIs so it's safe to import from either context.

export const ACTIVE_ADDRESS_COOKIE = 'foodrest-active-address';
export const SERVICE_MODE_COOKIE = 'foodrest-service-mode';

export type ServiceMode = 'DELIVERY' | 'PICKUP';
