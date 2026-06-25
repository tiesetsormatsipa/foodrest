// Restaurant access control — resolves whether a user can act on a given
// restaurant, accounting for both ownership and RestaurantMember staff permissions.
//
// Usage in API routes:
//   const access = await getRestaurantAccess(session.user.id, restaurantId);
//   if (!access.canManageOrders) return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 });

import { prisma } from './prisma';

export interface RestaurantAccess {
  hasAccess: boolean;       // is owner OR an accepted staff member at all
  isOwner: boolean;
  restaurantId: string | null;
  canManageOrders: boolean;
  canEditMenu: boolean;
  canManageQuotes: boolean;
  canViewAnalytics: boolean;
  canManageSettings: boolean;
}

const NO_ACCESS: RestaurantAccess = {
  hasAccess: false,
  isOwner: false,
  restaurantId: null,
  canManageOrders: false,
  canEditMenu: false,
  canManageQuotes: false,
  canViewAnalytics: false,
  canManageSettings: false,
};

/**
 * Resolve a user's access level for a SPECIFIC restaurant ID.
 * Owners get full access automatically. Staff members get whatever
 * granular permissions were set on their RestaurantMember record.
 */
export async function getRestaurantAccess(userId: string, restaurantId: string): Promise<RestaurantAccess> {
  const restaurant = await prisma.restaurant.findUnique({
    where: { id: restaurantId },
    select: { id: true, ownerId: true },
  });

  if (!restaurant) return NO_ACCESS;

  if (restaurant.ownerId === userId) {
    return {
      hasAccess: true,
      isOwner: true,
      restaurantId: restaurant.id,
      canManageOrders: true,
      canEditMenu: true,
      canManageQuotes: true,
      canViewAnalytics: true,
      canManageSettings: true,
    };
  }

  const member = await prisma.restaurantMember.findUnique({
    where: { restaurantId_userId: { restaurantId: restaurant.id, userId } },
  });

  if (!member || !member.acceptedAt) return NO_ACCESS;

  return {
    hasAccess: true,
    isOwner: false,
    restaurantId: restaurant.id,
    canManageOrders: member.canManageOrders,
    canEditMenu: member.canEditMenu,
    canManageQuotes: member.canManageQuotes,
    canViewAnalytics: member.canViewAnalytics,
    canManageSettings: member.canManageSettings,
  };
}

/**
 * Resolve access for "the restaurant this user works at" — used by routes
 * like /api/vendor/restaurant where the restaurant isn't in the URL.
 * Owners are matched first; if not an owner, the user's first accepted
 * staff membership is used. Returns NO_ACCESS if the user has neither.
 */
export async function getMyRestaurantAccess(userId: string): Promise<RestaurantAccess> {
  const owned = await prisma.restaurant.findFirst({ where: { ownerId: userId }, select: { id: true } });
  if (owned) return getRestaurantAccess(userId, owned.id);

  const membership = await prisma.restaurantMember.findFirst({
    where: { userId, acceptedAt: { not: null } },
    select: { restaurantId: true },
  });
  if (membership) return getRestaurantAccess(userId, membership.restaurantId);

  return NO_ACCESS;
}

/**
 * Convenience guard for API routes — returns the access object if the user
 * has the required permission, otherwise null (caller should respond 403).
 */
export async function requireRestaurantPermission(
  userId: string,
  restaurantId: string,
  permission: keyof Omit<RestaurantAccess, 'hasAccess' | 'isOwner' | 'restaurantId'>,
): Promise<RestaurantAccess | null> {
  const access = await getRestaurantAccess(userId, restaurantId);
  if (!access.hasAccess || !access[permission]) return null;
  return access;
}
