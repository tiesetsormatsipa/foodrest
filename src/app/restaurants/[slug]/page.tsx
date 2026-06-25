import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { prisma } from '@/lib/prisma';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { MobileBottomNav } from '@/components/layout/MobileBottomNav';
import { RestaurantPageClient } from '@/components/restaurant/RestaurantPageClient';

interface PageProps { params: { slug: string } }

async function getRestaurant(slug: string) {
  return prisma.restaurant.findUnique({
    where: { slug, status: 'ACTIVE' },
    include: {
      category: true,
      owner: { select: { id: true, name: true } },
      hours: { orderBy: { dayOfWeek: 'asc' } },
      deliveryZones: { where: { isActive: true } },
      menuCategories: {
        where: { isActive: true },
        orderBy: { sortOrder: 'asc' },
        include: {
          items: {
            where: { deletedAt: null },
            orderBy: [{ isFeatured: 'desc' }, { sortOrder: 'asc' }],
            include: { variants: true, addons: true },
          },
        },
      },
      reviews: {
        where: { isVisible: true },
        orderBy: { createdAt: 'desc' },
        take: 10,
        include: { customer: { select: { name: true, avatar: true } } },
      },
      media: { orderBy: { sortOrder: 'asc' } },
      _count: { select: { savedBy: true, orders: true } },
    },
  });
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const r = await getRestaurant(params.slug);
  if (!r) return { title: 'Restaurant Not Found' };
  return {
    title: r.name,
    description: r.description || r.tagline || `Order from ${r.name} on Foodrest`,
    openGraph: {
      title: `${r.name} | Foodrest`,
      description: r.description || r.tagline || '',
      images: r.coverImage ? [{ url: r.coverImage, width: 1200, height: 630 }] : [],
    },
  };
}

export default async function RestaurantDetailPage({ params }: PageProps) {
  const restaurant = await getRestaurant(params.slug);
  if (!restaurant) notFound();

  // Increment profile views
  prisma.restaurant.update({ where: { id: restaurant.id }, data: { profileViews: { increment: 1 } } }).catch(() => {});

  return (
    <>
      <Navbar />
      <main className="min-h-screen pb-20 md:pb-0">
        <RestaurantPageClient restaurant={restaurant as any} />
      </main>
      <Footer />
      <MobileBottomNav />
    </>
  );
}

export async function generateStaticParams() {
  const restaurants = await prisma.restaurant.findMany({ where: { status: 'ACTIVE' }, select: { slug: true } });
  return restaurants.map((r: { slug: string }) => ({ slug: r.slug }));
}

export const revalidate = 300;
