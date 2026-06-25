'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useSession, signOut } from 'next-auth/react';
import {
  LayoutDashboard, Package, FileText, Menu, UtensilsCrossed,
  Settings, BarChart3, Users, Store, ShieldCheck, Tags,
  Bell, LogOut, ChevronLeft, ChevronRight, X,
} from 'lucide-react';
import { cn } from '@/lib/utils';

type NavItem = {
  href: string;
  icon: any;
  label: string;
  badge?: number;
};

const VENDOR_NAV: NavItem[] = [
  { href: '/vendor/dashboard',  icon: LayoutDashboard, label: 'Overview' },
  { href: '/vendor/orders',     icon: Package,         label: 'Orders' },
  { href: '/vendor/quotations', icon: FileText,        label: 'Quotations' },
  { href: '/vendor/menu',       icon: UtensilsCrossed, label: 'Menu Management' },
  { href: '/vendor/staff',      icon: Users,           label: 'Team & Staff' },
  { href: '/vendor/settings',   icon: Settings,        label: 'Settings' },
];

const ADMIN_NAV: NavItem[] = [
  { href: '/admin/dashboard',   icon: LayoutDashboard, label: 'Dashboard' },
  { href: '/admin/restaurants', icon: Store,           label: 'Restaurants' },
  { href: '/admin/drivers',     icon: Package,         label: 'Drivers' },
  { href: '/admin/users',       icon: Users,           label: 'Users' },
  { href: '/admin/orders',      icon: Package,         label: 'Orders' },
  { href: '/admin/promotions',  icon: Tags,            label: 'Promotions' },
  { href: '/admin/categories',  icon: Tags,            label: 'Categories' },
  { href: '/admin/data-requests', icon: ShieldCheck,   label: 'POPIA Requests' },
  { href: '/admin/settings/integrations', icon: Settings, label: 'Integrations & API Keys' },
];

interface DashboardLayoutProps {
  children: React.ReactNode;
  title?: string;
  subtitle?: string;
}

export function DashboardLayout({ children, title, subtitle }: DashboardLayoutProps) {
  const pathname = usePathname();
  const { data: session } = useSession();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const isAdmin = session?.user?.role === 'ADMIN' || session?.user?.role === 'SUPERADMIN';
  const navItems = isAdmin ? ADMIN_NAV : VENDOR_NAV;

  const sidebarContent = (
    <div className="flex flex-col h-full">
      {/* Sidebar header */}
      <div className={cn('flex items-center gap-3 px-4 py-4 border-b border-border', collapsed && 'justify-center px-3')}>
        <div className="w-8 h-8 bg-primary rounded-xl flex items-center justify-center flex-shrink-0">
          <span className="text-white font-bold">F</span>
        </div>
        {!collapsed && (
          <div className="min-w-0">
            <p className="font-display font-bold text-sm text-stone-900 truncate">Foodrest</p>
            <p className="text-xs text-muted truncate">{isAdmin ? 'Admin Panel' : 'Vendor Portal'}</p>
          </div>
        )}
      </div>

      {/* User info */}
      {!collapsed && (
        <div className="px-4 py-3 border-b border-border">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-primary-100 text-primary rounded-full flex items-center justify-center text-sm font-bold flex-shrink-0">
              {session?.user?.name?.[0]?.toUpperCase() || 'U'}
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-stone-900 truncate">{session?.user?.name}</p>
              <p className="text-xs text-muted truncate">{session?.user?.email}</p>
            </div>
          </div>
        </div>
      )}

      {/* Nav items */}
      <nav className="flex-1 overflow-y-auto px-2 py-3 space-y-0.5">
        {navItems.map((item) => {
          const isActive = pathname === item.href || (item.href !== '/vendor/dashboard' && item.href !== '/admin/dashboard' && pathname.startsWith(item.href));
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              className={cn(
                'flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-150',
                collapsed ? 'justify-center' : '',
                isActive
                  ? 'bg-primary-50 text-primary'
                  : 'text-stone-600 hover:bg-stone-100 hover:text-stone-900'
              )}
              title={collapsed ? item.label : undefined}
            >
              <item.icon className={cn('w-4.5 h-4.5 flex-shrink-0', isActive ? 'text-primary' : 'text-stone-400')} />
              {!collapsed && <span>{item.label}</span>}
              {!collapsed && item.badge && (
                <span className="ml-auto min-w-[20px] h-5 bg-primary text-white text-xs font-bold rounded-full flex items-center justify-center px-1">
                  {item.badge}
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      {/* Bottom actions */}
      <div className="px-2 pb-4 space-y-0.5 border-t border-border pt-3">
        <Link
          href="/"
          className={cn('flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm text-stone-600 hover:bg-stone-100 transition-colors', collapsed && 'justify-center')}
          title={collapsed ? 'View Storefront' : undefined}
        >
          <Store className="w-4.5 h-4.5 text-stone-400" />
          {!collapsed && <span>View Storefront</span>}
        </Link>
        <button
          onClick={() => signOut({ callbackUrl: '/' })}
          className={cn('w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm text-red-600 hover:bg-red-50 transition-colors', collapsed && 'justify-center')}
          title={collapsed ? 'Sign Out' : undefined}
        >
          <LogOut className="w-4.5 h-4.5" />
          {!collapsed && <span>Sign Out</span>}
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-stone-50 flex">
      {/* Desktop Sidebar */}
      <aside className={cn(
        'hidden md:flex flex-col fixed top-0 left-0 h-full bg-white border-r border-border z-30 transition-all duration-200',
        collapsed ? 'w-16' : 'w-60'
      )}>
        {sidebarContent}

        {/* Collapse toggle */}
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="absolute -right-3 top-20 w-6 h-6 bg-white border border-border rounded-full flex items-center justify-center shadow-sm hover:shadow-md transition-shadow z-10"
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {collapsed ? <ChevronRight className="w-3 h-3 text-stone-500" /> : <ChevronLeft className="w-3 h-3 text-stone-500" />}
        </button>
      </aside>

      {/* Mobile Sidebar overlay */}
      {mobileOpen && (
        <div className="md:hidden">
          <div className="fixed inset-0 bg-black/40 z-40" onClick={() => setMobileOpen(false)} />
          <aside className="fixed top-0 left-0 h-full w-72 bg-white z-50 shadow-xl animate-slide-in-right">
            <button
              onClick={() => setMobileOpen(false)}
              className="absolute top-4 right-4 p-1.5 rounded-lg text-stone-500 hover:bg-stone-100"
            >
              <X className="w-5 h-5" />
            </button>
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main content */}
      <div className={cn('flex-1 flex flex-col transition-all duration-200', collapsed ? 'md:ml-16' : 'md:ml-60')}>
        {/* Top bar */}
        <header className="sticky top-0 z-20 bg-white border-b border-border">
          <div className="flex items-center gap-4 px-4 md:px-6 h-14">
            {/* Mobile menu button */}
            <button
              onClick={() => setMobileOpen(true)}
              className="md:hidden p-2 rounded-lg text-stone-500 hover:bg-stone-100"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>

            {/* Page title */}
            <div className="flex-1 min-w-0">
              {title && <h1 className="font-display font-bold text-stone-900 truncate">{title}</h1>}
              {subtitle && <p className="text-xs text-muted truncate hidden sm:block">{subtitle}</p>}
            </div>

            {/* Right actions */}
            <div className="flex items-center gap-2">
              <button className="p-2 rounded-lg text-stone-500 hover:bg-stone-100 relative" aria-label="Notifications">
                <Bell className="w-5 h-5" />
                <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-primary rounded-full" />
              </button>
            </div>
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 p-4 md:p-6 lg:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}
