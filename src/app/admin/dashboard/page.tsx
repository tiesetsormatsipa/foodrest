import { redirect } from 'next/navigation';
import Link from 'next/link';
import { getSession } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { formatPrice, formatDate, RESTAURANT_STATUS_COLORS, cn } from '@/lib/utils';
import { Users, Store, Package, FileText, TrendingUp, AlertCircle, CheckCircle, Clock, ShieldCheck } from 'lucide-react';

export const metadata = { title: 'Admin Dashboard' };
export const dynamic = 'force-dynamic';

async function getAdminStats() {
  const [
    totalUsers, totalRestaurants, pendingRestaurants, totalOrders,
    totalQuotations, recentRestaurants, recentOrders, activeRestaurants
  ] = await Promise.all([
    prisma.user.count({ where: { deletedAt: null } }),
    prisma.restaurant.count({ where: { deletedAt: null } }),
    prisma.restaurant.count({ where: { status: 'PENDING_REVIEW' } }),
    prisma.order.count(),
    prisma.quotation.count(),
    prisma.restaurant.findMany({ where: { status: 'PENDING_REVIEW' }, orderBy: { createdAt: 'desc' }, take: 5, include: { owner: { select: { name: true, email: true } }, category: true } }),
    prisma.order.findMany({ orderBy: { createdAt: 'desc' }, take: 8, include: { restaurant: { select: { name: true } }, customer: { select: { name: true } } } }),
    prisma.restaurant.count({ where: { status: 'ACTIVE' } }),
  ]);

  const weekRevenue = await prisma.payment.aggregate({
    where: { status: 'COMPLETED', createdAt: { gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) } },
    _sum: { amount: true },
  });

  return { totalUsers, totalRestaurants, pendingRestaurants, totalOrders, totalQuotations, recentRestaurants, recentOrders, weekRevenue: weekRevenue._sum.amount || 0, activeRestaurants };
}

export default async function AdminDashboardPage() {
  const session = await getSession();
  if (!session?.user || !['ADMIN', 'SUPERADMIN'].includes(session.user.role)) redirect('/login');

  const stats = await getAdminStats();

  return (
    <DashboardLayout title="Admin Dashboard" subtitle={`Platform overview · ${new Date().toLocaleDateString('en-ZA', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}`}>
      {/* Pending approvals alert */}
      {stats.pendingRestaurants > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 mb-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <AlertCircle className="w-5 h-5 text-amber-500 flex-shrink-0" />
            <div>
              <p className="font-semibold text-amber-800">{stats.pendingRestaurants} Restaurant{stats.pendingRestaurants !== 1 ? 's' : ''} Awaiting Approval</p>
              <p className="text-sm text-amber-700">Review and approve new vendor applications.</p>
            </div>
          </div>
          <Link href="/admin/restaurants?status=PENDING_REVIEW" className="btn btn-sm bg-amber-500 text-white hover:bg-amber-600 flex-shrink-0">
            Review Now
          </Link>
        </div>
      )}

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <AdminStatCard icon={Users} label="Total Users" value={stats.totalUsers.toLocaleString()} sub={`All roles`} color="blue" href="/admin/users" />
        <AdminStatCard icon={Store} label="Restaurants" value={stats.totalRestaurants.toLocaleString()} sub={`${stats.activeRestaurants} active`} color="green" href="/admin/restaurants" />
        <AdminStatCard icon={Package} label="Total Orders" value={stats.totalOrders.toLocaleString()} sub="All time" color="primary" href="/admin/orders" />
        <AdminStatCard icon={TrendingUp} label="Week Revenue" value={formatPrice(stats.weekRevenue)} sub="Platform-wide" color="purple" href="/admin/orders" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Pending restaurant applications */}
        <div className="card">
          <div className="flex items-center justify-between px-5 py-4 border-b border-border">
            <h2 className="font-semibold text-stone-900 flex items-center gap-2">
              <Clock className="w-4 h-4 text-amber-500" /> Pending Approvals
            </h2>
            <Link href="/admin/restaurants" className="text-xs text-primary hover:underline">View all</Link>
          </div>
          <div className="divide-y divide-stone-50">
            {stats.recentRestaurants.length === 0 ? (
              <div className="p-8 text-center">
                <CheckCircle className="w-8 h-8 text-green-200 mx-auto mb-2" />
                <p className="text-sm text-muted">No pending applications</p>
              </div>
            ) : (
              stats.recentRestaurants.map((r: any) => (
                <div key={r.id} className="px-5 py-4 flex items-start justify-between gap-3">
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-stone-900 truncate">{r.name}</p>
                    <p className="text-xs text-muted truncate">{r.owner.name} · {r.owner.email}</p>
                    <p className="text-xs text-muted">{r.city || 'Location not set'} · {formatDate(r.createdAt)}</p>
                  </div>
                  <Link href={`/admin/restaurants`} className="btn btn-primary btn-sm flex-shrink-0">Review</Link>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Recent orders */}
        <div className="card">
          <div className="flex items-center justify-between px-5 py-4 border-b border-border">
            <h2 className="font-semibold text-stone-900">Recent Orders</h2>
            <Link href="/admin/orders" className="text-xs text-primary hover:underline">View all</Link>
          </div>
          <div className="divide-y divide-stone-50">
            {stats.recentOrders.map((order: any) => (
              <div key={order.id} className="px-5 py-3 flex items-center justify-between gap-3">
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-semibold text-stone-900">{order.orderNumber}</p>
                  <p className="text-xs text-muted truncate">{order.customer.name} → {order.restaurant.name}</p>
                </div>
                <div className="text-right flex-shrink-0">
                  <span className={cn('badge text-[10px]', 'bg-stone-100 text-stone-600')}>{order.status}</span>
                  <p className="text-xs font-semibold text-stone-900 mt-0.5">{formatPrice(order.total)}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Quick actions */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-6">
        {[
          { href: '/admin/restaurants', icon: Store, label: 'Manage Restaurants', color: 'text-primary' },
          { href: '/admin/users', icon: Users, label: 'Manage Users', color: 'text-blue-600' },
          { href: '/admin/categories', icon: ShieldCheck, label: 'Categories', color: 'text-green-600' },
          { href: '/admin/orders', icon: Package, label: 'All Orders', color: 'text-amber-600' },
        ].map(({ href, icon: Icon, label, color }) => (
          <Link key={href} href={href} className="card-hover flex flex-col items-center gap-2 p-5 text-center group">
            <Icon className={cn('w-6 h-6 transition-transform group-hover:scale-110', color)} />
            <span className="text-xs font-medium text-stone-700">{label}</span>
          </Link>
        ))}
      </div>
    </DashboardLayout>
  );
}

function AdminStatCard({ icon: Icon, label, value, sub, color, href }: { icon: any; label: string; value: string; sub: string; color: string; href: string }) {
  const colorMap: Record<string, string> = {
    primary: 'bg-primary-50 text-primary',
    green: 'bg-green-50 text-green-600',
    blue: 'bg-blue-50 text-blue-600',
    purple: 'bg-purple-50 text-purple-600',
    amber: 'bg-amber-50 text-amber-600',
  };
  return (
    <Link href={href} className="card-hover p-4 group">
      <div className={cn('w-10 h-10 rounded-xl flex items-center justify-center mb-3 transition-transform group-hover:scale-110', colorMap[color])}>
        <Icon className="w-5 h-5" />
      </div>
      <p className="font-display font-bold text-2xl text-stone-900">{value}</p>
      <p className="text-xs font-medium text-stone-600 mt-0.5">{label}</p>
      <p className="text-xs text-muted">{sub}</p>
    </Link>
  );
}
