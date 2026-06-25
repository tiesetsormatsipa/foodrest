'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { cn } from '@/lib/utils';

interface Category {
  id: string;
  name: string;
  slug: string;
  icon?: string | null;
  color?: string | null;
}

export function CategorySlider({ categories }: { categories: Category[] }) {
  const searchParams = useSearchParams();
  const activeCategory = searchParams.get('category');

  return (
    <div className="flex gap-3 overflow-x-auto no-scrollbar pb-1 sm:grid sm:grid-cols-6 md:grid-cols-10 sm:overflow-visible">
      {categories.map((cat) => {
        const isActive = activeCategory === cat.slug;
        return (
          <Link
            key={cat.id}
            href={isActive ? '/' : '/?category=' + cat.slug}
            className="group flex flex-col items-center gap-1.5 flex-shrink-0 w-16 sm:w-auto"
          >
            <div
              className={cn(
                'w-14 h-14 rounded-2xl flex items-center justify-center text-2xl shadow-sm transition-all duration-200 group-hover:scale-105 border',
                isActive && 'ring-2 ring-primary'
              )}
              style={{
                backgroundColor: cat.color ? cat.color + '18' : '#F9F7F5',
                borderColor: cat.color ? cat.color + '30' : '#E7E3E0',
              }}
            >
              {cat.icon || '🍽️'}
            </div>
            <span className={cn('text-[11px] font-medium text-center leading-tight line-clamp-2', isActive ? 'text-primary' : 'text-stone-600')}>
              {cat.name.split(' ')[0]}
            </span>
          </Link>
        );
      })}
    </div>
  );
}
