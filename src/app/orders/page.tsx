import { redirect } from 'next/navigation';
import Link from 'next/link';
import { getSession } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { MobileBottomNav } from '@/components/layout/MobileBottomNav';
import { formatPrice, formatDate, ORDER_STATUS_COLORS, cn } from '@/lib/utils';
import { Package, ChevronRight, Store, RotateCcw } from 'lucide-react';

export const metadata = { title: 'My Orders' };

async function getOrders(userId: string) {
  return prisma.order.findMany({
    where: { customerId: userId },
    orderBy: { createdAt: 'desc' },
    take: 50,
    include: {
      restaurant: { select: { id: true, name: true, slug: true, logoImage: true } },
      items: { take: 3 },
    },
  });
}

export default async function OrdersPage() {
  const session = await getSession();
  if (!session?.user) redirect('/login?callbackUrl=/orders');

  const orders = await getOrders(session.user.id);

  return (
    <>
      <Navbar />
      <main className="min-h-screen bg-stone-50 py-8 pb-24 md:pb-8">
        <div className="section-container max-w-2xl">
          <h1 className="font-display font-bold text-2xl text-stone-900 mb-6">My Orders</h1>

          {orders.length === 0 ? (
            <div className="card p-12 text-center">
              <Package className="w-14 h-14 text-stone-200 mx-auto mb-4" />
              <h2 className="font-semibold text-stone-700 mb-2">No orders yet</h2>
              <p className="text-sm text-muted mb-6">When you place your first order, it will appear here.</p>
              <Link href="/restaurants" className="btn btn-primary btn-md">Start Ordering</Link>
            </div>
          ) : (
            <div className="space-y-3">
              {orders.map((order: any) => (
                <Link
                  key={order.id}
                  href={`/orders/${order.id}`}
                  className="card-hover flex items-start gap-4 p-4"
                >
                  <div className="w-12 h-12 bg-stone-100 rounded-xl flex items-center justify-center flex-shrink-0 overflow-hidden">
                    {order.restaurant.logoImage ? (
                      <img src={order.restaurant.logoImage} alt="" className="w-full h-full object-cover" />
                    ) : (
                      <Store className="w-5 h-5 text-stone-300" />
                    )}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2 mb-1">
                      <div>
                        <p className="text-sm font-semibold text-stone-900">{order.restaurant.name}</p>
                        <p className="text-xs text-muted">{order.orderNumber} · {formatDate(order.createdAt)}</p>
                      </div>
                      <div className="flex items-center gap-2 flex-shrink-0">
                        <span className={cn('badge text-[10px]', ORDER_STATUS_COLORS[order.status])}>
                          {order.status.replace(/_/g, ' ')}
                        </span>
                        <ChevronRight className="w-4 h-4 text-stone-300" />
                      </div>
                    </div>

                    <p className="text-xs text-muted line-clamp-1 mb-2">
                      {order.items.map((i: any) => `${i.quantity}× ${i.name}`).join(', ')}
                      {order.items.length === 3 && '…'}
                    </p>

                    <div className="flex items-center justify-between">
                      <span className="text-sm font-bold text-stone-900">{formatPrice(order.total)}</span>
                      {order.status === 'COMPLETED' && (
                        <span className="flex items-center gap-1 text-xs text-primary">
                          <RotateCcw className="w-3 h-3" /> Reorder
                        </span>
                      )}
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </main>
      <Footer />
      <MobileBottomNav />
    </>
  );
}
