import type { Metadata } from 'next';
import './globals.css';
import { Providers } from '@/components/layout/Providers';
import { Toaster } from '@/components/ui/Toaster';
import { CartDrawer } from '@/components/cart/CartDrawer';
import { CookieConsentBanner } from '@/components/legal/CookieConsentBanner';

export const metadata: Metadata = {
  title: {
    default: 'Foodrest — Local Food, Found Fast',
    template: '%s | Foodrest',
  },
  description: 'Order from the best local restaurants, kota shops, and home kitchens in South Africa. Fast delivery, easy pickup, and bulk quotations for events.',
  keywords: ['food delivery', 'South Africa', 'kota', 'sphatlo', 'takeaway', 'local food', 'restaurants', 'braai', 'township food'],
  authors: [{ name: 'Foodrest', url: 'https://foodrest.co.za' }],
  creator: 'Foodrest',
  publisher: 'Foodrest',
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3500'),
  openGraph: {
    type: 'website',
    locale: 'en_ZA',
    url: '/',
    siteName: 'Foodrest',
    title: 'Foodrest — Local Food, Found Fast',
    description: 'South Africa\'s marketplace for local food businesses. Order, quote, and discover.',
    images: [{ url: '/images/og-image.jpg', width: 1200, height: 630, alt: 'Foodrest' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Foodrest — Local Food, Found Fast',
    description: 'South Africa\'s marketplace for local food businesses.',
    images: ['/images/og-image.jpg'],
  },
  robots: { index: true, follow: true },
  icons: {
    icon: '/icons/favicon.ico',
    shortcut: '/icons/favicon-16x16.png',
    apple: '/icons/apple-touch-icon.png',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-ZA" suppressHydrationWarning>
      <body className="font-sans antialiased bg-surface">
        <Providers>
          {children}
          <CartDrawer />
          <Toaster />
          <CookieConsentBanner />
        </Providers>
      </body>
    </html>
  );
}
