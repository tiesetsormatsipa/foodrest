import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, BadgeCheck, CalendarDays, Clock3, MapPin, Search, ShieldCheck, Store, Truck, Users } from 'lucide-react';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { MobileBottomNav } from '@/components/layout/MobileBottomNav';
import { AddressBar } from '@/components/home/AddressBar';
import { CategoryGrid, RestaurantSection } from '@/components/home/CategoryGrid';
import { SortFilterBar } from '@/components/home/SortFilterBar';
import { QuoteCTA, TrustBar } from '@/components/home/QuoteCTA';
import { LocationPrompt } from '@/components/home/LocationPrompt';
import { FoodrestLogo } from '@/components/layout/FoodrestLogo';
import type { ServiceMode } from '@/lib/cookie-names';

type Category = { id: string; name: string; slug: string; icon?: string | null; color?: string | null };
type Address = {
  id: string;
  label: string | null;
  street: string;
  suburb: string | null;
  city: string;
  latitude: number | null;
  longitude: number | null;
};

interface LandingPageProps {
  sessionUser?: { name: string | null; role: string } | null;
  categories?: Category[];
  restaurants?: any[];
  featuredRestaurants?: any[];
  nearbyRestaurants?: any[];
  topRatedRestaurants?: any[];
  openNowRestaurants?: any[];
  activeAddress?: Address | null;
  serviceMode?: ServiceMode;
  searchParams?: { category?: string; sort?: string; filter?: string; q?: string; mode?: ServiceMode };
}

const QUICK_FILTERS = [
  { href: '/?mode=DELIVERY', label: 'Delivery', icon: Truck },
  { href: '/?mode=PICKUP', label: 'Pickup', icon: Store },
  { href: '/?filter=open_now', label: 'Open now', icon: Clock3 },
  { href: '/?filter=rating_4plus', label: 'Top rated', icon: BadgeCheck },
];

const OPERATING_POINTS = [
  'Vendor onboarding with verification before listings go live',
  'Menu, media, order, and quotation management in one dashboard',
  'Provider-neutral payment records ready for PayFast, Yoco, Ozow, or manual flows',
  'Admin approval, moderation, roles, and audit-friendly activity records',
];

export function LandingPage({
  sessionUser = null,
  categories = [],
  restaurants = [],
  featuredRestaurants = [],
  nearbyRestaurants = [],
  topRatedRestaurants = [],
  openNowRestaurants = [],
  activeAddress = null,
  serviceMode = 'DELIVERY',
  searchParams = {},
}: LandingPageProps) {
  const searchQuery = searchParams.q || '';
  const primaryRestaurants = restaurants.length ? restaurants : featuredRestaurants;
  const hasAddress = Boolean(activeAddress);

  return (
    <>
      <Navbar />
      {activeAddress && <AddressBar address={activeAddress} serviceMode={serviceMode} />}

      <main className="bg-surface pb-20 md:pb-0">
        <section className="relative min-h-[680px] overflow-hidden bg-dark text-white">
          <Image
            src="https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=1800&q=80"
            alt="Prepared food on a restaurant table"
            fill
            priority
            sizes="100vw"
            className="object-cover"
          />
          <div className="absolute inset-0 bg-dark/70" />
          <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-surface to-transparent" />

          <div className="section-container relative z-10 flex min-h-[680px] flex-col justify-end pb-16 pt-28 md:pb-20">
            <div className="grid items-end gap-8 lg:grid-cols-[minmax(0,1fr)_380px]">
              <div className="max-w-3xl">
                <div className="mb-6 inline-flex items-center gap-3 rounded-xl border border-white/15 bg-white/10 px-3 py-2 backdrop-blur-md">
                  <FoodrestLogo imageClassName="h-9 w-28 border border-white/10" priority />
                  <span className="hidden text-xs font-semibold uppercase tracking-[0.18em] text-white/60 sm:inline">
                    South African local food marketplace
                  </span>
                </div>

                <h1 className="max-w-3xl text-4xl font-extrabold leading-tight text-white sm:text-5xl lg:text-6xl">
                  Order local food or request bulk quotes from verified restaurants.
                </h1>
                <p className="mt-5 max-w-2xl text-base leading-8 text-white/78 md:text-lg">
                  Foodrest helps kota shops, takeaways, street-food vendors, home kitchens, and local restaurants sell online without enterprise complexity.
                </p>

                <form action="/restaurants" className="mt-8 max-w-2xl rounded-xl border border-white/15 bg-white p-2 shadow-card-lg">
                  <div className="flex flex-col gap-2 sm:flex-row">
                    <label className="relative flex-1">
                      <span className="sr-only">Search restaurants or food items</span>
                      <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted" />
                      <input
                        name="q"
                        defaultValue={searchQuery}
                        placeholder="Search kota, wings, biryani, braai, restaurant name..."
                        className="h-12 w-full rounded-lg border-0 bg-white pl-12 pr-4 text-sm font-medium text-stone-900 outline-none placeholder:text-stone-400 focus:ring-2 focus:ring-primary"
                      />
                    </label>
                    <button className="inline-flex h-12 items-center justify-center gap-2 rounded-lg bg-primary px-5 text-sm font-bold text-white transition-colors hover:bg-primary-600">
                      Search
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  </div>
                </form>

                <div className="mt-5 flex flex-wrap gap-2">
                  {QUICK_FILTERS.map(({ href, label, icon: Icon }) => (
                    <Link
                      key={label}
                      href={href}
                      className="inline-flex items-center gap-2 rounded-lg border border-white/15 bg-white/10 px-3 py-2 text-sm font-semibold text-white backdrop-blur-md transition-colors hover:bg-white/18"
                    >
                      <Icon className="h-4 w-4 text-primary-200" />
                      {label}
                    </Link>
                  ))}
                </div>
              </div>

              <LocationPrompt hasAddress={hasAddress} />
            </div>
          </div>
        </section>

        <section className="border-b border-border bg-white">
          <div className="section-container grid gap-4 py-5 sm:grid-cols-3">
            <Stat icon={ShieldCheck} value="Verified" label="Businesses reviewed before going live" />
            <Stat icon={CalendarDays} value="Bulk quotes" label="Approve custom pricing before payment" />
            <Stat icon={MapPin} value="SA-wide" label="Discovery that works beyond one city" />
          </div>
        </section>

        {categories.length > 0 && (
          <section className="section-container py-8">
            <div className="mb-5 flex items-end justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.18em] text-primary">Popular categories</p>
                <h2 className="mt-1 text-2xl font-bold text-stone-950">Browse by what people actually eat</h2>
              </div>
              <Link href="/restaurants" className="hidden text-sm font-bold text-primary hover:text-primary-700 sm:inline-flex">
                View all
              </Link>
            </div>
            <CategoryGrid categories={categories} />
          </section>
        )}

        <section className="border-y border-border bg-white">
          <div className="section-container py-4">
            <SortFilterBar />
          </div>
        </section>

        <RestaurantRail
          title={hasAddress ? 'Nearby restaurants' : 'Featured restaurants'}
          eyebrow={hasAddress ? 'Location aware' : 'Verified picks'}
          href="/restaurants"
          restaurants={hasAddress && nearbyRestaurants.length ? nearbyRestaurants : featuredRestaurants}
        />

        <RestaurantRail
          title="Open now"
          eyebrow="Ready for orders"
          href="/restaurants?open=true"
          restaurants={openNowRestaurants}
          empty="No open restaurants match this view right now."
        />

        <RestaurantRail
          title="Top-rated local favourites"
          eyebrow="Customer approved"
          href="/restaurants?sort=rating"
          restaurants={topRatedRestaurants}
        />

        <section className="section-container py-10 md:py-14">
          <div className="grid gap-6 rounded-none border-y border-border bg-white py-8 md:grid-cols-[1fr_0.9fr] md:items-center md:border md:px-8">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-primary">Built for small food businesses</p>
              <h2 className="mt-2 text-2xl font-bold text-stone-950 md:text-3xl">
                A storefront, ordering desk, quote inbox, and approval workflow in one lightweight platform.
              </h2>
              <p className="mt-4 max-w-2xl text-sm leading-7 text-muted">
                Vendors can apply, submit verification details, manage menus and media, respond to quotations, and control availability. Admins approve restaurants before public visibility.
              </p>
              <div className="mt-6 flex flex-col gap-3 sm:flex-row">
                <Link href="/become-a-vendor" className="btn btn-primary btn-lg">
                  List your business
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link href="/vendor/dashboard" className="btn btn-secondary btn-lg">
                  Vendor dashboard
                </Link>
              </div>
            </div>
            <div className="grid gap-3">
              {OPERATING_POINTS.map((point) => (
                <div key={point} className="flex items-start gap-3 rounded-lg border border-border bg-stone-50 p-4">
                  <span className="mt-0.5 flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full bg-primary-50 text-primary">
                    <BadgeCheck className="h-3.5 w-3.5" />
                  </span>
                  <p className="text-sm font-medium leading-6 text-stone-700">{point}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {primaryRestaurants.length > 0 && (
          <section className="section-container pb-12">
            <div className="mb-5 flex items-end justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.18em] text-primary">
                  {sessionUser ? 'Recommended for you' : 'Start browsing'}
                </p>
                <h2 className="mt-1 text-2xl font-bold text-stone-950">Restaurants on Foodrest</h2>
              </div>
              <Link href="/restaurants" className="text-sm font-bold text-primary hover:text-primary-700">
                Browse all
              </Link>
            </div>
            <RestaurantSection restaurants={primaryRestaurants} />
          </section>
        )}

        <QuoteCTA />
        <TrustBar />
      </main>

      <Footer />
      <MobileBottomNav />
    </>
  );
}

function Stat({ icon: Icon, value, label }: { icon: any; value: string; label: string }) {
  return (
    <div className="flex items-center gap-3">
      <span className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-lg bg-primary-50 text-primary">
        <Icon className="h-5 w-5" />
      </span>
      <div>
        <p className="text-sm font-bold text-stone-950">{value}</p>
        <p className="text-xs leading-5 text-muted">{label}</p>
      </div>
    </div>
  );
}

function RestaurantRail({
  title,
  eyebrow,
  href,
  restaurants,
  empty = 'More restaurants will appear here as businesses are approved.',
}: {
  title: string;
  eyebrow: string;
  href: string;
  restaurants: any[];
  empty?: string;
}) {
  return (
    <section className="section-container py-8">
      <div className="mb-5 flex items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-primary">{eyebrow}</p>
          <h2 className="mt-1 text-2xl font-bold text-stone-950">{title}</h2>
        </div>
        <Link href={href} className="text-sm font-bold text-primary hover:text-primary-700">
          See all
        </Link>
      </div>
      {restaurants.length > 0 ? (
        <RestaurantSection restaurants={restaurants.slice(0, 8)} />
      ) : (
        <div className="rounded-xl border border-dashed border-border bg-white p-8 text-center text-sm text-muted">
          {empty}
        </div>
      )}
    </section>
  );
}
