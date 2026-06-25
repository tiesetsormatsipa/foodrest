'use client';

import Link from 'next/link';
import Image from 'next/image';
import { MapPin, Clock, Star, Truck, ShoppingBag, BadgeCheck, Flame } from 'lucide-react';
// Types resolved after prisma generate
type Category = { id: string; name: string; slug: string; icon?: string | null; color?: string | null };
type Restaurant = any;
import { cn, formatPrice, formatDistance } from '@/lib/utils';
import { useUIStore } from '@/store/uiStore';
import { computeOpenStatus } from '@/lib/restaurant-hours';

// ===== Category Grid =====

interface CategoryGridProps {
  categories: Category[];
}

export function CategoryGrid({ categories }: CategoryGridProps) {
  return (
    <div className="grid grid-cols-5 sm:grid-cols-5 md:grid-cols-10 gap-3">
      {categories.map((cat) => (
        <Link
          key={cat.id}
          href={`/restaurants?category=${cat.slug}`}
          className="group flex flex-col items-center gap-2"
        >
          <div
            className="w-14 h-14 md:w-16 md:h-16 rounded-2xl flex items-center justify-center text-2xl md:text-3xl shadow-sm transition-all duration-200 group-hover:scale-110 group-hover:shadow-md"
            style={{ backgroundColor: cat.color ? `${cat.color}18` : '#F9F7F5', borderColor: cat.color ? `${cat.color}30` : '#E7E3E0', border: '1px solid' }}
          >
            {cat.icon || '🍽️'}
          </div>
          <span className="text-[11px] font-medium text-stone-600 text-center leading-tight group-hover:text-primary transition-colors line-clamp-2">
            {cat.name.split(' ')[0]}
          </span>
        </Link>
      ))}
    </div>
  );
}

// ===== Restaurant Section =====

type RestaurantWithCategory = Restaurant & {
  category?: Category | null;
  _count?: { reviews: number };
};

export function RestaurantSection({ restaurants }: { restaurants: RestaurantWithCategory[] }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
      {restaurants.map((r) => <RestaurantCard key={r.id} restaurant={r} />)}
    </div>
  );
}

// ===== Restaurant Card =====

export function RestaurantCard({ restaurant: r }: { restaurant: RestaurantWithCategory }) {
  const { location } = useUIStore();

  const distance = location && r.latitude && r.longitude
    ? (() => {
        const R = 6371;
        const dLat = (r.latitude - location.lat) * Math.PI / 180;
        const dLon = (r.longitude - location.lng) * Math.PI / 180;
        const a = Math.sin(dLat/2) * Math.sin(dLat/2) + Math.cos(location.lat * Math.PI/180) * Math.cos(r.latitude * Math.PI/180) * Math.sin(dLon/2) * Math.sin(dLon/2);
        return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
      })()
    : null;

  // When the restaurant's hours were included in the query, show an accurate,
  // hours-aware status ("Opens at 09:00") instead of just the raw manual toggle.
  const openStatus = Array.isArray(r.hours)
    ? computeOpenStatus({ isOpen: r.isOpen, isAcceptingOrders: r.isAcceptingOrders ?? true, hours: r.hours })
    : { isOpen: r.isOpen, label: r.isOpen ? 'Open' : 'Closed' };

  return (
    <Link
      href={`/restaurants/${r.slug}`}
      className="card-hover group flex flex-col"
      aria-label={`${r.name} — ${r.category?.name || ''}`}
    >
      {/* Image */}
      <div className="relative overflow-hidden aspect-[16/10] bg-stone-100 flex-shrink-0">
        {r.coverImage ? (
          <Image
            src={r.coverImage}
            alt={r.name}
            fill
            className="object-cover transition-transform duration-500 group-hover:scale-105"
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
          />
        ) : (
          <div className="absolute inset-0 bg-gradient-to-br from-primary-100 to-primary-200 flex items-center justify-center">
            <span className="text-4xl opacity-30">🍽️</span>
          </div>
        )}

        {/* Overlay gradient */}
        <div className="absolute inset-0 bg-card-gradient" />

        {/* Badges */}
        <div className="absolute top-3 left-3 flex gap-1.5">
          {r.isFeatured && (
            <span className="badge bg-gold/90 text-dark backdrop-blur-sm text-[10px]">
              <Flame className="w-2.5 h-2.5" /> Featured
            </span>
          )}
          {r.isVerified && (
            <span className="badge bg-white/90 text-stone-700 backdrop-blur-sm text-[10px]">
              <BadgeCheck className="w-2.5 h-2.5 text-primary" /> Verified
            </span>
          )}
        </div>

        {/* Open/Closed */}
        <div className="absolute top-3 right-3">
          <span className={cn('badge text-[10px] backdrop-blur-sm', openStatus.isOpen ? 'status-open' : 'status-closed')}>
            {openStatus.label}
          </span>
        </div>

        {/* Restaurant info overlay */}
        <div className="absolute bottom-0 left-0 right-0 p-3 text-white">
          {r.avgRating > 0 && (
            <div className="flex items-center gap-1 mb-1">
              <Star className="w-3.5 h-3.5 fill-gold text-gold" />
              <span className="text-xs font-bold">{r.avgRating.toFixed(1)}</span>
              {r._count?.reviews != null && (
                <span className="text-[10px] text-white/60">({r._count.reviews})</span>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Content */}
      <div className="p-3.5 flex-1 flex flex-col">
        <div className="flex items-start justify-between gap-2 mb-1">
          <h3 className="font-display font-semibold text-stone-900 text-sm leading-tight line-clamp-1 group-hover:text-primary transition-colors">
            {r.name}
          </h3>
        </div>

        {r.tagline && (
          <p className="text-xs text-muted line-clamp-1 mb-2">{r.tagline}</p>
        )}

        {/* Meta row */}
        <div className="flex items-center gap-3 text-xs text-muted mt-auto pt-2 border-t border-stone-100">
          {distance != null && (
            <span className="flex items-center gap-1">
              <MapPin className="w-3 h-3" />
              {distance < 1 ? `${Math.round(distance * 1000)}m` : `${distance.toFixed(1)}km`}
            </span>
          )}
          {r.avgPrepTime > 0 && (
            <span className="flex items-center gap-1">
              <Clock className="w-3 h-3" />
              {r.avgPrepTime}min
            </span>
          )}
          {r.deliveryEnabled && (
            <span className="flex items-center gap-1">
              <Truck className="w-3 h-3" />
              {r.deliveryFee > 0 ? formatPrice(r.deliveryFee) : 'Free delivery'}
            </span>
          )}
          {!r.deliveryEnabled && r.pickupEnabled && (
            <span className="flex items-center gap-1">
              <ShoppingBag className="w-3 h-3" />
              Pickup only
            </span>
          )}
        </div>

        {/* Category tag */}
        {r.category && (
          <div className="mt-2">
            <span
              className="inline-block text-[10px] font-medium px-2 py-0.5 rounded-full"
              style={{
                backgroundColor: r.category.color ? `${r.category.color}18` : '#F9F7F5',
                color: r.category.color || '#78716C',
              }}
            >
              {r.category.icon} {r.category.name}
            </span>
          </div>
        )}
      </div>
    </Link>
  );
}
