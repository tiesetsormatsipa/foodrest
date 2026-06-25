import { redirect } from 'next/navigation';
import Link from 'next/link';
import { getSession } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { formatPrice, formatDate, ORDER_STATUS_COLORS, QUOTATION_STATUS_COLORS, cn } from '@/lib/utils';
import { isVendorOperator } from '@/lib/rbac';
import { TrendingUp, ShoppingBag, FileText, Star, Eye, DollarSign, Clock, CheckCircle, AlertCircle, ToggleLeft } from 'lucide-react';
import { VendorAvailabilityToggle } from '@/components/vendor/VendorAvailabilityToggle';

export const metadata = { title: 'Restaurant Dashboard' };
export const dynamic = 'force-dynamic';

async function getVendorDashboard(userId: string) {
  const restaurant = await prisma.restaurant.findFirst({
    where: { ownerId: userId },
    include: {
      _count: { select: { orders: true, reviews: true, savedBy: true, menuItems: true, menuCategories: true } },
    },
  });
  if (!restaurant) return null;

  const [todayOrders, pendingQuotations, recentOrders, weekRevenue] = await Promise.all([
    prisma.order.findMany({
      where: {
        restaurantId: restaurant.id,
        createdAt: { gte: new Date(new Date().setHours(0, 0, 0, 0)) },
      },
      include: { items: true, customer: { select: { name: true, phone: true } } },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.quotation.findMany({
      where: { restaurantId: restaurant.id, status: 'PENDING' },
      include: { customer: { select: { name: true, email: true } } },
      orderBy: { createdAt: 'desc' },
      take: 5,
    }),
    prisma.order.findMany({
      where: { restaurantId: restaurant.id },
      orderBy: { createdAt: 'desc' },
      take: 10,
      include: { customer: { select: { name: true } } },
    }),
    prisma.order.aggregate({
      where: {
        restaurantId: restaurant.id,
        status: 'COMPLETED',
        completedAt: { gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) },
      },
      _sum: { total: true },
    }),
  ]);

  return { restaurant, todayOrders, pendingQuotations, recentOrders, weekRevenue: weekRevenue._sum.total || 0 };
}

export default async function VendorDashboardPage() {
  const session = await getSession();
  if (!session?.user || !isVendorOperator(session.user.role)) {
    redirect('/login');
  }

  const data = await getVendorDashboard(session.user.id);

  if (!data) {
    return (
      <DashboardLayout title="Dashboard">
        <div className="card p-12 text-center">
          <div className="text-5xl mb-4">🏪</div>
          <h2 className="font-display font-bold text-xl text-stone-900 mb-2">Set up your restaurant</h2>
          <p className="text-muted mb-6">You haven't set up a restaurant yet. Start by completing your profile.</p>
          <Link href="/vendor/onboarding" className="btn btn-primary btn-lg">Set Up My Restaurant</Link>
        </div>
      </DashboardLayout>
    );
  }

  const { restaurant, todayOrders, pendingQuotations, recentOrders, weekRevenue } = data;
  const todayRevenue = todayOrders.filter((o: any) => o.status === 'COMPLETED').reduce((s: number, o: any) => s + o.total, 0);
  const activeOrders = todayOrders.filter((o: any) => ['PENDING', 'CONFIRMED', 'PREPARING'].includes(o.status));
  const profileComplete = Math.round([restaurant.name, restaurant.description, restaurant.coverImage, restaurant.logoImage, restaurant.phone, restaurant.address].filter(Boolean).length / 6 * 100);

  return (
    <DashboardLayout title={restaurant.name} subtitle={restaurant.status === 'ACTIVE' ? 'Active · Visible to customers' : `Status: ${restaurant.status}`}>
      {/* Status banners */}
      {restaurant.status === 'PENDING_REVIEW' && (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 mb-6 flex items-start gap-3">
          <Clock className="w-5 h-5 text-amber-500 flex-shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold text-amber-800">Application Under Review</p>
            <p className="text-sm text-amber-700">Our team is reviewing your restaurant profile. You'll be notified once approved — usually within 24 hours.</p>
          </div>
        </div>
      )}
      {restaurant.status === 'REJECTED' && (
        <div className="bg-red-50 border border-red-200 rounded-2xl p-4 mb-6 flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold text-red-800">Application Rejected</p>
            <p className="text-sm text-red-700">Your application was not approved. Please update your profile and resubmit, or contact support.</p>
          </div>
        </div>
      )}

      {/* Availability toggle */}
      {restaurant.status === 'ACTIVE' && (
        <div className="card p-4 mb-6 flex items-center justify-between">
          <div>
            <p className="font-semibold text-stone-900">Restaurant Status</p>
            <p className="text-sm text-muted">Toggle whether you're accepting orders right now</p>
          </div>
          <VendorAvailabilityToggle restaurantId={restaurant.id} initialIsOpen={restaurant.isOpen} />
        </div>
      )}

      {/* Stats grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard icon={DollarSign} label="Today's Revenue" value={formatPrice(todayRevenue)} sub={`${todayOrders.length} orders today`} color="primary" />
        <StatCard icon={TrendingUp} label="This Week" value={formatPrice(weekRevenue)} sub="Completed orders" color="green" />
        <StatCard icon={ShoppingBag} label="Active Orders" value={String(activeOrders.length)} sub="Awaiting action" color="amber" />
        <StatCard icon={FileText} label="Pending Quotes" value={String(pendingQuotations.length)} sub="Needs response" color="blue" />
      </div>

      {/* Profile completeness */}
      {profileComplete < 100 && (
        <div className="card p-4 mb-6">
          <div className="flex items-center justify-between mb-2">
            <p className="text-sm font-semibold text-stone-900">Profile Completeness</p>
            <span className="text-sm font-bold text-primary">{profileComplete}%</span>
          </div>
          <div className="w-full bg-stone-100 rounded-full h-2 mb-2">
            <div className="bg-primary h-2 rounded-full transition-all duration-500" style={{ width: `${profileComplete}%` }} />
          </div>
          <p className="text-xs text-muted">
            Complete your profile to improve discovery.{' '}
            <Link href="/vendor/settings" className="text-primary underline">Update now →</Link>
          </p>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Today's active orders */}
        <div className="card">
          <div className="flex items-center justify-between px-5 py-4 border-b border-border">
            <h2 className="font-semibold text-stone-900">Today's Order Queue</h2>
            <Link href="/vendor/orders" className="text-xs text-primary hover:underline">View all</Link>
          </div>
          <div className="divide-y divide-stone-50">
            {activeOrders.length === 0 ? (
              <div className="p-8 text-center text-muted text-sm">
                <CheckCircle className="w-8 h-8 text-green-200 mx-auto mb-2" />
                All caught up! No active orders.
              </div>
            ) : (
              activeOrders.map((order: any) => (
                <div key={order.id} className="px-5 py-4 flex items-start justify-between gap-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-0.5">
                      <p className="text-sm font-semibold text-stone-900">{order.orderNumber}</p>
                      <span className={cn('badge text-[10px]', ORDER_STATUS_COLORS[order.status])}>{order.status}</span>
                    </div>
                    <p className="text-xs text-muted">{order.customer.name} · {order.items.length} items · {formatPrice(order.total)}</p>
                    <p className="text-xs text-muted">{formatDate(order.createdAt)}</p>
                  </div>
                  <Link href={`/vendor/orders`} className="btn btn-secondary btn-sm flex-shrink-0">Manage</Link>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Pending quotations */}
        <div className="card">
          <div className="flex items-center justify-between px-5 py-4 border-b border-border">
            <h2 className="font-semibold text-stone-900">Quotation Requests</h2>
            <Link href="/vendor/quotations" className="text-xs text-primary hover:underline">View all</Link>
          </div>
          <div className="divide-y divide-stone-50">
            {pendingQuotations.length === 0 ? (
              <div className="p-8 text-center text-muted text-sm">No pending quotation requests.</div>
            ) : (
              pendingQuotations.map((q: any) => (
                <div key={q.id} className="px-5 py-4 flex items-start justify-between gap-3">
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-stone-900">{q.quotationNumber}</p>
                    <p className="text-xs text-muted">{q.customer.name} · {q.eventType || 'Bulk order'}</p>
                    {q.eventDate && <p className="text-xs text-muted">Event: {formatDate(q.eventDate)}</p>}
                  </div>
                  <Link href="/vendor/quotations" className="btn btn-primary btn-sm flex-shrink-0">Respond</Link>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Restaurant stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-6">
        <MiniStat label="Total Orders" value={restaurant._count.orders} />
        <MiniStat label="Reviews" value={restaurant._count.reviews} />
        <MiniStat label="Menu Items" value={restaurant._count.menuItems} />
        <MiniStat label="Profile Views" value={restaurant.profileViews} />
      </div>
    </DashboardLayout>
  );
}

function StatCard({ icon: Icon, label, value, sub, color }: { icon: any; label: string; value: string; sub: string; color: string }) {
  const colorMap: Record<string, string> = {
    primary: 'bg-primary-50 text-primary',
    green: 'bg-green-50 text-green-600',
    amber: 'bg-amber-50 text-amber-600',
    blue: 'bg-blue-50 text-blue-600',
  };
  return (
    <div className="card p-4">
      <div className={cn('w-10 h-10 rounded-xl flex items-center justify-center mb-3', colorMap[color])}>
        <Icon className="w-5 h-5" />
      </div>
      <p className="font-display font-bold text-2xl text-stone-900">{value}</p>
      <p className="text-xs font-medium text-stone-600 mt-0.5">{label}</p>
      <p className="text-xs text-muted mt-0.5">{sub}</p>
    </div>
  );
}

function MiniStat({ label, value }: { label: string; value: number }) {
  return (
    <div className="card p-3 text-center">
      <p className="font-bold text-lg text-stone-900">{value.toLocaleString()}</p>
      <p className="text-xs text-muted">{label}</p>
    </div>
  );
}
