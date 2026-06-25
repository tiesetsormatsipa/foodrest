'use client';

import { useState, useTransition } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { Search, SlidersHorizontal, X, ChevronLeft, ChevronRight } from 'lucide-react';
import { RestaurantCard } from '@/components/home/CategoryGrid';
import { EmptyState } from '@/components/ui/index';
import { cn } from '@/lib/utils';
type Category = { id: string; name: string; slug: string; icon?: string | null };

interface RestaurantBrowseProps {
  restaurants: any[];
  categories: Category[];
  total: number;
  page: number;
  pageSize: number;
  searchParams: Record<string, string | undefined>;
}

const SORT_OPTIONS = [
  { value: '', label: 'Recommended' },
  { value: 'rating', label: 'Top Rated' },
  { value: 'newest', label: 'Newest' },
  { value: 'orders', label: 'Most Popular' },
  { value: 'deliveryFee', label: 'Lowest Delivery Fee' },
];

export function RestaurantBrowse({ restaurants, categories, total, page, pageSize, searchParams }: RestaurantBrowseProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [isPending, startTransition] = useTransition();
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [search, setSearch] = useState(searchParams.q || '');

  const totalPages = Math.ceil(total / pageSize);

  const updateParam = (key: string, value: string | null) => {
    const params = new URLSearchParams(searchParams as any);
    if (value === null || value === '') { params.delete(key); } else { params.set(key, value); }
    params.delete('page');
    startTransition(() => router.push(`${pathname}?${params.toString()}`));
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    updateParam('q', search || null);
  };

  const toggleFilter = (key: string, val: string) => {
    updateParam(key, searchParams[key] === val ? null : val);
  };

  const goToPage = (p: number) => {
    const params = new URLSearchParams(searchParams as any);
    params.set('page', String(p));
    startTransition(() => router.push(`${pathname}?${params.toString()}`));
  };

  const activeFiltersCount = ['open', 'delivery', 'pickup', 'verified', 'category'].filter(
    (k) => searchParams[k]
  ).length;

  return (
    <div className="section-container py-6 md:py-8">
      {/* Page header */}
      <div className="mb-6">
        <h1 className="font-display font-bold text-2xl md:text-3xl text-stone-900">
          {searchParams.q ? `Results for "${searchParams.q}"` : 'Browse Restaurants'}
        </h1>
        <p className="text-sm text-muted mt-1">
          {total} {total === 1 ? 'restaurant' : 'restaurants'} found
          {searchParams.category && ` in ${categories.find(c => c.slug === searchParams.category)?.name || searchParams.category}`}
          {searchParams.city && ` in ${searchParams.city}`}
        </p>
      </div>

      <div className="flex gap-6">
        {/* Sidebar filters (desktop) */}
        <aside className="hidden lg:block w-60 flex-shrink-0">
          <div className="card p-4 sticky top-24 space-y-5">
            <h2 className="font-semibold text-sm text-stone-900">Filters</h2>

            {/* Category */}
            <div>
              <p className="text-xs font-semibold text-muted uppercase tracking-wide mb-2">Category</p>
              <div className="space-y-1">
                <button
                  onClick={() => updateParam('category', null)}
                  className={cn('w-full text-left px-3 py-1.5 rounded-lg text-sm transition-colors', !searchParams.category ? 'bg-primary-50 text-primary font-medium' : 'text-stone-600 hover:bg-stone-50')}
                >
                  All categories
                </button>
                {categories.map((cat) => (
                  <button
                    key={cat.id}
                    onClick={() => updateParam('category', cat.slug)}
                    className={cn('w-full text-left px-3 py-1.5 rounded-lg text-sm transition-colors flex items-center gap-2', searchParams.category === cat.slug ? 'bg-primary-50 text-primary font-medium' : 'text-stone-600 hover:bg-stone-50')}
                  >
                    <span>{cat.icon}</span> {cat.name}
                  </button>
                ))}
              </div>
            </div>

            {/* Quick filters */}
            <div>
              <p className="text-xs font-semibold text-muted uppercase tracking-wide mb-2">Availability</p>
              <div className="space-y-2">
                {[
                  { key: 'open', val: 'true', label: '🟢 Open Now' },
                  { key: 'verified', val: 'true', label: '✅ Verified Only' },
                  { key: 'delivery', val: 'true', label: '🚚 Delivery Available' },
                  { key: 'pickup', val: 'true', label: '🛍️ Pickup Available' },
                ].map(({ key, val, label }) => (
                  <button
                    key={key}
                    onClick={() => toggleFilter(key, val)}
                    className={cn('w-full text-left px-3 py-1.5 rounded-lg text-sm transition-colors', searchParams[key] === val ? 'bg-primary-50 text-primary font-medium' : 'text-stone-600 hover:bg-stone-50')}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {/* Clear filters */}
            {activeFiltersCount > 0 && (
              <button
                onClick={() => startTransition(() => router.push(pathname))}
                className="w-full text-sm text-red-600 hover:text-red-700 flex items-center gap-1.5 px-3 py-1.5 rounded-lg hover:bg-red-50"
              >
                <X className="w-3.5 h-3.5" /> Clear {activeFiltersCount} filter{activeFiltersCount !== 1 && 's'}
              </button>
            )}
          </div>
        </aside>

        {/* Main content */}
        <div className="flex-1 min-w-0">
          {/* Search + sort bar */}
          <div className="flex gap-3 mb-5">
            {/* Search */}
            <form onSubmit={handleSearch} className="flex-1 relative">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted pointer-events-none" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search restaurants or food…"
                className="input pl-10 pr-4 py-2.5"
                aria-label="Search"
              />
            </form>

            {/* Sort */}
            <select
              value={searchParams.sort || ''}
              onChange={(e) => updateParam('sort', e.target.value || null)}
              className="input w-auto py-2.5 pr-8 text-sm appearance-none cursor-pointer"
              aria-label="Sort by"
            >
              {SORT_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>

            {/* Mobile filter button */}
            <button
              onClick={() => setFiltersOpen(true)}
              className={cn('lg:hidden flex items-center gap-2 px-4 py-2.5 rounded-xl border text-sm font-medium transition-colors', activeFiltersCount > 0 ? 'border-primary bg-primary-50 text-primary' : 'border-border bg-white text-stone-700')}
            >
              <SlidersHorizontal className="w-4 h-4" />
              Filters {activeFiltersCount > 0 && `(${activeFiltersCount})`}
            </button>
          </div>

          {/* Active filter pills */}
          {activeFiltersCount > 0 && (
            <div className="flex flex-wrap gap-2 mb-4">
              {searchParams.category && (
                <FilterPill label={`📂 ${categories.find(c => c.slug === searchParams.category)?.name}`} onRemove={() => updateParam('category', null)} />
              )}
              {searchParams.open === 'true' && <FilterPill label="🟢 Open Now" onRemove={() => updateParam('open', null)} />}
              {searchParams.verified === 'true' && <FilterPill label="✅ Verified" onRemove={() => updateParam('verified', null)} />}
              {searchParams.delivery === 'true' && <FilterPill label="🚚 Delivery" onRemove={() => updateParam('delivery', null)} />}
              {searchParams.pickup === 'true' && <FilterPill label="🛍️ Pickup" onRemove={() => updateParam('pickup', null)} />}
            </div>
          )}

          {/* Results */}
          {isPending ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="card overflow-hidden animate-pulse">
                  <div className="bg-stone-200 aspect-[16/10]" />
                  <div className="p-4 space-y-2">
                    <div className="bg-stone-200 h-4 w-3/4 rounded" />
                    <div className="bg-stone-200 h-3 w-full rounded" />
                    <div className="bg-stone-200 h-3 w-1/2 rounded" />
                  </div>
                </div>
              ))}
            </div>
          ) : restaurants.length > 0 ? (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
                {restaurants.map((r) => <RestaurantCard key={r.id} restaurant={r} />)}
              </div>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="flex items-center justify-center gap-2 mt-8">
                  <button
                    onClick={() => goToPage(page - 1)}
                    disabled={page === 1 || isPending}
                    className="p-2 rounded-lg border border-border disabled:opacity-40 hover:bg-stone-50 transition-colors"
                    aria-label="Previous page"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>

                  <div className="flex gap-1">
                    {Array.from({ length: Math.min(totalPages, 7) }, (_, i) => {
                      const p = totalPages <= 7 ? i + 1 : i < 3 ? i + 1 : i === 3 ? -1 : totalPages - (6 - i);
                      if (p === -1) return <span key="ellipsis" className="px-3 py-2 text-muted">…</span>;
                      return (
                        <button
                          key={p}
                          onClick={() => goToPage(p)}
                          disabled={isPending}
                          className={cn('min-w-[36px] h-9 rounded-lg text-sm font-medium transition-colors', page === p ? 'bg-primary text-white' : 'border border-border hover:bg-stone-50 text-stone-700')}
                        >
                          {p}
                        </button>
                      );
                    })}
                  </div>

                  <button
                    onClick={() => goToPage(page + 1)}
                    disabled={page === totalPages || isPending}
                    className="p-2 rounded-lg border border-border disabled:opacity-40 hover:bg-stone-50 transition-colors"
                    aria-label="Next page"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              )}
            </>
          ) : (
            <EmptyState
              icon={<Search className="w-16 h-16" />}
              title="No restaurants found"
              description="Try a different search term, remove some filters, or check back later as more businesses join Foodrest."
              action={
                <button onClick={() => { setSearch(''); router.push(pathname); }} className="btn btn-primary btn-md">
                  Clear search
                </button>
              }
            />
          )}
        </div>
      </div>

      {/* Mobile filters sheet */}
      {filtersOpen && (
        <div className="lg:hidden fixed inset-0 z-50">
          <div className="absolute inset-0 bg-black/40" onClick={() => setFiltersOpen(false)} />
          <div className="absolute bottom-0 left-0 right-0 bg-white rounded-t-3xl p-5 max-h-[80vh] overflow-y-auto animate-slide-up">
            <div className="flex items-center justify-between mb-5">
              <h2 className="font-semibold text-stone-900">Filters</h2>
              <button onClick={() => setFiltersOpen(false)} className="p-1.5 rounded-lg text-stone-500 hover:bg-stone-100">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <p className="text-xs font-semibold text-muted uppercase tracking-wide mb-3">Category</p>
                <div className="flex flex-wrap gap-2">
                  <button onClick={() => { updateParam('category', null); setFiltersOpen(false); }} className={cn('px-3 py-1.5 rounded-full text-sm border transition-colors', !searchParams.category ? 'bg-primary text-white border-primary' : 'border-border text-stone-700')}>
                    All
                  </button>
                  {categories.map((cat) => (
                    <button key={cat.id} onClick={() => { updateParam('category', cat.slug); setFiltersOpen(false); }} className={cn('px-3 py-1.5 rounded-full text-sm border transition-colors', searchParams.category === cat.slug ? 'bg-primary text-white border-primary' : 'border-border text-stone-700')}>
                      {cat.icon} {cat.name}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <p className="text-xs font-semibold text-muted uppercase tracking-wide mb-3">Availability</p>
                <div className="flex flex-wrap gap-2">
                  {[{ key: 'open', val: 'true', label: '🟢 Open Now' }, { key: 'verified', val: 'true', label: '✅ Verified' }, { key: 'delivery', val: 'true', label: '🚚 Delivery' }, { key: 'pickup', val: 'true', label: '🛍️ Pickup' }].map(({ key, val, label }) => (
                    <button key={key} onClick={() => toggleFilter(key, val)} className={cn('px-3 py-1.5 rounded-full text-sm border transition-colors', searchParams[key] === val ? 'bg-primary text-white border-primary' : 'border-border text-stone-700')}>
                      {label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <button onClick={() => setFiltersOpen(false)} className="btn btn-primary btn-lg w-full mt-6">
              Apply Filters
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function FilterPill({ label, onRemove }: { label?: string; onRemove: () => void }) {
  if (!label) return null;
  return (
    <span className="inline-flex items-center gap-1.5 pl-3 pr-1.5 py-1 bg-primary-50 text-primary rounded-full text-xs font-medium">
      {label}
      <button onClick={onRemove} className="p-0.5 hover:bg-primary-100 rounded-full transition-colors" aria-label="Remove filter">
        <X className="w-3 h-3" />
      </button>
    </span>
  );
}
