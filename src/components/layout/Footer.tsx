"use client";

import Link from 'next/link';
import { MapPin, Phone, Mail, Instagram, Facebook, Twitter } from 'lucide-react';
import { FoodrestLogo } from '@/components/layout/FoodrestLogo';

const FOOTER_LINKS = {
  Discover: [
    { label: 'Browse Restaurants', href: '/restaurants' },
    { label: 'Kota & Sphatlo', href: '/restaurants?category=kota-sphatlo' },
    { label: 'Braai & Grills', href: '/restaurants?category=braai-grills' },
    { label: 'Home Kitchens', href: '/restaurants?category=home-kitchen' },
    { label: 'Cape Malay', href: '/restaurants?category=bunny-chow' },
  ],
  'For Businesses': [
    { label: 'List Your Business', href: '/become-a-vendor' },
    { label: 'Vendor Dashboard', href: '/vendor/dashboard' },
    { label: 'Bulk Quotations', href: '/quotations/request' },
    { label: 'Vendor Agreement', href: '/legal/vendor-agreement' },
  ],
  'Drive with Us': [
    { label: 'Become a Driver', href: '/driver/onboarding' },
    { label: 'Driver Dashboard', href: '/driver/dashboard' },
    { label: 'Driver Agreement', href: '/legal/driver-agreement' },
  ],
  Support: [
    { label: 'Help Centre & FAQ', href: '/faq' },
    { label: 'Order Tracking', href: '/orders' },
    { label: 'Contact Us', href: '/about#contact' },
    { label: 'Refund Policy', href: '/legal/refund-policy' },
  ],
  Legal: [
    { label: 'Terms & Conditions', href: '/legal/terms' },
    { label: 'Privacy Policy (POPIA)', href: '/legal/privacy' },
    { label: 'Cookie Policy', href: '/legal/cookies' },
    { label: 'Your Data Rights', href: '/legal/data-request' },
  ],
};

export function Footer() {
  return (
    <footer className="bg-dark text-white/80 pt-16 pb-8 mt-auto">
      <div className="section-container">
        {/* Top section */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-10 pb-12 border-b border-white/10">
          {/* Brand */}
          <div className="col-span-2 md:col-span-3 lg:col-span-1">
            <FoodrestLogo imageClassName="h-11 w-36 border border-white/10" className="mb-4" />
            <p className="text-sm leading-relaxed text-white/60 mb-5 max-w-xs">
              Connecting South Africa's local food businesses with hungry customers — one order at a time.
            </p>
            <div className="flex items-center gap-3">
              <SocialLink href="#" icon={Instagram} label="Instagram" />
              <SocialLink href="#" icon={Facebook} label="Facebook" />
              <SocialLink href="#" icon={Twitter} label="Twitter / X" />
            </div>

            {/* Contact */}
            <div className="mt-6 space-y-2 text-xs text-white/50">
              <div className="flex items-center gap-2">
                <Mail className="w-3.5 h-3.5 flex-shrink-0" />
                <span>hello@foodrest.co.za</span>
              </div>
              <div className="flex items-center gap-2">
                <Phone className="w-3.5 h-3.5 flex-shrink-0" />
                <span>+27 10 000 0000</span>
              </div>
              <div className="flex items-start gap-2">
                <MapPin className="w-3.5 h-3.5 flex-shrink-0 mt-0.5" />
                <span>South Africa — Serving all provinces</span>
              </div>
            </div>
          </div>

          {/* Link columns */}
          {Object.entries(FOOTER_LINKS).map(([group, links]) => (
            <div key={group}>
              <h4 className="font-semibold text-white text-sm mb-4">{group}</h4>
              <ul className="space-y-2.5">
                {links.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      className="text-sm text-white/55 hover:text-white transition-colors"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {/* Bottom bar */}
        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-xs text-white/40">
            © {new Date().getFullYear()} Foodrest (Pty) Ltd. Made with ❤️ in South Africa.
          </p>
          <div className="flex items-center gap-4 text-xs text-white/40">
            <span>🇿🇦 Serving all 9 provinces</span>
            <span>·</span>
            <span>Prices in ZAR</span>
            <span>·</span>
            <CookieSettingsLink />
          </div>
        </div>
      </div>
    </footer>
  );
}

function CookieSettingsLink() {
  return (
    <button
      onClick={() => {
        if (typeof window !== 'undefined') {
          window.localStorage.removeItem('foodrest-cookie-consent');
          window.location.reload();
        }
      }}
      className="hover:text-white/70 transition-colors underline-offset-2 hover:underline"
    >
      Cookie Settings
    </button>
  );
}

function SocialLink({ href, icon: Icon, label }: { href: string; icon: any; label: string }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={label}
      className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors"
    >
      <Icon className="w-4 h-4" />
    </a>
  );
}
