'use client';

import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import dynamic from 'next/dynamic';
import { useOrderTracking } from '@/hooks/useSocket';
import { formatDate, ORDER_STATUS_COLORS, cn } from '@/lib/utils';
import { Phone, CheckCircle, Package, ChefHat, Truck, MapPin, Star, Loader2 } from 'lucide-react';
import Link from 'next/link';
import { Navbar } from '@/components/layout/Navbar';

const LiveMap = dynamic(() => import('@/components/tracking/LiveTrackingMap'), { ssr: false, loading: () => <div className="h-64 bg-stone-100 animate-pulse" /> });

const STATUS_STEPS = [
  { status: 'CONFIRMED',        icon: CheckCircle, label: 'Order Confirmed',    color: 'text-blue-500'   },
  { status: 'PREPARING',        icon: ChefHat,     label: 'Being Prepared',     color: 'text-indigo-500' },
  { status: 'READY',            icon: Package,     label: 'Ready for Pickup',   color: 'text-amber-500'  },
  { status: 'OUT_FOR_DELIVERY', icon: Truck,       label: 'Out for Delivery',   color: 'text-cyan-500'   },
  { status: 'COMPLETED',        icon: CheckCircle, label: 'Delivered!',         color: 'text-green-500'  },
];

const ORDER_IDX: Record<string, number> = {
  CONFIRMED: 0, PREPARING: 1, READY: 2, OUT_FOR_DELIVERY: 3, COMPLETED: 4,
};

export default function LiveOrderTrackingPage() {
  const { id: orderId } = useParams<{ id: string }>();
  const [order, setOrder] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [ratingSubmitted, setRatingSubmitted] = useState(false);
  const [driverRating, setDriverRating] = useState(0);

  const { status: liveStatus, driverLocation, driverAssigned, lastMessage } = useOrderTracking(orderId);

  useEffect(() => {
    fetch(`/api/orders/${orderId}`)
      .then(r => r.json())
      .then(json => { if (json.success) setOrder(json.data); })
      .finally(() => setLoading(false));
  }, [orderId]);

  const currentStatus = liveStatus || order?.status || 'PENDING';
  const currentStepIdx = ORDER_IDX[currentStatus] ?? -1;

  const submitDriverRating = async () => {
    if (!driverRating || !order?.delivery?.driverId) return;
    await fetch('/api/driver/rate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ driverId: order.delivery.driverId, orderId, rating: driverRating }),
    });
    setRatingSubmitted(true);
  };

  if (loading) {
    return (
      <>
        <Navbar />
        <div className="min-h-screen flex items-center justify-center">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      </>
    );
  }

  return (
    <>
      <Navbar />
      <main className="min-h-screen bg-stone-50">
        {/* Full-bleed map */}
        <div className="h-64 md:h-96 relative">
          <LiveMap
            driverLocation={driverLocation}
            restaurantLocation={order?.restaurant?.latitude ? {
              lat: order.restaurant.latitude, lng: order.restaurant.longitude
            } : null}
            customerAddress={order?.deliveryAddress}
            restaurantName={order?.restaurant?.name}
          />

          {/* Status pill on map */}
          <div className="absolute bottom-4 left-4 right-4 flex justify-center">
            <div className={cn('px-4 py-2 rounded-full text-sm font-semibold shadow-lg backdrop-blur-sm', ORDER_STATUS_COLORS[currentStatus] || 'bg-white text-stone-700')}>
              {currentStatus.replace(/_/g, ' ')}
            </div>
          </div>
        </div>

        <div className="section-container max-w-xl py-6 space-y-4">
          {/* Live message */}
          {lastMessage && (
            <div className="bg-primary-50 border border-primary/20 rounded-2xl p-4 flex items-start gap-3 animate-slide-up">
              <div className="w-2 h-2 bg-primary rounded-full mt-2 flex-shrink-0 animate-pulse" />
              <p className="text-sm text-primary font-medium">{lastMessage}</p>
            </div>
          )}

          {/* Driver assigned */}
          {(driverAssigned || order?.delivery?.driver) && (
            <div className="card p-4 flex items-center gap-4">
              <div className="w-12 h-12 bg-stone-100 rounded-full flex items-center justify-center text-2xl flex-shrink-0">🏍️</div>
              <div className="flex-1">
                <p className="font-semibold text-stone-900">
                  {order?.delivery?.driver?.user?.name || 'Your Driver'}
                </p>
                <div className="flex items-center gap-2 text-sm text-muted">
                  {order?.delivery?.driver?.avgRating > 0 && (
                    <span className="flex items-center gap-1"><Star className="w-3.5 h-3.5 text-gold fill-gold" /> {order.delivery.driver.avgRating.toFixed(1)}</span>
                  )}
                  <span>{order?.delivery?.driver?.vehicleType?.toLowerCase()}</span>
                </div>
              </div>
              {order?.delivery?.driver?.user?.phone && (
                <a href={`tel:${order.delivery.driver.user.phone}`} className="p-2.5 rounded-xl bg-primary text-white hover:bg-primary-600 transition-colors">
                  <Phone className="w-4 h-4" />
                </a>
              )}
            </div>
          )}

          {/* Progress timeline */}
          <div className="card p-5">
            <h2 className="font-semibold text-stone-900 mb-4">Order Progress</h2>
            <div className="relative">
              <div className="absolute left-4 top-5 bottom-5 w-0.5 bg-stone-100" />
              <div
                className="absolute left-4 top-5 w-0.5 bg-primary transition-all duration-700"
                style={{ height: `${Math.max(0, currentStepIdx / (STATUS_STEPS.length - 1)) * 100}%` }}
              />
              <ol className="space-y-5 relative">
                {STATUS_STEPS.map((step, i) => {
                  const isDone = currentStepIdx >= i;
                  const isCurrent = currentStepIdx === i;
                  const Icon = step.icon;
                  return (
                    <li key={step.status} className="flex items-center gap-4">
                      <div className={cn(
                        'w-8 h-8 rounded-full flex items-center justify-center z-10 flex-shrink-0 transition-all',
                        isDone ? 'bg-primary text-white shadow-sm' : 'bg-white border-2 border-stone-200 text-stone-300'
                      )}>
                        <Icon className="w-4 h-4" />
                      </div>
                      <div>
                        <p className={cn('text-sm font-medium', isDone ? 'text-stone-900' : 'text-stone-400')}>{step.label}</p>
                        {isCurrent && <p className="text-xs text-primary animate-pulse-soft">In progress…</p>}
                      </div>
                    </li>
                  );
                })}
              </ol>
            </div>
          </div>

          {/* Order summary */}
          {order && (
            <div className="card p-5">
              <h2 className="font-semibold text-stone-900 mb-3">Order Summary</h2>
              <div className="flex items-center gap-3 mb-3">
                {order.restaurant?.logoImage && <img src={order.restaurant.logoImage} alt="" className="w-10 h-10 rounded-xl object-cover" />}
                <div>
                  <p className="font-medium text-stone-900">{order.restaurant?.name}</p>
                  <p className="text-xs text-muted">{order.orderNumber}</p>
                </div>
              </div>
              {order.deliveryAddress && (
                <p className="text-sm text-muted flex items-start gap-2">
                  <MapPin className="w-4 h-4 flex-shrink-0 mt-0.5 text-primary" />
                  {order.deliveryAddress}{order.deliveryCity ? `, ${order.deliveryCity}` : ''}
                </p>
              )}
            </div>
          )}

          {/* Rate driver (after delivery) */}
          {currentStatus === 'COMPLETED' && order?.delivery?.driverId && !ratingSubmitted && (
            <div className="card p-5">
              <h2 className="font-semibold text-stone-900 mb-3">Rate Your Driver</h2>
              <div className="flex items-center gap-2 mb-4">
                {[1, 2, 3, 4, 5].map(star => (
                  <button
                    key={star}
                    onClick={() => setDriverRating(star)}
                    className={cn('text-3xl transition-transform hover:scale-110', star <= driverRating ? 'text-gold' : 'text-stone-200')}
                  >
                    ★
                  </button>
                ))}
              </div>
              <button
                onClick={submitDriverRating}
                disabled={!driverRating}
                className="btn btn-primary btn-md w-full"
              >
                Submit Rating
              </button>
            </div>
          )}

          {ratingSubmitted && (
            <div className="bg-green-50 border border-green-200 rounded-2xl p-4 text-center">
              <p className="font-semibold text-green-800">Thanks for rating your driver! ⭐</p>
            </div>
          )}
        </div>
      </main>
    </>
  );
}
