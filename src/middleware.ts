import { withAuth } from 'next-auth/middleware';
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export default withAuth(
  function middleware(req: NextRequest & { nextauth: { token: any } }) {
    const { pathname } = req.nextUrl;
    const token = req.nextauth.token;
    const role = token?.role;
    const isAdminRole = role === 'ADMIN' || role === 'SUPERADMIN';

    if (pathname.startsWith('/admin') && !isAdminRole) {
      return NextResponse.redirect(new URL('/login?error=unauthorized', req.url));
    }

    if (pathname.startsWith('/vendor') && role !== 'VENDOR' && !isAdminRole) {
      return NextResponse.redirect(new URL('/login?error=unauthorized', req.url));
    }

    if (pathname.startsWith('/driver') && role !== 'DRIVER' && role !== 'VENDOR' && !isAdminRole) {
      if (pathname === '/driver/onboarding' && token) return NextResponse.next();
      if (!token) return NextResponse.redirect(new URL('/login', req.url));
      return NextResponse.redirect(new URL('/driver/onboarding', req.url));
    }

    if (
      (pathname.startsWith('/dashboard') ||
        pathname.startsWith('/addresses') ||
        pathname.startsWith('/onboarding')) &&
      !token
    ) {
      return NextResponse.redirect(new URL('/auth', req.url));
    }

    if ((pathname.startsWith('/login') || pathname.startsWith('/register') || pathname === '/auth') && token) {
      const redirectTo = isAdminRole
        ? '/admin/dashboard'
        : role === 'VENDOR'
          ? '/vendor/dashboard'
          : role === 'DRIVER'
            ? '/driver/dashboard'
            : '/';
      return NextResponse.redirect(new URL(redirectTo, req.url));
    }

    return NextResponse.next();
  },
  {
    callbacks: {
      authorized({ token, req }) {
        const { pathname } = req.nextUrl;
        const protectedPaths = ['/admin', '/vendor', '/dashboard', '/checkout', '/orders', '/addresses', '/onboarding'];
        const requiresAuth = protectedPaths.some((p) => pathname.startsWith(p));
        if (requiresAuth) return !!token;
        return true;
      },
    },
  },
);

export const config = {
  matcher: [
    '/admin/:path*',
    '/vendor/:path*',
    '/driver/:path*',
    '/dashboard/:path*',
    '/checkout/:path*',
    '/orders/:path*',
    '/addresses/:path*',
    '/onboarding/:path*',
    '/login',
    '/register',
    '/auth',
  ],
};
