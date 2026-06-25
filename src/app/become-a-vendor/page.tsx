import Link from 'next/link';
import type { Metadata } from 'next';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { CheckCircle, Store, TrendingUp, Users, Shield, Clock, Star, ArrowRight } from 'lucide-react';

export const metadata: Metadata = {
  title: 'List Your Food Business on Foodrest',
  description: 'Join hundreds of local South African food businesses on Foodrest. Reach more customers, manage orders online, and grow your food business.',
};

const BENEFITS = [
  { icon: Users, title: 'Reach More Customers', desc: 'Get discovered by thousands of hungry customers searching for local food online.' },
  { icon: TrendingUp, title: 'Grow Your Revenue', desc: 'Online ordering, bulk quotations for events, and digital menu management.' },
  { icon: Store, title: 'Your Own Storefront', desc: 'A professional profile with your menu, photos, hours, and reviews.' },
  { icon: Clock, title: 'Manage Orders Easily', desc: 'Dashboard to confirm orders, track quotations, and update availability in real time.' },
  { icon: Shield, title: 'Verified Badge', desc: 'Get verified by our team to stand out and build customer trust.' },
  { icon: Star, title: 'Real Reviews', desc: 'Collect authentic reviews from customers who have actually ordered from you.' },
];

const STEPS = [
  { num: '01', title: 'Create your account', desc: 'Register as a vendor in under 2 minutes — completely free.' },
  { num: '02', title: 'Build your profile', desc: 'Add your menu, photos, operating hours, and service options.' },
  { num: '03', title: 'Get verified', desc: 'Our team reviews your application within 24 hours.' },
  { num: '04', title: 'Go live & get orders', desc: 'Once approved, customers can find and order from you immediately.' },
];

const BUSINESS_TYPES = ['Kota & Sphatlo Shops', 'Braai & Grills', 'Home Kitchens', 'Takeaways', 'Street Food', 'Cape Malay', 'Bunny Chow Spots', 'Catering Businesses', 'Vetkoek Stalls', 'Butcheries'];

export default function BecomeAVendorPage() {
  return (
    <>
      <Navbar />
      <main>
        {/* Hero */}
        <section className="bg-hero-gradient text-white py-20 md:py-28">
          <div className="section-container text-center">
            <div className="inline-flex items-center gap-2 bg-white/10 rounded-full px-4 py-1.5 mb-6 border border-white/20">
              <Store className="w-4 h-4 text-gold" />
              <span className="text-xs font-semibold uppercase tracking-widest">For Food Businesses</span>
            </div>
            <h1 className="font-display font-extrabold text-4xl md:text-6xl leading-tight mb-5 max-w-3xl mx-auto">
              Put Your Food Business <span className="text-gradient bg-gradient-to-r from-amber-300 to-primary-300 bg-clip-text text-transparent">Online Today</span>
            </h1>
            <p className="text-white/75 text-lg max-w-2xl mx-auto mb-10">
              Whether you run a kota shop, a home kitchen, or a braai spot — Foodrest gives you a professional online storefront, order management, and a way to handle bulk orders for events.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link href="/register?vendor=true" className="px-8 py-4 bg-white text-primary font-bold rounded-2xl hover:bg-primary-50 transition-colors text-base shadow-lg">
                List Your Business — It's Free
              </Link>
              <Link href="/restaurants" className="px-8 py-4 bg-white/15 hover:bg-white/25 text-white font-semibold rounded-2xl border border-white/25 transition-colors text-base">
                See How It Looks
              </Link>
            </div>
          </div>
        </section>

        {/* Business types */}
        <section className="bg-stone-50 py-12 border-b border-border">
          <div className="section-container">
            <p className="text-center text-sm font-semibold text-muted uppercase tracking-widest mb-6">Perfect for</p>
            <div className="flex flex-wrap justify-center gap-3">
              {BUSINESS_TYPES.map((type) => (
                <span key={type} className="px-4 py-2 bg-white border border-border rounded-full text-sm text-stone-700 shadow-sm">{type}</span>
              ))}
            </div>
          </div>
        </section>

        {/* Benefits */}
        <section className="section-container section-padding">
          <div className="text-center mb-12">
            <h2 className="font-display font-bold text-3xl text-stone-900 mb-3">Everything You Need to Grow</h2>
            <p className="text-muted max-w-xl mx-auto">All tools included, no monthly fees to start.</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {BENEFITS.map(({ icon: Icon, title, desc }) => (
              <div key={title} className="card p-6 hover-lift">
                <div className="w-12 h-12 bg-primary-50 rounded-2xl flex items-center justify-center mb-4">
                  <Icon className="w-6 h-6 text-primary" />
                </div>
                <h3 className="font-display font-semibold text-stone-900 mb-2">{title}</h3>
                <p className="text-sm text-muted leading-relaxed">{desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* How it works */}
        <section className="bg-stone-50 section-padding border-y border-border">
          <div className="section-container max-w-3xl">
            <div className="text-center mb-12">
              <h2 className="font-display font-bold text-3xl text-stone-900 mb-3">How It Works</h2>
              <p className="text-muted">From sign-up to first order in under 24 hours.</p>
            </div>
            <div className="space-y-6">
              {STEPS.map((step, i) => (
                <div key={step.num} className="flex items-start gap-5">
                  <div className="w-12 h-12 bg-primary rounded-2xl text-white font-display font-bold flex items-center justify-center text-lg flex-shrink-0">{step.num}</div>
                  <div className="flex-1 pt-2">
                    <h3 className="font-display font-semibold text-stone-900 mb-1">{step.title}</h3>
                    <p className="text-sm text-muted">{step.desc}</p>
                  </div>
                  {i < STEPS.length - 1 && <div className="hidden sm:block w-px h-8 bg-border self-end mx-auto" />}
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* CTA */}
        <section className="section-container section-padding text-center">
          <h2 className="font-display font-bold text-3xl text-stone-900 mb-4">Ready to Join Foodrest?</h2>
          <p className="text-muted mb-8 max-w-md mx-auto">It's free to list. We only succeed when you succeed.</p>
          <Link href="/register?vendor=true" className="btn btn-primary btn-xl group">
            Get Started Free <ArrowRight className="w-5 h-5 transition-transform group-hover:translate-x-1" />
          </Link>
          <p className="text-xs text-muted mt-4">No credit card required · Free to join · Review within 24 hours</p>
        </section>
      </main>
      <Footer />
    </>
  );
}
