export type FoodRestRole = 'SUPERADMIN' | 'CUSTOMER' | 'VENDOR' | 'DRIVER' | 'ADMIN';

export const ADMIN_ROLES: FoodRestRole[] = ['ADMIN', 'SUPERADMIN'];

export function isPlatformAdmin(role?: string | null): boolean {
  return role === 'ADMIN' || role === 'SUPERADMIN';
}

export function isVendorOperator(role?: string | null): boolean {
  return role === 'VENDOR' || isPlatformAdmin(role);
}
