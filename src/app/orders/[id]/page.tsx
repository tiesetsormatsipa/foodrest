import { notFound } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { getSession } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { MobileBottomNav } from '@/components/layout/MobileBottomNav';
import { formatPrice, formatDate, formatTime, ORDER_STATUS_COLORS } from '@/lib/utils';
import { Package, MapPin, Clock, CheckCircle, Truck, ChefHat, Phone, Store, ArrowLeft } from 'lucide-react';
import { cn } from '@/lib/utils';

interface PageProps { params: { id: string }; searchParams: { payment?: string } }

const ORDER_TIMELINE = [
  { status: 'PENDING',          label: 'Order Placed',        icon: Package    },
  { status: 'CONFIRMED',        label: 'Confirmed',           icon: CheckCircle },
  { status: 'PREPARING',        label: 'Being Prepared',      icon: ChefHat    },
  { status: 'READY',            label: 'Ready',               icon: CheckCircle },
  { status: 'OUT_FOR_DELIVERY', label: 'Out for Delivery',    icon: Truck      },
  { status: 'COMPLETED',        label: 'Delivered',           icon: CheckCircle },
];

const STATUS_ORDER = ['PENDING', 'CONFIRMED', 'PREPARING', 'READY', 'OUT_FOR_DELIVERY', 'COMPLETED'];

async function getOrder(id: string, userId: string) {
  return prisma.order.findFirst({
    where: { id, customerId: userId },
    include: {
      restaurant: { select: { id: true, name: true, slug: true, logoImage: true, phone: true, address: true, suburb: true, city: true } },
      items: true,
      payment: true,
    },
  });
}

export default async function OrderDetailPage({ params, searchParams }: PageProps) {
  const session = await getSession();
  if (!session?.user) notFound();

  const order = await getOrder(params.id, session.user.id);
  if (!order) notFound();

  const currentStatusIndex = STATUS_ORDER.indexOf(order.status);
  const isTerminal = ['COMPLETED', 'CANCELED', 'REJECTED', 'REFUNDED'].includes(order.status);
  const paymentSuccess = searchParams.payment === 'success';

  return (
    <>
      <Navbar />
      <main className="min-h-screen bg-stone-50 py-6 pb-24 md:pb-8">
        <div className="section-container max-w-3xl">
          {/* Back link */}
          <Link href="/orders" className="inline-flex items-center gap-2 text-sm text-muted hover:text-stone-900 transition-colors mb-6">
            <ArrowLeft className="w-4 h-4" /> Back to orders
          </Link>

          {/* Payment success banner */}
          {paymentSuccess && (
            <div className="bg-green-50 border border-green-200 rounded-2xl p-4 mb-5 flex items-start gap-3">
              <CheckCircle className="w-5 h-5 text-green-500 flex-shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-green-800">Payment Successful!</p>
                <p className="text-sm text-green-700">Your order has been placed and the restaurant has been notified.</p>
              </div>
            </div>
          )}

          {/* Order header */}
          <div className="card p-5 mb-4">
            <div className="flex items-start justify-between gap-4 mb-4">
              <div>
                <p className="text-xs text-muted">Order number</p>
                <h1 className="font-display font-bold text-xl text-stone-900">{order.orderNumber}</h1>
                <p className="text-xs text-muted mt-1">{formatDate(order.createdAt)}</p>
              </div>
              <span className={cn('badge text-xs', ORDER_STATUS_COLORS[order.status])}>
                {order.status.replace(/_/g, ' ')}
              </span>
            </div>

            {/* Restaurant info */}
            <div className="flex items-center gap-3 p-3 bg-stone-50 rounded-xl">
              {order.restaurant.logoImage ? (
                <div className="relative w-10 h-10 rounded-xl overflow-hidden flex-shrink-0">
                  <Image src={order.restaurant.logoImage} alt={order.restaurant.name} fill className="object-cover" />
                </div>
              ) : (
                <div className="w-10 h-10 bg-primary-100 rounded-xl flex items-center justify-center flex-shrink-0">
                  <Store className="w-5 h-5 text-primary" />
                </div>
              )}
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-stone-900">{order.restaurant.name}</p>
                {order.restaurant.address && (
                  <p className="text-xs text-muted truncate">
                    {order.restaurant.address}{order.restaurant.suburb ? `, ${order.restaurant.suburb}` : ''}
                  </p>
                )}
              </div>
              {order.restaurant.phone && (
                <a href={`tel:${order.restaurant.phone}`} className="p-2 rounded-lg border border-border hover:bg-stone-100 text-muted hover:text-stone-700 transition-colors">
                  <Phone className="w-4 h-4" />
                </a>
              )}
            </div>
          </div>

          {/* Order timeline */}
          {!isTerminal && (
            <div className="card p-5 mb-4">
              <h2 className="font-semibold text-stone-900 mb-4">Order Progress</h2>
              <div className="relative">
                {/* Progress line */}
                <div className="absolute left-4 top-5 bottom-5 w-0.5 bg-stone-200" />
                <div
                  className="absolute left-4 top-5 w-0.5 bg-primary transition-all duration-500"
                  style={{ height: `${(currentStatusIndex / (STATUS_ORDER.length - 1)) * 100}%` }}
                />

                <ol className="space-y-5 relative">
                  {ORDER_TIMELINE.map((step, index) => {
                    const stepIndex = STATUS_ORDER.indexOf(step.status);
                    const isDone = currentStatusIndex >= stepIndex;
                    const isCurrent = currentStatusIndex === stepIndex;
                    const Icon = step.icon;
                    return (
                      <li key={step.status} className="flex items-center gap-4">
                        <div className={cn(
                          'w-8 h-8 rounded-full flex items-center justify-center z-10 transition-all duration-300 flex-shrink-0',
                          isDone ? 'bg-primary text-white shadow-sm' : 'bg-white border-2 border-stone-200 text-stone-300'
                        )}>
                          <Icon className="w-4 h-4" />
                        </div>
                        <div className="flex-1">
                          <p className={cn('text-sm font-medium', isDone ? 'text-stone-900' : 'text-stone-400')}>
                            {step.label}
                          </p>
                          {isCurrent && <p className="text-xs text-primary animate-pulse-soft">In progress…</p>}
                        </div>
                      </li>
                    );
                  })}
                </ol>
              </div>
            </div>
          )}

          {/* Delivery / pickup info */}
          <div className="card p-5 mb-4">
            <h2 className="font-semibold text-stone-900 mb-3 flex items-center gap-2">
              {order.serviceType === 'DELIVERY' ? <Truck className="w-4 h-4 text-primary" /> : <ShoppingBag className="w-4 h-4 text-primary" />}
              {order.serviceType === 'DELIVERY' ? 'Delivery Details' : 'Pickup Details'}
            </h2>
            {order.serviceType === 'DELIVERY' ? (
              <div className="text-sm text-stone-600 space-y-1">
                <p className="flex items-start gap-2"><MapPin className="w-4 h-4 text-muted flex-shrink-0 mt-0.5" />{order.deliveryAddress}{order.deliverySuburb ? `, ${order.deliverySuburb}` : ''}{order.deliveryCity ? `, ${order.deliveryCity}` : ''}</p>
                {order.deliveryNotes && <p className="text-xs text-muted ml-6">{order.deliveryNotes}</p>}
              </div>
            ) : (
              <p className="text-sm text-stone-600 flex items-start gap-2">
                <MapPin className="w-4 h-4 text-muted flex-shrink-0 mt-0.5" />
                Collect from {order.restaurant.address}{order.restaurant.suburb ? `, ${order.restaurant.suburb}` : ''}
              </p>
            )}
            {order.notes && <p className="text-xs text-muted mt-2 italic">"{order.notes}"</p>}
          </div>

          {/* Order items */}
          <div className="card p-5 mb-4">
            <h2 className="font-semibold text-stone-900 mb-4">Items Ordered</h2>
            <ul className="space-y-3">
              {order.items.map((item: any) => (
                <li key={item.id} className="flex items-start justify-between gap-3 text-sm">
                  <div className="flex-1">
                    <p className="font-medium text-stone-900">{item.quantity}× {item.name}</p>
                    {item.variants && Object.keys(item.variants as object).length > 0 && (
                      <p className="text-xs text-muted">{JSON.stringify(item.variants)}</p>
                    )}
                    {item.notes && <p className="text-xs text-muted italic">"{item.notes}"</p>}
                  </div>
                  <span className="font-semibold text-stone-900 flex-shrink-0">{formatPrice(item.subtotal)}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Payment summary */}
          <div className="card p-5 mb-4">
            <h2 className="font-semibold text-stone-900 mb-4">Payment Summary</h2>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between text-stone-600"><span>Subtotal</span><span>{formatPrice(order.subtotal)}</span></div>
              {order.deliveryFee > 0 && <div className="flex justify-between text-stone-600"><span>Delivery fee</span><span>{formatPrice(order.deliveryFee)}</span></div>}
              {order.serviceFee > 0 && <div className="flex justify-between text-stone-600"><span>Service fee</span><span>{formatPrice(order.serviceFee)}</span></div>}
              {order.discountAmount > 0 && <div className="flex justify-between text-green-600"><span>Discount</span><span>−{formatPrice(order.discountAmount)}</span></div>}
              <div className="flex justify-between font-bold text-stone-900 text-base border-t border-border pt-2">
                <span>Total</span>
                <span className="text-primary">{formatPrice(order.total)}</span>
              </div>
            </div>
            {order.payment && (
              <div className="mt-3 pt-3 border-t border-border text-xs text-muted">
                Payment via {order.payment.provider?.toUpperCase() || 'test'} · Ref: {order.payment.providerRef || 'N/A'}
              </div>
            )}
          </div>

          {/* Actions */}
          <div className="flex gap-3">
            <Link href="/restaurants" className="btn btn-secondary btn-md flex-1 justify-center">Order Again</Link>
            {['PENDING'].includes(order.status) && (
              <button className="btn btn-danger btn-md flex-1" onClick={async () => {
                await fetch(`/api/orders/${order.id}`, { method: 'PATCH', body: JSON.stringify({ status: 'CANCELED' }), headers: { 'Content-Type': 'application/json' } });
                window.location.reload();
              }}>
                Cancel Order
              </button>
            )}
          </div>
        </div>
      </main>
      <Footer />
      <MobileBottomNav />
    </>
  );
}

function ShoppingBag({ className }: { className?: string }) {
  return <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" /></svg>;
}
