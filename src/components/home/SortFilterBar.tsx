'use client';

import { useRouter, useSearchParams, usePathname } from 'next/navigation';
import { ArrowUpDown, X } from 'lucide-react';
import { cn } from '@/lib/utils';

const SORT_OPTIONS = [
  { value: 'recommended', label: 'Recommended' },
  { value: 'rating', label: 'Top Rated' },
  { value: 'distance', label: 'Nearest' },
  { value: 'price_low', label: 'Price: Low to High' },
  { value: 'price_high', label: 'Price: High to Low' },
];

const FILTER_CHIPS = [
  { value: 'open_now', label: 'Open Now' },
  { value: 'free_delivery', label: 'Free Delivery' },
  { value: 'rating_4plus', label: 'Rating 4.0+' },
];

export function SortFilterBar() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const sort = searchParams.get('sort') || 'recommended';
  const activeFilters = (searchParams.get('filter') || '').split(',').filter(Boolean);
  const category = searchParams.get('category');

  const updateParams = (updates: Record<string, string | null>) => {
    const params = new URLSearchParams(searchParams.toString());
    for (const key of Object.keys(updates)) {
      const value = updates[key];
      if (value === null) params.delete(key);
      else params.set(key, value);
    }
    router.push(pathname + '?' + params.toString());
  };

  const toggleFilter = (value: string) => {
    const isActive = activeFilters.indexOf(value) !== -1;
    const next = isActive ? activeFilters.filter((f) => f !== value) : activeFilters.concat([value]);
    updateParams({ filter: next.length > 0 ? next.join(',') : null });
  };

  return (
    <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-1">
      <div className="relative flex-shrink-0">
        <select
          value={sort}
          onChange={(e) => updateParams({ sort: e.target.value === 'recommended' ? null : e.target.value })}
          className="appearance-none pl-8 pr-3 py-2 rounded-xl border border-border bg-white text-sm font-medium text-stone-700 focus:outline-none focus:ring-2 focus:ring-primary cursor-pointer"
        >
          {SORT_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>{opt.label}</option>
          ))}
        </select>
        <ArrowUpDown className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted pointer-events-none" />
      </div>

      <div className="w-px h-6 bg-border flex-shrink-0" />

      {FILTER_CHIPS.map((chip) => {
        const active = activeFilters.indexOf(chip.value) !== -1;
        return (
          <button
            key={chip.value}
            onClick={() => toggleFilter(chip.value)}
            className={cn(
              'flex-shrink-0 px-3.5 py-2 rounded-xl text-sm font-medium border transition-colors',
              active ? 'bg-primary text-white border-primary' : 'bg-white text-stone-600 border-border hover:border-stone-300'
            )}
          >
            {chip.label}
          </button>
        );
      })}

      {category && (
        <button
          onClick={() => updateParams({ category: null })}
          className="flex-shrink-0 flex items-center gap-1 px-3 py-2 rounded-xl text-sm font-medium bg-primary-50 text-primary border border-primary/20"
        >
          {category.replace(/-/g, ' ')} <X className="w-3.5 h-3.5" />
        </button>
      )}
    </div>
  );
}
