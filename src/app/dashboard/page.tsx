import { redirect } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { getSession } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { MobileBottomNav } from '@/components/layout/MobileBottomNav';
import { formatPrice, formatDate, ORDER_STATUS_COLORS, QUOTATION_STATUS_COLORS, cn } from '@/lib/utils';
import { Package, FileText, Heart, Bell, MapPin, ChevronRight, Store, Star } from 'lucide-react';
import { UpgradeButton } from '@/components/dashboard/UpgradeButton';

export const metadata = { title: 'My Account' };
export const dynamic = 'force-dynamic';

async function getDashboardData(userId: string) {
  const [user, recentOrders, recentQuotations, savedRestaurants, unreadNotifications] = await Promise.all([
    prisma.user.findUnique({ where: { id: userId }, select: { id: true, name: true, email: true, phone: true, avatar: true, createdAt: true } }),
    prisma.order.findMany({
      where: { customerId: userId },
      orderBy: { createdAt: 'desc' },
      take: 5,
      include: { restaurant: { select: { name: true, logoImage: true, slug: true } } },
    }),
    prisma.quotation.findMany({
      where: { customerId: userId },
      orderBy: { createdAt: 'desc' },
      take: 3,
      include: { restaurant: { select: { name: true, logoImage: true } } },
    }),
    prisma.savedRestaurant.findMany({
      where: { customerId: userId },
      take: 6,
      include: { restaurant: { select: { id: true, name: true, slug: true, logoImage: true, coverImage: true, avgRating: true, city: true, isOpen: true } } },
    }),
    prisma.notification.count({ where: { userId, isRead: false } }),
  ]);

  return { user, recentOrders, recentQuotations, savedRestaurants, unreadNotifications };
}

export default async function CustomerDashboardPage() {
  const session = await getSession();
  if (!session?.user) redirect('/login?callbackUrl=/dashboard');

  const { user, recentOrders, recentQuotations, savedRestaurants, unreadNotifications } = await getDashboardData(session.user.id);

  return (
    <>
      <Navbar />
      <main className="min-h-screen bg-stone-50 pb-24 md:pb-8">
        <div className="section-container py-8 max-w-4xl">
          {/* Profile header */}
          <div className="card p-5 mb-6 flex items-center gap-4">
            <div className="w-14 h-14 bg-primary-100 text-primary rounded-full flex items-center justify-center text-xl font-bold flex-shrink-0">
              {user?.name?.[0]?.toUpperCase() || '?'}
            </div>
            <div className="flex-1">
              <h1 className="font-display font-bold text-xl text-stone-900">{user?.name}</h1>
              <p className="text-sm text-muted">{user?.email}</p>
              {user?.phone && <p className="text-xs text-muted">{user?.phone}</p>}
            </div>
            <div className="flex flex-col items-end gap-2">
              {unreadNotifications > 0 && (
                <span className="flex items-center gap-1.5 text-xs bg-primary-50 text-primary px-3 py-1.5 rounded-full font-medium">
                  <Bell className="w-3.5 h-3.5" /> {unreadNotifications} new
                </span>
              )}
              <p className="text-xs text-muted">Member since {formatDate(user?.createdAt || new Date())}</p>
            </div>
          </div>

          {/* Quick actions */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
            {[
              { href: '/orders', icon: Package, label: 'My Orders', count: recentOrders.length },
              { href: '/quotations', icon: FileText, label: 'Quotations', count: recentQuotations.length },
              { href: '/dashboard#saved', icon: Heart, label: 'Saved', count: savedRestaurants.length },
              { href: '/quotations/request', icon: FileText, label: 'New Quote', count: null },
            ].map(({ href, icon: Icon, label, count }) => (
              <Link key={href} href={href} className="card-hover flex flex-col items-center gap-2 p-4 text-center">
                <Icon className="w-5 h-5 text-primary" />
                <span className="text-xs font-medium text-stone-700">{label}</span>
                {count !== null && <span className="text-xs font-bold text-muted">{count}</span>}
              </Link>
            ))}
          </div>

          {/* Become a Vendor / Driver CTA */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
            <div className="card p-5 bg-gradient-to-br from-primary-50 to-white border-primary/20">
              <div className="flex items-start justify-between mb-3">
                <div className="w-10 h-10 bg-primary-100 rounded-xl flex items-center justify-center">
                  <Store className="w-5 h-5 text-primary" />
                </div>
              </div>
              <h3 className="font-display font-bold text-stone-900 mb-1">Own a food business?</h3>
              <p className="text-xs text-muted mb-4">List your restaurant and start receiving orders in 24 hours.</p>
              <UpgradeButton targetRole="VENDOR" label="Become a Vendor" />
            </div>
            <div className="card p-5 bg-gradient-to-br from-dark to-stone-800 text-white">
              <div className="flex items-start justify-between mb-3">
                <div className="w-10 h-10 bg-white/10 rounded-xl flex items-center justify-center text-xl">🏍️</div>
              </div>
              <h3 className="font-display font-bold mb-1">Want to earn delivering?</h3>
              <p className="text-xs text-white/60 mb-4">Apply as a driver and earn on your own schedule.</p>
              <Link href="/driver/onboarding" className="btn btn-sm bg-white text-dark hover:bg-stone-100 w-full justify-center">
                Apply to Drive
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Recent orders */}
            <div className="card">
              <div className="flex items-center justify-between px-5 py-4 border-b border-border">
                <h2 className="font-semibold text-stone-900">Recent Orders</h2>
                <Link href="/orders" className="text-xs text-primary hover:underline">View all</Link>
              </div>
              <div className="divide-y divide-stone-50">
                {recentOrders.length === 0 ? (
                  <div className="p-8 text-center">
                    <Package className="w-10 h-10 text-stone-200 mx-auto mb-2" />
                    <p className="text-sm text-muted">No orders yet</p>
                    <Link href="/restaurants" className="text-xs text-primary mt-2 inline-block underline">Browse restaurants</Link>
                  </div>
                ) : (
                  recentOrders.map((order: any) => (
                    <Link key={order.id} href={`/orders/${order.id}`} className="flex items-center gap-3 px-5 py-3 hover:bg-stone-50 transition-colors">
                      <div className="w-9 h-9 rounded-xl overflow-hidden bg-stone-100 flex-shrink-0">
                        {order.restaurant.logoImage ? (
                          <img src={order.restaurant.logoImage} alt="" className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-sm">🍽️</div>
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-stone-900 truncate">{order.restaurant.name}</p>
                        <p className="text-xs text-muted">{order.orderNumber} · {formatDate(order.createdAt)}</p>
                      </div>
                      <div className="text-right flex-shrink-0">
                        <span className={cn('badge text-[10px]', ORDER_STATUS_COLORS[order.status])}>{order.status.replace(/_/g, ' ')}</span>
                        <p className="text-xs font-bold text-stone-900 mt-0.5">{formatPrice(order.total)}</p>
                      </div>
                    </Link>
                  ))
                )}
              </div>
            </div>

            {/* Recent quotations */}
            <div className="card">
              <div className="flex items-center justify-between px-5 py-4 border-b border-border">
                <h2 className="font-semibold text-stone-900">My Quotations</h2>
                <Link href="/quotations" className="text-xs text-primary hover:underline">View all</Link>
              </div>
              <div className="divide-y divide-stone-50">
                {recentQuotations.length === 0 ? (
                  <div className="p-8 text-center">
                    <FileText className="w-10 h-10 text-stone-200 mx-auto mb-2" />
                    <p className="text-sm text-muted">No quotations yet</p>
                    <Link href="/quotations/request" className="text-xs text-primary mt-2 inline-block underline">Request a quote for your next event</Link>
                  </div>
                ) : (
                  recentQuotations.map((q: any) => (
                    <Link key={q.id} href={`/quotations/${q.id}`} className="flex items-center gap-3 px-5 py-3 hover:bg-stone-50 transition-colors">
                      <div className="w-9 h-9 rounded-xl overflow-hidden bg-stone-100 flex-shrink-0">
                        {q.restaurant.logoImage ? (
                          <img src={q.restaurant.logoImage} alt="" className="w-full h-full object-cover" />
                        ) : <div className="w-full h-full flex items-center justify-center text-sm">📋</div>}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-stone-900 truncate">{q.restaurant.name}</p>
                        <p className="text-xs text-muted">{q.quotationNumber} · {q.eventType || 'Bulk Order'}</p>
                      </div>
                      <span className={cn('badge text-[10px] flex-shrink-0', QUOTATION_STATUS_COLORS[q.status])}>{q.status}</span>
                    </Link>
                  ))
                )}
              </div>
            </div>
          </div>

          {/* Saved restaurants */}
          {savedRestaurants.length > 0 && (
            <div className="mt-6" id="saved">
              <h2 className="font-display font-semibold text-lg text-stone-900 mb-4">Saved Restaurants</h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {savedRestaurants.map(({ restaurant: r }: { restaurant: any }) => (
                  <Link key={r.id} href={`/restaurants/${r.slug}`} className="card-hover overflow-hidden">
                    <div className="relative aspect-video bg-stone-100">
                      {r.coverImage && <Image src={r.coverImage} alt={r.name} fill className="object-cover" sizes="(max-width: 640px) 50vw, 33vw" />}
                      <span className={cn('absolute top-2 right-2 badge text-[10px]', r.isOpen ? 'status-open' : 'status-closed')}>
                        {r.isOpen ? 'Open' : 'Closed'}
                      </span>
                    </div>
                    <div className="p-3">
                      <p className="text-sm font-semibold text-stone-900 line-clamp-1">{r.name}</p>
                      <div className="flex items-center gap-2 mt-0.5">
                        {r.avgRating > 0 && <span className="text-xs text-muted flex items-center gap-0.5"><Star className="w-3 h-3 text-gold fill-gold" /> {r.avgRating.toFixed(1)}</span>}
                        {r.city && <span className="text-xs text-muted flex items-center gap-0.5"><MapPin className="w-3 h-3" /> {r.city}</span>}
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>
      </main>
      <Footer />
      <MobileBottomNav />
    </>
  );
}
