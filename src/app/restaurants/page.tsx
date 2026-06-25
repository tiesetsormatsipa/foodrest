import type { Metadata } from 'next';
import { prisma } from '@/lib/prisma';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { MobileBottomNav } from '@/components/layout/MobileBottomNav';
import { RestaurantBrowse } from '@/components/restaurant/RestaurantBrowse';

export const metadata: Metadata = {
  title: 'Browse Restaurants',
  description: 'Discover local kota shops, braai spots, home kitchens, and takeaways near you across South Africa.',
};

interface PageProps {
  searchParams: { q?: string; category?: string; sort?: string; city?: string; open?: string; delivery?: string; pickup?: string; verified?: string; page?: string };
}

export const revalidate = 60;

async function getRestaurants(params: PageProps['searchParams']) {
  const page = Math.max(1, parseInt(params.page || '1', 10));
  const pageSize = 12;
  const skip = (page - 1) * pageSize;

  const where: any = { status: 'ACTIVE' };

  if (params.q) {
    where.OR = [
      { name: { contains: params.q, mode: 'insensitive' } },
      { description: { contains: params.q, mode: 'insensitive' } },
      { tagline: { contains: params.q, mode: 'insensitive' } },
      { tags: { hasSome: [params.q.toLowerCase()] } },
    ];
  }

  if (params.category) {
    const cat = await prisma.category.findUnique({ where: { slug: params.category } });
    if (cat) where.categoryId = cat.id;
  }

  if (params.city) where.city = { contains: params.city, mode: 'insensitive' };
  if (params.open === 'true') where.isOpen = true;
  if (params.delivery === 'true') where.deliveryEnabled = true;
  if (params.pickup === 'true') where.pickupEnabled = true;
  if (params.verified === 'true') where.isVerified = true;

  const orderByMap: Record<string, any> = {
    rating: { avgRating: 'desc' },
    newest: { createdAt: 'desc' },
    deliveryFee: { deliveryFee: 'asc' },
    orders: { totalOrders: 'desc' },
  };
  const orderBy = orderByMap[params.sort || ''] || [{ isFeatured: 'desc' }, { avgRating: 'desc' }];

  const [restaurants, total] = await Promise.all([
    prisma.restaurant.findMany({
      where,
      skip,
      take: pageSize,
      orderBy,
      include: {
        category: true,
        _count: { select: { reviews: true } },
      },
    }),
    prisma.restaurant.count({ where }),
  ]);

  return { restaurants, total, page, pageSize };
}

async function getCategories() {
  return prisma.category.findMany({ where: { isActive: true }, orderBy: { sortOrder: 'asc' } });
}

export default async function RestaurantsPage({ searchParams }: PageProps) {
  const [{ restaurants, total, page, pageSize }, categories] = await Promise.all([
    getRestaurants(searchParams),
    getCategories(),
  ]);

  return (
    <>
      <Navbar />
      <main className="min-h-screen bg-stone-50 pb-20 md:pb-0">
        <RestaurantBrowse
          restaurants={restaurants as any}
          categories={categories}
          total={total}
          page={page}
          pageSize={pageSize}
          searchParams={searchParams}
        />
      </main>
      <Footer />
      <MobileBottomNav />
    </>
  );
}
