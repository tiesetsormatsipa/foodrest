'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { ChevronDown, Search, HelpCircle } from 'lucide-react';
import { cn } from '@/lib/utils';

interface FAQItem { q: string; a: React.ReactNode; }
interface FAQCategory { title: string; icon: string; items: FAQItem[]; }

const FAQ_DATA: FAQCategory[] = [
  {
    title: 'Getting Started',
    icon: '🚀',
    items: [
      { q: 'What is Foodrest?', a: 'Foodrest is an online marketplace connecting South African food businesses — kota shops, braai spots, home kitchens, and caterers — with customers. You can order for delivery or pickup, or request a custom quotation for events.' },
      { q: 'Is Foodrest available in my area?', a: 'Foodrest is growing across South Africa. Use the location search on our homepage to see which restaurants deliver to your area.' },
      { q: 'Do I need to create an account to order?', a: 'Yes — an account lets us process your order, send you updates, and keep your order history. Registration is free and takes less than a minute.' },
      { q: 'Is there a Foodrest app?', a: 'Foodrest works great as a mobile website. A dedicated app is on our roadmap.' },
    ],
  },
  {
    title: 'Ordering & Payment',
    icon: '🛒',
    items: [
      { q: 'How do I place an order?', a: 'Browse restaurants, add items to your cart, and check out. You can choose delivery or pickup at checkout, depending on what the restaurant offers.' },
      { q: 'What payment methods are accepted?', a: 'We support card payments via PayFast, South Africa\'s leading payment gateway. More payment options are being added regularly.' },
      { q: 'Can I pay cash on delivery?', a: 'Currently, all orders are paid online at checkout. Cash on delivery is not yet supported.' },
      { q: 'Is there a minimum order amount?', a: 'Minimum order amounts vary by restaurant and are shown on each restaurant\'s page and at checkout.' },
      { q: 'Can I use a coupon or promo code?', a: 'Yes! Enter your code at checkout. Each promo code has its own terms (minimum order, expiry date, usage limit) shown when you apply it.' },
      { q: 'Why was my payment declined?', a: 'This is usually due to insufficient funds, incorrect card details, or your bank declining the transaction for security reasons. Try again or use a different payment method. Contact your bank if the issue persists.' },
    ],
  },
  {
    title: 'Delivery & Tracking',
    icon: '🏍️',
    items: [
      { q: 'How does delivery tracking work?', a: 'Once a driver accepts your order, you can track their live location on a map from your order tracking page, along with real-time status updates as your order moves from confirmed to delivered.' },
      { q: 'How long does delivery take?', a: 'Estimated delivery times are shown at checkout and depend on the restaurant\'s preparation time plus delivery distance. Most orders arrive within 30–60 minutes.' },
      { q: 'What if my delivery is late?', a: 'Traffic, weather, and order volume can affect delivery times. If your order is significantly delayed, contact support — see our Refund & Cancellation Policy for what may apply.' },
      { q: 'Can I change my delivery address after ordering?', a: 'Contact support immediately — we\'ll do our best to update the address before the order is picked up, but this isn\'t guaranteed once a driver is en route.' },
      { q: 'What areas do drivers cover?', a: 'Each restaurant sets its own delivery radius. If you\'re outside that radius, delivery won\'t be available for that restaurant — but pickup might still be an option.' },
    ],
  },
  {
    title: 'Quotations & Bulk Orders',
    icon: '📋',
    items: [
      { q: 'What is a quotation request?', a: 'For events, functions, or large bulk orders, you can request a custom quotation instead of placing a standard order. Tell the restaurant what you need, and they\'ll respond with pricing and availability.' },
      { q: 'How long does a vendor take to respond to a quotation?', a: 'This varies by restaurant, but most respond within 24–48 hours. You\'ll get a notification as soon as they respond.' },
      { q: 'Can I negotiate a quotation?', a: 'Yes — if a vendor sends a revised quotation, you can review the new terms and decide whether to accept, request another revision, or decline.' },
      { q: 'When do I pay for a quotation order?', a: 'Only after you accept the vendor\'s quotation. No payment is taken while your request is pending.' },
    ],
  },
  {
    title: 'Account & Privacy',
    icon: '🔒',
    items: [
      { q: 'How do I reset my password?', a: <>Click "Forgot password" on the login page, or go directly to <Link href="/forgot-password" className="text-primary underline">our password reset page</Link>.</> },
      { q: 'How is my personal information protected?', a: <>We comply with South Africa\'s POPIA. Read our full <Link href="/legal/privacy" className="text-primary underline">Privacy Policy</Link> for details.</> },
      { q: 'Can I delete my account and data?', a: <>Yes. Visit our <Link href="/legal/data-request" className="text-primary underline">Data Rights page</Link> to request deletion of your personal information.</> },
      { q: 'How do I update my email or phone number?', a: 'Go to your account settings from your dashboard to update your contact details.' },
    ],
  },
  {
    title: 'Becoming a Vendor',
    icon: '🏪',
    items: [
      { q: 'How do I list my food business on Foodrest?', a: <>Click "Become a Vendor" from your dashboard, or visit <Link href="/become-a-vendor" className="text-primary underline">our vendor signup page</Link>. The onboarding takes about 10 minutes.</> },
      { q: 'What does it cost to list my business?', a: 'Listing is free. Foodrest takes a commission on each completed order — see our Vendor Agreement for current rates.' },
      { q: 'How long does approval take?', a: 'Most applications are reviewed within 24 hours.' },
      { q: 'Can I add staff to manage my restaurant account?', a: 'Yes — once approved, go to Team & Staff in your vendor dashboard to invite managers or staff with customized permissions.' },
      { q: 'Do I need a food safety certificate?', a: <>You\'re responsible for complying with South African food safety regulations for your business type. See our <Link href="/legal/vendor-agreement" className="text-primary underline">Vendor Agreement</Link> for details.</> },
    ],
  },
  {
    title: 'Becoming a Driver',
    icon: '🚲',
    items: [
      { q: 'How do I become a delivery driver?', a: <>Apply at <Link href="/driver/onboarding" className="text-primary underline">our driver signup page</Link>. You\'ll need a valid SA ID, a suitable vehicle, and banking details for payouts.</> },
      { q: 'How much can I earn?', a: 'You earn 80% of the delivery fee for each completed delivery, plus 100% of any customer tips. Earnings vary by distance, demand, and hours worked.' },
      { q: 'Am I an employee of Foodrest?', a: <>No — drivers are independent contractors, free to choose their own hours. See our <Link href="/legal/driver-agreement" className="text-primary underline">Driver Partner Agreement</Link> for full details.</> },
      { q: 'When do I get paid?', a: 'Earnings are paid out weekly, every Friday, to your registered bank account.' },
      { q: 'What vehicles can I use?', a: 'Bicycle, motorbike, car, or bakkie — whatever suits your area and the orders you want to take on.' },
    ],
  },
  {
    title: 'Support',
    icon: '💬',
    items: [
      { q: 'How do I contact support?', a: <>Email us at <a href="mailto:support@foodrest.co.za" className="text-primary underline">support@foodrest.co.za</a>, or visit our <Link href="/about#contact" className="text-primary underline">Contact page</Link>.</> },
      { q: 'How do I report a problem with my order?', a: 'Contact support with your order number and a description of the issue within 24 hours of delivery for the fastest resolution.' },
      { q: 'How do I leave feedback about a restaurant?', a: 'After your order is marked complete, you\'ll be prompted to leave a rating and review on the restaurant\'s page.' },
    ],
  },
];

export default function FAQPage() {
  const [search, setSearch] = useState('');
  const [openItems, setOpenItems] = useState<Set<string>>(new Set());

  const toggleItem = (key: string) => {
    setOpenItems((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key); else next.add(key);
      return next;
    });
  };

  const filteredCategories = FAQ_DATA.map((cat) => ({
    ...cat,
    items: cat.items.filter((item) =>
      search.trim() === '' || item.q.toLowerCase().includes(search.toLowerCase())
    ),
  })).filter((cat) => cat.items.length > 0);

  return (
    <>
      <Navbar />
      <main className="min-h-screen bg-stone-50">
        {/* Hero */}
        <section className="bg-hero-gradient text-white py-16">
          <div className="section-container text-center">
            <div className="w-14 h-14 bg-white/10 rounded-2xl flex items-center justify-center mx-auto mb-4">
              <HelpCircle className="w-7 h-7" />
            </div>
            <h1 className="font-display font-extrabold text-3xl sm:text-4xl mb-3">How can we help?</h1>
            <p className="text-white/75 max-w-lg mx-auto mb-6">
              Find answers to common questions about ordering, delivery, vendors, and drivers.
            </p>
            <div className="relative max-w-md mx-auto">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search FAQs..."
                className="w-full pl-11 pr-4 py-3 rounded-2xl text-stone-900 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>
          </div>
        </section>

        {/* FAQ content */}
        <section className="section-container py-10 max-w-3xl">
          {filteredCategories.length === 0 ? (
            <div className="text-center py-12">
              <p className="text-muted">No results for "{search}". Try a different search term.</p>
            </div>
          ) : (
            <div className="space-y-8">
              {filteredCategories.map((cat) => (
                <div key={cat.title}>
                  <h2 className="font-display font-bold text-xl text-stone-900 mb-4 flex items-center gap-2">
                    <span>{cat.icon}</span> {cat.title}
                  </h2>
                  <div className="space-y-2">
                    {cat.items.map((item) => {
                      const key = `${cat.title}-${item.q}`;
                      const isOpen = openItems.has(key);
                      return (
                        <div key={key} className="card overflow-hidden">
                          <button
                            onClick={() => toggleItem(key)}
                            className="w-full flex items-center justify-between gap-3 p-4 text-left"
                          >
                            <span className="font-medium text-stone-900 text-sm">{item.q}</span>
                            <ChevronDown className={cn('w-4 h-4 text-muted flex-shrink-0 transition-transform', isOpen && 'rotate-180')} />
                          </button>
                          {isOpen && (
                            <div className="px-4 pb-4 text-sm text-muted leading-relaxed">{item.a}</div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Still need help */}
          <div className="card p-6 text-center mt-10 bg-primary-50 border-primary/20">
            <p className="font-semibold text-stone-900 mb-2">Still need help?</p>
            <p className="text-sm text-muted mb-4">Our support team is here for you.</p>
            <a href="mailto:support@foodrest.co.za" className="btn btn-primary btn-md">Contact Support</a>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
