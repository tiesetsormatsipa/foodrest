'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useSession, signOut } from 'next-auth/react';
import {
  ShoppingBag, MapPin, Search, Menu, X, ChevronDown,
  User, LogOut, LayoutDashboard, Store, ShieldCheck,
  Heart, Package, FileText,
} from 'lucide-react';
import { useCartStore } from '@/store/cartStore';
import { useUIStore } from '@/store/uiStore';
import { cn } from '@/lib/utils';
import { FoodrestLogo } from '@/components/layout/FoodrestLogo';

const NAV_LINKS = [
  { href: '/restaurants', label: 'Browse Restaurants' },
  { href: '/quotations/request', label: 'Get a Quote' },
  { href: '/become-a-vendor', label: 'List Your Business' },
  { href: '/faq', label: 'Help' },
];

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { data: session } = useSession();
  const getTotalItems = useCartStore((s) => s.getTotalItems);
  const { openCart, location, isMobileMenuOpen, setMobileMenuOpen } = useUIStore();
  const [isScrolled, setIsScrolled] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [notifCount, setNotifCount] = useState(0);
  const userMenuRef = useRef<HTMLDivElement>(null);

  const isHome = pathname === '/';
  const cartCount = getTotalItems();

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 20);
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target as Node)) {
        setUserMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Fetch notification count
  useEffect(() => {
    if (!session?.user) return;
    fetch('/api/users/notifications/count')
      .then((r) => r.json())
      .then((d) => setNotifCount(d.count || 0))
      .catch(() => {});
  }, [session?.user]);

  const getDashboardHref = () => {
    const role = session?.user?.role;
    if (role === 'ADMIN' || role === 'SUPERADMIN') return '/admin/dashboard';
    if (role === 'VENDOR') return '/vendor/dashboard';
    if (role === 'DRIVER') return '/driver/dashboard';
    return '/dashboard';
  };

  const navBg = isHome && !isScrolled
    ? 'bg-transparent'
    : 'bg-white/95 backdrop-blur-md border-b border-border shadow-sm';

  const textColor = isHome && !isScrolled ? 'text-white' : 'text-stone-800';
  return (
    <>
      <header className={cn('fixed top-0 inset-x-0 z-50 transition-all duration-300', navBg)}>
        <nav className="section-container">
          <div className="flex items-center justify-between h-16 md:h-18">
            {/* Logo */}
            <Link href="/" className="flex items-center gap-2 flex-shrink-0">
              <FoodrestLogo
                priority={isHome}
                imageClassName={cn('h-9 w-28 md:w-32 border', isHome && !isScrolled ? 'border-white/20' : 'border-border')}
              />
            </Link>

            {/* Location indicator (desktop) */}
            {location && (
              <button
                onClick={() => {}}
                className={cn(
                  'hidden md:flex items-center gap-1.5 text-sm transition-colors',
                  isHome && !isScrolled ? 'text-white/80 hover:text-white' : 'text-muted hover:text-stone-700'
                )}
              >
                <MapPin className="w-3.5 h-3.5" />
                <span className="truncate max-w-[140px]">{location.suburb || location.city || 'Set location'}</span>
              </button>
            )}

            {/* Desktop Nav Links */}
            <div className="hidden md:flex items-center gap-1">
              {NAV_LINKS.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className={cn(
                    'px-3.5 py-2 rounded-lg text-sm font-medium transition-colors',
                    isHome && !isScrolled
                      ? 'text-white/85 hover:text-white hover:bg-white/10'
                      : 'text-stone-600 hover:text-stone-900 hover:bg-stone-100',
                    pathname === link.href && (isHome && !isScrolled ? 'text-white bg-white/15' : 'text-primary bg-primary-50')
                  )}
                >
                  {link.label}
                </Link>
              ))}
            </div>

            {/* Right actions */}
            <div className="flex items-center gap-2">
              {/* Search button (mobile) */}
              <Link
                href="/restaurants"
                className={cn(
                  'md:hidden p-2 rounded-lg transition-colors',
                  isHome && !isScrolled ? 'text-white hover:bg-white/10' : 'text-stone-600 hover:bg-stone-100'
                )}
                aria-label="Search restaurants"
              >
                <Search className="w-5 h-5" />
              </Link>

              {/* Cart */}
              <button
                onClick={openCart}
                className={cn(
                  'relative p-2 rounded-lg transition-colors',
                  isHome && !isScrolled ? 'text-white hover:bg-white/10' : 'text-stone-600 hover:bg-stone-100'
                )}
                aria-label={`Cart, ${cartCount} items`}
              >
                <ShoppingBag className="w-5 h-5" />
                {cartCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] bg-primary text-white text-[10px] font-bold rounded-full flex items-center justify-center px-1 animate-fade-in">
                    {cartCount > 99 ? '99+' : cartCount}
                  </span>
                )}
              </button>

              {/* Auth */}
              {session?.user ? (
                <div className="relative" ref={userMenuRef}>
                  <button
                    onClick={() => setUserMenuOpen(!userMenuOpen)}
                    className={cn(
                      'hidden md:flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors',
                      isHome && !isScrolled
                        ? 'text-white hover:bg-white/10'
                        : 'text-stone-700 hover:bg-stone-100'
                    )}
                  >
                    <div className="w-7 h-7 bg-primary text-white rounded-full flex items-center justify-center text-xs font-bold">
                      {session.user.name?.[0]?.toUpperCase() || 'U'}
                    </div>
                    <span className="hidden lg:block truncate max-w-[100px]">{session.user.name?.split(' ')[0]}</span>
                    {notifCount > 0 && (
                      <span className="w-2 h-2 bg-primary rounded-full animate-pulse" />
                    )}
                    <ChevronDown className="w-3.5 h-3.5 opacity-60" />
                  </button>

                  {/* User dropdown */}
                  {userMenuOpen && (
                    <div className="absolute right-0 top-full mt-2 w-56 bg-white rounded-2xl shadow-card-lg border border-border overflow-hidden animate-slide-up z-50">
                      <div className="px-4 py-3 border-b border-border">
                        <p className="text-sm font-semibold text-stone-900">{session.user.name}</p>
                        <p className="text-xs text-muted truncate">{session.user.email}</p>
                      </div>
                      <div className="p-1.5">
                        <UserMenuItem href={getDashboardHref()} icon={LayoutDashboard} label="Dashboard" onClick={() => setUserMenuOpen(false)} />
                        {session.user.role === 'VENDOR' && (
                          <UserMenuItem href="/vendor/dashboard" icon={Store} label="My Restaurant" onClick={() => setUserMenuOpen(false)} />
                        )}
                        {(session.user.role === 'ADMIN' || session.user.role === 'SUPERADMIN') && (
                          <UserMenuItem href="/admin/dashboard" icon={ShieldCheck} label="Admin Panel" onClick={() => setUserMenuOpen(false)} />
                        )}
                        <UserMenuItem href="/dashboard" icon={Package} label="My Orders" onClick={() => setUserMenuOpen(false)} />
                        <UserMenuItem href="/quotations" icon={FileText} label="My Quotations" onClick={() => setUserMenuOpen(false)} />
                        <UserMenuItem href="/dashboard" icon={Heart} label="Saved Places" onClick={() => setUserMenuOpen(false)} />
                        <div className="border-t border-border mt-1 pt-1">
                          <button
                            onClick={() => { setUserMenuOpen(false); signOut({ callbackUrl: '/' }); }}
                            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm text-red-600 hover:bg-red-50 transition-colors"
                          >
                            <LogOut className="w-4 h-4" />
                            Sign Out
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="hidden md:flex items-center gap-2">
                  <Link
                    href="/login"
                    className={cn(
                      'px-4 py-2 rounded-lg text-sm font-medium transition-colors',
                      isHome && !isScrolled
                        ? 'text-white hover:bg-white/10'
                        : 'text-stone-700 hover:bg-stone-100'
                    )}
                  >
                    Sign in
                  </Link>
                  <Link
                    href="/register"
                    className="px-4 py-2 rounded-lg text-sm font-semibold bg-primary text-white hover:bg-primary-600 transition-colors shadow-sm"
                  >
                    Sign up
                  </Link>
                </div>
              )}

              {/* Mobile menu button */}
              <button
                onClick={() => setMobileMenuOpen(!isMobileMenuOpen)}
                className={cn(
                  'md:hidden p-2 rounded-lg transition-colors',
                  isHome && !isScrolled ? 'text-white hover:bg-white/10' : 'text-stone-600 hover:bg-stone-100'
                )}
                aria-label={isMobileMenuOpen ? 'Close menu' : 'Open menu'}
              >
                {isMobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
            </div>
          </div>
        </nav>

        {/* Mobile Menu */}
        {isMobileMenuOpen && (
          <div className="md:hidden bg-white border-t border-border shadow-lg animate-slide-up">
            <div className="section-container py-4 space-y-1">
              {NAV_LINKS.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={cn(
                    'flex items-center px-4 py-3 rounded-xl text-sm font-medium transition-colors',
                    pathname === link.href
                      ? 'bg-primary-50 text-primary'
                      : 'text-stone-700 hover:bg-stone-50'
                  )}
                >
                  {link.label}
                </Link>
              ))}

              <div className="border-t border-border pt-3 mt-3">
                {session?.user ? (
                  <>
                    <div className="px-4 py-2 mb-2">
                      <p className="text-sm font-semibold text-stone-900">{session.user.name}</p>
                      <p className="text-xs text-muted">{session.user.email}</p>
                    </div>
                    <Link href={getDashboardHref()} onClick={() => setMobileMenuOpen(false)} className="flex items-center px-4 py-3 rounded-xl text-sm text-stone-700 hover:bg-stone-50">
                      <LayoutDashboard className="w-4 h-4 mr-3" /> Dashboard
                    </Link>
                    <button
                      onClick={() => { setMobileMenuOpen(false); signOut({ callbackUrl: '/' }); }}
                      className="w-full flex items-center px-4 py-3 rounded-xl text-sm text-red-600 hover:bg-red-50"
                    >
                      <LogOut className="w-4 h-4 mr-3" /> Sign Out
                    </button>
                  </>
                ) : (
                  <div className="flex gap-3 px-4">
                    <Link href="/login" onClick={() => setMobileMenuOpen(false)} className="flex-1 btn btn-secondary btn-md text-center justify-center">Sign in</Link>
                    <Link href="/register" onClick={() => setMobileMenuOpen(false)} className="flex-1 btn btn-primary btn-md text-center justify-center">Sign up</Link>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </header>

      {/* Navbar spacer (only on non-home pages) */}
      {!isHome && <div className="h-16 md:h-18" />}
    </>
  );
}

function UserMenuItem({ href, icon: Icon, label, onClick }: { href: string; icon: any; label: string; onClick: () => void }) {
  return (
    <Link
      href={href}
      onClick={onClick}
      className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm text-stone-700 hover:bg-stone-50 transition-colors"
    >
      <Icon className="w-4 h-4 text-stone-400" />
      {label}
    </Link>
  );
}
