'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Home, Search, FileText, Package, User } from 'lucide-react';
import { useSession } from 'next-auth/react';
import { cn } from '@/lib/utils';

const TABS = [
  { href: '/', icon: Home, label: 'Home' },
  { href: '/restaurants', icon: Search, label: 'Discover' },
  { href: '/quotations', icon: FileText, label: 'Quotes' },
  { href: '/orders', icon: Package, label: 'Orders' },
  { href: '/dashboard', icon: User, label: 'Profile' },
];

export function MobileBottomNav() {
  const pathname = usePathname();
  const { data: session } = useSession();

  // Hide on dashboard/vendor/admin pages — they have their own sidebar nav
  if (
    pathname.startsWith('/vendor') ||
    pathname.startsWith('/admin') ||
    pathname.startsWith('/login') ||
    pathname.startsWith('/register')
  ) return null;

  return (
    <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white border-t border-border pb-safe shadow-[0_-2px_12px_rgba(0,0,0,0.08)]">
      <div className="flex items-center justify-around h-16">
        {TABS.map((tab) => {
          const isActive = tab.href === '/'
            ? pathname === '/'
            : pathname.startsWith(tab.href);
          const href = (tab.href === '/orders' || tab.href === '/quotations' || tab.href === '/dashboard') && !session
            ? '/login'
            : tab.href;

          return (
            <Link
              key={tab.href}
              href={href}
              className={cn(
                'flex flex-col items-center gap-1 flex-1 h-full pt-2.5 transition-colors',
                isActive ? 'text-primary' : 'text-muted'
              )}
              aria-label={tab.label}
            >
              <tab.icon className={cn('w-5 h-5 transition-transform', isActive && 'scale-110')} />
              <span className={cn('text-[10px] font-medium', isActive ? 'text-primary' : 'text-muted')}>
                {tab.label}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
