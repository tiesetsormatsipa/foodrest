import { cookies } from 'next/headers';
import type { Metadata } from 'next';
import { prisma } from '@/lib/prisma';
import { getSession } from '@/lib/auth';
import { calculateDistance } from '@/lib/utils';
import { computeOpenStatus } from '@/lib/restaurant-hours';
import { ACTIVE_ADDRESS_COOKIE, SERVICE_MODE_COOKIE, type ServiceMode } from '@/lib/cookie-names';
import { LandingPage } from '@/components/marketing/LandingPage';

export const metadata: Metadata = {
  title: 'Foodrest - Local Food, Orders, and Bulk Quotes',
  description:
    'Discover verified South African kota shops, takeaways, home kitchens, braai spots, and local restaurants. Order now or request bulk food quotations.',
};

export const dynamic = 'force-dynamic';

interface HomePageProps {
  searchParams: { category?: string; sort?: string; filter?: string; q?: string; mode?: ServiceMode };
}

export default async function HomePage({ searchParams }: HomePageProps) {
  const session = await getSession();
  const cookieStore = cookies();
  const activeAddressId = cookieStore.get(ACTIVE_ADDRESS_COOKIE)?.value;
  const serviceMode: ServiceMode =
    searchParams.mode ||
    (cookieStore.get(SERVICE_MODE_COOKIE)?.value as ServiceMode) ||
    'DELIVERY';

  const [categories, effectiveAddress] = await Promise.all([
    prisma.category.findMany({ where: { isActive: true }, orderBy: { sortOrder: 'asc' } }),
    session?.user
      ? prisma.userAddress
          .findFirst({
            where: activeAddressId
              ? { id: activeAddressId, userId: session.user.id }
              : { userId: session.user.id, isDefault: true },
            orderBy: [{ isDefault: 'desc' }, { createdAt: 'desc' }],
          })
          .then((address) =>
            address ||
            prisma.userAddress.findFirst({
              where: { userId: session.user.id },
              orderBy: [{ isDefault: 'desc' }, { createdAt: 'desc' }],
            }),
          )
      : Promise.resolve(null),
  ]);

  const categoryFilter = searchParams.category
    ? categories.find((category) => category.slug === searchParams.category)
    : null;

  const where: any = {
    status: 'ACTIVE',
    deletedAt: null,
    ...(serviceMode === 'DELIVERY' ? { deliveryEnabled: true } : { pickupEnabled: true }),
    ...(categoryFilter ? { categoryId: categoryFilter.id } : {}),
  };

  if (searchParams.q) {
    const query = searchParams.q.trim();
    where.OR = [
      { name: { contains: query, mode: 'insensitive' } },
      { tagline: { contains: query, mode: 'insensitive' } },
      { description: { contains: query, mode: 'insensitive' } },
      { tags: { hasSome: [query.toLowerCase()] } },
      { menuItems: { some: { name: { contains: query, mode: 'insensitive' }, deletedAt: null } } },
    ];
  }

  const activeFilters = (searchParams.filter || '').split(',').filter(Boolean);
  if (activeFilters.includes('free_delivery')) where.deliveryFee = 0;
  if (activeFilters.includes('rating_4plus')) where.avgRating = { gte: 4 };

  const candidates = await prisma.restaurant.findMany({
    where,
    include: {
      category: true,
      hours: true,
      menuItems: {
        where: { isFeatured: true, isAvailable: true, deletedAt: null },
        take: 3,
        orderBy: { totalSold: 'desc' },
      },
      _count: { select: { reviews: true, orders: true } },
    },
    take: 48,
  });

  let restaurants = candidates.map((restaurant: any) => {
    const distance =
      effectiveAddress?.latitude &&
      effectiveAddress?.longitude &&
      restaurant.latitude &&
      restaurant.longitude
        ? calculateDistance(
            effectiveAddress.latitude,
            effectiveAddress.longitude,
            restaurant.latitude,
            restaurant.longitude,
          )
        : null;

    const openStatus = computeOpenStatus({
      isOpen: restaurant.isOpen,
      isAcceptingOrders: restaurant.isAcceptingOrders,
      hours: restaurant.hours,
    });

    return { ...restaurant, _distance: distance, _openStatus: openStatus };
  });

  if (serviceMode === 'DELIVERY') {
    restaurants = restaurants.filter((restaurant: any) => {
      if (restaurant._distance == null) return true;
      return restaurant._distance <= (restaurant.maxDeliveryRadius || 10);
    });
  }

  if (activeFilters.includes('open_now')) {
    restaurants = restaurants.filter((restaurant: any) => restaurant._openStatus.isOpen);
  }

  const sort = searchParams.sort || 'recommended';
  restaurants.sort((a: any, b: any) => {
    if (sort === 'rating') return (b.avgRating || 0) - (a.avgRating || 0);
    if (sort === 'distance') return (a._distance ?? 999) - (b._distance ?? 999);
    if (sort === 'price_low') return (a.deliveryFee || 0) - (b.deliveryFee || 0);
    if (sort === 'price_high') return (b.deliveryFee || 0) - (a.deliveryFee || 0);
    if (a._openStatus.isOpen !== b._openStatus.isOpen) return a._openStatus.isOpen ? -1 : 1;
    if (a.isFeatured !== b.isFeatured) return a.isFeatured ? -1 : 1;
    if ((b.avgRating || 0) !== (a.avgRating || 0)) return (b.avgRating || 0) - (a.avgRating || 0);
    return (a._distance ?? 999) - (b._distance ?? 999);
  });

  const featured = restaurants.filter((restaurant: any) => restaurant.isFeatured).slice(0, 8);
  const topRated = [...restaurants].sort((a: any, b: any) => (b.avgRating || 0) - (a.avgRating || 0)).slice(0, 8);
  const openNow = restaurants.filter((restaurant: any) => restaurant._openStatus.isOpen).slice(0, 8);
  const nearby = [...restaurants].sort((a: any, b: any) => (a._distance ?? 999) - (b._distance ?? 999)).slice(0, 8);

  return (
    <LandingPage
      sessionUser={session?.user ? { name: session.user.name || null, role: session.user.role } : null}
      categories={categories}
      restaurants={restaurants.slice(0, 12)}
      featuredRestaurants={featured.length ? featured : restaurants.slice(0, 8)}
      nearbyRestaurants={nearby}
      topRatedRestaurants={topRated}
      openNowRestaurants={openNow}
      activeAddress={
        effectiveAddress
          ? {
              id: effectiveAddress.id,
              label: effectiveAddress.label,
              street: effectiveAddress.street,
              suburb: effectiveAddress.suburb,
              city: effectiveAddress.city,
              latitude: effectiveAddress.latitude,
              longitude: effectiveAddress.longitude,
            }
          : null
      }
      serviceMode={serviceMode}
      searchParams={searchParams}
    />
  );
}
