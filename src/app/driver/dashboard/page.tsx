'use client';

import { useState, useEffect, useCallback } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import dynamic from 'next/dynamic';
import { MapPin, DollarSign, Package, Star, Clock, Wifi, WifiOff, CheckCircle, X, Loader2, Bell, ChevronRight } from 'lucide-react';
import { useDriverDeliveries } from '@/hooks/useSocket';
import { Toggle } from '@/components/ui/index';
import { toast } from '@/store/uiStore';
import { formatPrice, formatDate, cn } from '@/lib/utils';

// Dynamically import map to avoid SSR issues
const DriverLiveMap = dynamic(() => import('@/components/driver/DriverLiveMap'), { ssr: false, loading: () => <div className="h-64 bg-stone-100 rounded-2xl animate-pulse" /> });

export default function DriverDashboardPage() {
  const { data: session } = useSession();
  const router = useRouter();
  const [driver, setDriver] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [isOnline, setIsOnline] = useState(false);
  const [togglingOnline, setTogglingOnline] = useState(false);
  const [recentDeliveries, setRecentDeliveries] = useState<any[]>([]);
  const [currentDelivery, setCurrentDelivery] = useState<any>(null);
  const [currentLocation, setCurrentLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [acceptingDelivery, setAcceptingDelivery] = useState(false);

  const { availableDelivery, sendLocation, acceptDelivery, rejectDelivery } = useDriverDeliveries(
    driver?.id || null,
    driver?.currentCity || null
  );

  // Load driver profile
  useEffect(() => {
    fetch('/api/driver')
      .then(r => r.json())
      .then(json => {
        if (json.success) {
          setDriver(json.data);
          setIsOnline(json.data.isOnline);
          setCurrentDelivery(json.data.currentDelivery || null);
        } else if (json.redirect === 'onboarding') {
          router.push('/driver/onboarding');
        }
      })
      .catch(() => toast.error('Failed to load profile'))
      .finally(() => setLoading(false));

    // Load recent deliveries
    fetch('/api/driver/deliveries?limit=5')
      .then(r => r.json())
      .then(json => { if (json.success) setRecentDeliveries(json.data); })
      .catch(() => {});
  }, [router]);

  // GPS location tracking when online
  useEffect(() => {
    if (!isOnline || !driver) return;
    if (!navigator.geolocation) return;

    const watchId = navigator.geolocation.watchPosition(
      (pos) => {
        const { latitude: lat, longitude: lng } = pos.coords;
        setCurrentLocation({ lat, lng });
        sendLocation(lat, lng, currentDelivery?.orderId);

        // Update location in DB every 15 seconds
        fetch('/api/driver/location', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ lat, lng }),
        }).catch(() => {});
      },
      (err) => console.warn('[Driver GPS]', err.message),
      { enableHighAccuracy: true, maximumAge: 10000, timeout: 15000 }
    );

    return () => navigator.geolocation.clearWatch(watchId);
  }, [isOnline, driver, currentDelivery, sendLocation]);

  const handleToggleOnline = async (value: boolean) => {
    setTogglingOnline(true);
    try {
      const res = await fetch('/api/driver/status', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isOnline: value, status: value ? 'AVAILABLE' : 'OFFLINE' }),
      });
      const json = await res.json();
      if (!json.success) throw new Error(json.error);
      setIsOnline(value);
      toast.success(value ? "You're online!" : "You're offline", value ? 'You\'ll now receive delivery requests.' : 'You won\'t receive new requests.');
    } catch (err: any) {
      toast.error('Failed to update status', err.message);
    } finally { setTogglingOnline(false); }
  };

  const handleAcceptDelivery = async (deliveryId: string, orderId: string) => {
    setAcceptingDelivery(true);
    try {
      const res = await fetch(`/api/driver/deliveries/${deliveryId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'accept' }),
      });
      const json = await res.json();
      if (!json.success) throw new Error(json.error);
      acceptDelivery(deliveryId, orderId);
      setCurrentDelivery(json.data);
      toast.success('Delivery accepted!', 'Head to the restaurant to pick up the order.');
    } catch (err: any) {
      toast.error('Could not accept', err.message);
    } finally { setAcceptingDelivery(false); }
  };

  const handleRejectDelivery = async (deliveryId: string) => {
    rejectDelivery(deliveryId); // optimistic local clear + socket notice
    try {
      await fetch(`/api/driver/deliveries/${deliveryId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'reject' }),
      });
    } catch {
      // Non-fatal — the delivery will simply remain broadcast to other drivers
    }
    toast.info('Delivery declined', 'You can accept the next available request.');
  };

  const handleUpdateDeliveryStatus = async (deliveryId: string, action: string) => {
    try {
      const res = await fetch(`/api/driver/deliveries/${deliveryId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action }),
      });
      const json = await res.json();
      if (!json.success) throw new Error(json.error);
      setCurrentDelivery(json.data);
      if (action === 'delivered') {
        toast.success('Delivery complete! 🎉', `You earned ${formatPrice(json.data.driverEarning)}`);
        setCurrentDelivery(null);
      }
    } catch (err: any) {
      toast.error('Update failed', err.message);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-dark flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-white" />
      </div>
    );
  }

  if (!driver) {
    return (
      <div className="min-h-screen bg-dark flex flex-col items-center justify-center text-white p-6 text-center">
        <div className="text-6xl mb-4">🏍️</div>
        <h1 className="font-display font-bold text-2xl mb-2">No Driver Profile Found</h1>
        <p className="text-white/60 mb-6">You haven't applied as a driver yet.</p>
        <button onClick={() => router.push('/driver/onboarding')} className="btn btn-primary btn-lg">Apply to Drive</button>
      </div>
    );
  }

  const isPending = driver.applicationStatus === 'PENDING' || driver.applicationStatus === 'UNDER_REVIEW';
  const isApproved = driver.applicationStatus === 'APPROVED';

  return (
    <div className="min-h-screen bg-dark text-white">
      {/* Header */}
      <header className="px-5 pt-12 pb-5">
        <div className="flex items-center justify-between mb-5">
          <div>
            <h1 className="font-display font-bold text-2xl">Driver Hub</h1>
            <p className="text-white/60 text-sm">Hi, {session?.user?.name?.split(' ')[0] || 'Driver'} 👋</p>
          </div>
          <div className="flex items-center gap-3">
            {isApproved && (
              <div className="flex items-center gap-2">
                {isOnline ? <Wifi className="w-4 h-4 text-green-400" /> : <WifiOff className="w-4 h-4 text-stone-500" />}
                <Toggle
                  checked={isOnline}
                  onChange={handleToggleOnline}
                  disabled={togglingOnline || !isApproved}
                />
              </div>
            )}
          </div>
        </div>

        {/* Status indicator */}
        <div className={cn('rounded-2xl p-4 mb-2', isOnline ? 'bg-green-900/40 border border-green-700' : 'bg-stone-800')}>
          <div className="flex items-center gap-3">
            <div className={cn('w-3 h-3 rounded-full flex-shrink-0', isOnline ? 'bg-green-400 animate-pulse' : 'bg-stone-500')} />
            <div>
              <p className="font-semibold text-sm">{isOnline ? 'Online — receiving requests' : 'Offline — not visible to orders'}</p>
              {isPending && <p className="text-xs text-amber-400 mt-0.5">⏳ Application under review — you'll be notified once approved</p>}
              {isApproved && !isOnline && <p className="text-xs text-stone-400 mt-0.5">Toggle online to start receiving delivery requests</p>}
            </div>
          </div>
        </div>
      </header>

      <div className="px-5 pb-10 space-y-5">
        {/* Stats */}
        <div className="grid grid-cols-3 gap-3">
          <StatBox icon={DollarSign} label="Today" value={formatPrice(0)} color="green" />
          <StatBox icon={Package} label="Deliveries" value={String(driver.totalDeliveries)} color="blue" />
          <StatBox icon={Star} label="Rating" value={driver.avgRating > 0 ? driver.avgRating.toFixed(1) : '—'} color="gold" />
        </div>

        {/* Live map */}
        {isApproved && (
          <div className="rounded-2xl overflow-hidden">
            <DriverLiveMap
              driverLocation={currentLocation}
              pickupLocation={currentDelivery?.restaurant ? { lat: currentDelivery.restaurant.latitude, lng: currentDelivery.restaurant.longitude } : null}
              dropoffLocation={currentDelivery?.dropoffLat ? { lat: currentDelivery.dropoffLat, lng: currentDelivery.dropoffLng } : null}
              restaurantName={currentDelivery?.restaurant?.name}
            />
          </div>
        )}

        {/* Incoming delivery request */}
        {availableDelivery && !currentDelivery && isOnline && (
          <div className="bg-primary rounded-2xl p-5 animate-slide-up">
            <div className="flex items-start justify-between mb-4">
              <div>
                <p className="font-display font-bold text-lg">New Delivery Request!</p>
                <p className="text-white/80 text-sm">{availableDelivery.restaurantName}</p>
              </div>
              <div className="text-right">
                <p className="font-bold text-xl">{formatPrice(availableDelivery.estimatedEarning)}</p>
                <p className="text-xs text-white/70">{availableDelivery.estimatedDistanceKm?.toFixed(1)}km</p>
              </div>
            </div>
            <div className="space-y-2 mb-4 text-sm text-white/80">
              <p>📍 Pick up: {availableDelivery.restaurantAddress}</p>
              <p>🏠 Deliver to: {availableDelivery.customerAddress}</p>
            </div>
            <div className="flex gap-3">
              <button
                onClick={() => handleRejectDelivery(availableDelivery.deliveryId)}
                className="flex-1 flex items-center justify-center gap-2 py-3 rounded-xl bg-white/15 hover:bg-white/25 font-semibold transition-colors"
              >
                <X className="w-5 h-5" /> Decline
              </button>
              <button
                onClick={() => handleAcceptDelivery(availableDelivery.deliveryId, availableDelivery.orderId)}
                disabled={acceptingDelivery}
                className="flex-1 flex items-center justify-center gap-2 py-3 rounded-xl bg-white text-primary font-bold hover:bg-primary-50 transition-colors"
              >
                {acceptingDelivery ? <Loader2 className="w-5 h-5 animate-spin" /> : <CheckCircle className="w-5 h-5" />}
                Accept
              </button>
            </div>
          </div>
        )}

        {/* Active delivery */}
        {currentDelivery && (
          <div className="bg-stone-800 rounded-2xl p-5">
            <p className="text-xs text-white/50 uppercase tracking-wide mb-2">Active Delivery</p>
            <div className="flex items-center justify-between mb-4">
              <div>
                <p className="font-semibold">{currentDelivery.order?.restaurant?.name || 'Restaurant'}</p>
                <p className="text-sm text-white/60">{currentDelivery.status?.replace(/_/g, ' ')}</p>
              </div>
              <span className="text-xl font-bold text-green-400">{formatPrice(currentDelivery.driverEarning || 0)}</span>
            </div>

            <div className="space-y-2">
              {currentDelivery.status === 'ASSIGNED' || currentDelivery.status === 'DRIVER_EN_ROUTE' ? (
                <button
                  onClick={() => handleUpdateDeliveryStatus(currentDelivery.id, 'picked_up')}
                  className="w-full py-3 rounded-xl bg-primary text-white font-bold hover:bg-primary-600 transition-colors"
                >
                  ✅ I've Picked Up the Order
                </button>
              ) : currentDelivery.status === 'PICKED_UP' ? (
                <button
                  onClick={() => handleUpdateDeliveryStatus(currentDelivery.id, 'delivered')}
                  className="w-full py-3 rounded-xl bg-green-600 text-white font-bold hover:bg-green-700 transition-colors"
                >
                  🏠 Order Delivered!
                </button>
              ) : null}
            </div>
          </div>
        )}

        {/* Recent deliveries */}
        {recentDeliveries.length > 0 && (
          <div>
            <div className="flex items-center justify-between mb-3">
              <p className="font-semibold text-white">Recent Deliveries</p>
              <button onClick={() => router.push('/driver/deliveries')} className="text-xs text-primary flex items-center gap-1">
                View all <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="space-y-2">
              {recentDeliveries.map((d: any) => (
                <div key={d.id} className="bg-stone-800 rounded-xl p-3 flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium">{d.order?.restaurant?.name || 'Order'}</p>
                    <p className="text-xs text-white/50">{d.createdAt ? formatDate(d.createdAt) : ''}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold text-green-400">{formatPrice(d.driverEarning || 0)}</p>
                    <p className="text-xs text-white/50">{d.distanceKm ? `${d.distanceKm.toFixed(1)}km` : ''}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Navigation */}
        <div className="grid grid-cols-3 gap-3">
          {[
            { href: '/driver/earnings', icon: DollarSign, label: 'Earnings' },
            { href: '/driver/deliveries', icon: Package, label: 'History' },
            { href: '/driver/profile', icon: Star, label: 'Profile' },
          ].map(({ href, icon: Icon, label }) => (
            <button key={href} onClick={() => router.push(href)} className="bg-stone-800 rounded-xl p-4 flex flex-col items-center gap-2 hover:bg-stone-700 transition-colors">
              <Icon className="w-5 h-5 text-primary" />
              <span className="text-xs text-white/70">{label}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

function StatBox({ icon: Icon, label, value, color }: { icon: any; label: string; value: string; color: string }) {
  const colors: Record<string, string> = { green: 'text-green-400', blue: 'text-blue-400', gold: 'text-gold' };
  return (
    <div className="bg-stone-800 rounded-2xl p-4 text-center">
      <Icon className={cn('w-5 h-5 mx-auto mb-1', colors[color])} />
      <p className="font-bold text-lg text-white">{value}</p>
      <p className="text-xs text-white/50">{label}</p>
    </div>
  );
}
