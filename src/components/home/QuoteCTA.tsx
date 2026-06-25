import Link from 'next/link';
import { CalendarDays, Users, CheckCircle, Shield, Clock, Star, Zap, Heart } from 'lucide-react';

// ===== Quote CTA Section =====

export function QuoteCTA() {
  return (
    <section className="relative overflow-hidden bg-hero-gradient py-16 md:py-20">
      {/* Decorative */}
      <div className="absolute inset-0 opacity-5" aria-hidden="true">
        <div className="absolute top-10 left-10 w-32 h-32 border-2 border-white rounded-full" />
        <div className="absolute top-20 left-20 w-16 h-16 border border-white rounded-full" />
        <div className="absolute bottom-10 right-10 w-48 h-48 border-2 border-white rounded-full" />
        <div className="absolute bottom-20 right-24 w-24 h-24 border border-white rounded-full" />
      </div>

      <div className="section-container relative z-10">
        <div className="max-w-4xl mx-auto text-center text-white">
          {/* Eyebrow */}
          <div className="inline-flex items-center gap-2 bg-white/15 rounded-full px-4 py-1.5 mb-6 border border-white/20">
            <CalendarDays className="w-4 h-4 text-gold" />
            <span className="text-xs font-semibold text-white/90 uppercase tracking-widest">Bulk & Event Orders</span>
          </div>

          <h2 className="font-display font-extrabold text-3xl md:text-5xl leading-tight mb-4">
            Planning a Big Event?
            <br />
            <span className="text-gradient bg-gradient-to-r from-amber-300 to-primary-300 bg-clip-text text-transparent">
              Get a Custom Quote
            </span>
          </h2>

          <p className="text-white/70 text-base md:text-lg max-w-2xl mx-auto mb-10 leading-relaxed">
            Birthdays, corporate functions, funerals, weddings, church events — send a quotation request to any restaurant. They'll respond with custom pricing tailored to your needs.
          </p>

          {/* Feature pills */}
          <div className="flex flex-wrap justify-center gap-3 mb-10">
            {[
              { icon: Users, label: 'Any group size' },
              { icon: CheckCircle, label: 'No upfront payment' },
              { icon: Clock, label: 'Agree terms first' },
              { icon: Shield, label: 'Protected by Foodrest' },
            ].map(({ icon: Icon, label }) => (
              <div key={label} className="flex items-center gap-2 bg-white/10 backdrop-blur-sm rounded-full px-4 py-2 border border-white/15">
                <Icon className="w-4 h-4 text-gold" />
                <span className="text-sm text-white/85">{label}</span>
              </div>
            ))}
          </div>

          {/* CTAs */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link
              href="/quotations/request"
              className="w-full sm:w-auto px-8 py-4 bg-white text-primary font-bold rounded-2xl hover:bg-primary-50 transition-colors shadow-lg text-base"
            >
              Request a Free Quote
            </Link>
            <Link
              href="/restaurants"
              className="w-full sm:w-auto px-8 py-4 bg-white/15 hover:bg-white/25 text-white font-semibold rounded-2xl border border-white/25 transition-colors text-base"
            >
              Browse Restaurants
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

// ===== Trust Bar =====

const TRUST_ITEMS = [
  { icon: Shield, title: 'Verified Businesses', desc: 'Every restaurant is manually reviewed and verified by our team before going live.' },
  { icon: Zap, title: 'Fast & Easy Ordering', desc: 'Place your order in under 2 minutes. No app download required.' },
  { icon: Heart, title: 'Support Local', desc: 'Every purchase goes directly to small local food businesses in your community.' },
  { icon: Star, title: 'Quality Guaranteed', desc: 'We take complaints seriously. Poor-quality restaurants are removed promptly.' },
];

export function TrustBar() {
  return (
    <section className="bg-stone-50 border-y border-border py-12 md:py-16">
      <div className="section-container">
        <div className="text-center mb-10">
          <h2 className="font-display font-bold text-xl md:text-2xl text-stone-900 mb-2">Why Order on Foodrest?</h2>
          <p className="text-sm text-muted">Built for South Africa, by South Africans.</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {TRUST_ITEMS.map(({ icon: Icon, title, desc }) => (
            <div key={title} className="text-center px-4">
              <div className="w-12 h-12 bg-primary-50 rounded-2xl flex items-center justify-center mx-auto mb-4">
                <Icon className="w-6 h-6 text-primary" />
              </div>
              <h3 className="font-display font-semibold text-stone-900 mb-2">{title}</h3>
              <p className="text-sm text-muted leading-relaxed">{desc}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

// ===== Re-export for page imports =====
export { RestaurantSection } from './CategoryGrid';
