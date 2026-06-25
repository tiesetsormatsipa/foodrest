'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Search, MapPin, ChevronDown } from 'lucide-react';
import { useUIStore } from '@/store/uiStore';
import { cn } from '@/lib/utils';
type Category = { id: string; name: string; slug: string; icon?: string | null };

const FLOATING_TAGS = [
  'Kota', 'Sphatlo', 'Bunny Chow', 'Boerewors', 'Pap & Wors', 'Vetkoek',
  'Braaivleis', 'Chakalaka', 'Malva Pudding', 'Koeksisters', 'Bobotie',
  'Biryani', 'Gatsby', 'Steers', 'Chakalaka', 'Peri-Peri Chicken',
  'Umngqusho', 'Mogodu', 'Smiley', 'Skopo',
];

const HERO_STATS = [
  { value: '200+', label: 'Local Businesses' },
  { value: '50K+', label: 'Happy Customers' },
  { value: '9', label: 'Provinces Served' },
];

interface HeroProps {
  categories: Category[];
}

export function Hero({ categories }: HeroProps) {
  const router = useRouter();
  const { location, locationDenied, setLocation, setLocationDenied } = useUIStore();
  const [search, setSearch] = useState('');
  const [isLocating, setIsLocating] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => { setMounted(true); }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (search.trim()) params.set('q', search.trim());
    if (location) { params.set('lat', String(location.lat)); params.set('lng', String(location.lng)); }
    router.push(`/restaurants?${params.toString()}`);
  };

  const requestLocation = () => {
    if (!navigator.geolocation) { setLocationDenied(true); return; }
    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude: lat, longitude: lng } = pos.coords;
        setLocation({ lat, lng, city: 'Your location' });
        setIsLocating(false);
      },
      () => { setLocationDenied(true); setIsLocating(false); },
      { timeout: 8000, maximumAge: 300000 }
    );
  };

  return (
    <section className="relative min-h-[92vh] md:min-h-[80vh] bg-hero-gradient flex flex-col items-center justify-center overflow-hidden pt-16">
      {/* Floating food tags (decorative, aria-hidden) */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none" aria-hidden="true">
        {mounted && FLOATING_TAGS.map((tag, i) => {
          const top = 8 + (i * 17 % 76);
          const left = 3 + (i * 23 % 90);
          const duration = 7 + (i % 5);
          const delay = i * 0.4;
          return (
            <span
              key={tag + i}
              className="absolute font-display font-semibold text-white select-none whitespace-nowrap hero-tag"
              style={{
                top: `${top}%`,
                left: `${left}%`,
                fontSize: `${11 + (i % 4) * 2}px`,
                '--duration': `${duration}s`,
                '--delay': `${delay}s`,
              } as React.CSSProperties}
            >
              {tag}
            </span>
          );
        })}
      </div>

      {/* Gradient overlays */}
      <div className="absolute inset-0 bg-gradient-to-b from-transparent via-dark/20 to-dark/60" aria-hidden="true" />
      <div className="absolute inset-0 bg-gradient-to-r from-dark/40 via-transparent to-dark/40" aria-hidden="true" />

      {/* Content */}
      <div className="relative z-10 section-container text-center px-4">
        {/* Eyebrow */}
        <div className="inline-flex items-center gap-2 bg-white/10 backdrop-blur-sm rounded-full px-4 py-1.5 mb-6 border border-white/20">
          <span className="text-xs font-semibold text-white/90 uppercase tracking-widest">South Africa's Local Food Marketplace</span>
        </div>

        {/* Headline */}
        <h1 className="font-display font-extrabold text-4xl sm:text-5xl md:text-6xl lg:text-7xl text-white leading-tight mb-4 max-w-4xl mx-auto">
          Local Food,{' '}
          <span className="relative">
            <span className="text-gradient bg-gradient-to-r from-amber-400 to-primary-400 bg-clip-text text-transparent">
              Found Fast
            </span>
          </span>
        </h1>

        <p className="text-white/75 text-base md:text-lg max-w-2xl mx-auto mb-10 leading-relaxed">
          From kotas in Soweto to Cape Malay curries in Bo-Kaap — order from real local food businesses, get bulk quotations for events, and support your community.
        </p>

        {/* Search bar */}
        <form
          onSubmit={handleSearch}
          className="max-w-2xl mx-auto"
          role="search"
          aria-label="Search restaurants and food"
        >
          <div className="flex gap-2 bg-white rounded-2xl p-2 shadow-card-lg">
            {/* Location button */}
            <button
              type="button"
              onClick={requestLocation}
              disabled={isLocating}
              className={cn(
                'flex items-center gap-2 px-3 py-2 rounded-xl text-sm font-medium transition-colors flex-shrink-0 whitespace-nowrap',
                location
                  ? 'bg-primary-50 text-primary'
                  : 'text-muted hover:bg-stone-100 hover:text-stone-700'
              )}
              aria-label="Set location"
            >
              <MapPin className="w-4 h-4 flex-shrink-0" />
              <span className="hidden xs:block truncate max-w-[100px]">
                {isLocating ? 'Locating…' : location?.suburb || location?.city || 'Location'}
              </span>
              <ChevronDown className="w-3.5 h-3.5 opacity-60 hidden xs:block" />
            </button>

            <div className="w-px bg-stone-200 self-stretch my-1 flex-shrink-0" />

            {/* Search input */}
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search restaurants, kota, braai, bunny chow…"
              className="flex-1 bg-transparent text-stone-900 placeholder-stone-400 text-sm outline-none min-w-0 py-2 px-2"
              aria-label="Search query"
            />

            <button
              type="submit"
              className="flex-shrink-0 bg-primary hover:bg-primary-600 text-white px-5 py-2.5 rounded-xl font-semibold text-sm transition-colors flex items-center gap-2"
            >
              <Search className="w-4 h-4" />
              <span className="hidden sm:inline">Search</span>
            </button>
          </div>
        </form>

        {/* Quick filter pills */}
        <div className="flex flex-wrap justify-center gap-2 mt-5">
          {['Open Now', 'Delivery', 'Pickup', 'Top Rated', 'Bulk Orders'].map((filter) => (
            <button
              key={filter}
              onClick={() => router.push(`/restaurants?filter=${filter.toLowerCase().replace(' ', '_')}`)}
              className="px-4 py-1.5 bg-white/15 hover:bg-white/25 backdrop-blur-sm rounded-full text-white text-xs font-medium border border-white/25 transition-colors"
            >
              {filter}
            </button>
          ))}
        </div>

        {/* Location denial prompt */}
        {locationDenied && (
          <p className="text-white/60 text-xs mt-4">
            Location access denied. <button onClick={() => setLocationDenied(false)} className="underline">Dismiss</button> or search by city in the bar above.
          </p>
        )}

        {/* Stats */}
        <div className="flex items-center justify-center gap-8 md:gap-16 mt-12 pt-12 border-t border-white/15">
          {HERO_STATS.map((stat) => (
            <div key={stat.label} className="text-center">
              <p className="font-display font-extrabold text-2xl md:text-3xl text-white">{stat.value}</p>
              <p className="text-xs text-white/55 mt-0.5">{stat.label}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Bottom wave */}
      <div className="absolute bottom-0 left-0 right-0" aria-hidden="true">
        <svg viewBox="0 0 1440 60" preserveAspectRatio="none" className="w-full h-12 fill-surface">
          <path d="M0,60 C360,0 1080,0 1440,60 L1440,60 L0,60 Z" />
        </svg>
      </div>
    </section>
  );
}
