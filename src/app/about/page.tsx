import type { Metadata } from 'next';
import Link from 'next/link';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { Mail, Phone, MapPin, Shield, FileText, Cookie } from 'lucide-react';

export const metadata: Metadata = {
  title: 'About Foodrest',
  description: 'Learn about Foodrest — South Africa\'s marketplace for local food businesses.',
};

export default function AboutPage() {
  return (
    <>
      <Navbar />
      <main>
        {/* Hero */}
        <section className="bg-hero-gradient text-white py-20">
          <div className="section-container text-center">
            <h1 className="font-display font-extrabold text-4xl md:text-5xl mb-4">About Foodrest</h1>
            <p className="text-white/75 text-lg max-w-2xl mx-auto">
              Built for South Africa's local food community — one kota at a time.
            </p>
          </div>
        </section>

        {/* Mission */}
        <section className="section-container section-padding max-w-3xl">
          <div className="prose prose-stone max-w-none">
            <h2 className="font-display font-bold text-2xl text-stone-900 mb-4">Our Mission</h2>
            <p className="text-stone-600 leading-relaxed text-lg mb-6">
              Foodrest was built to give local South African food businesses a modern digital presence — without the complexity or cost of enterprise platforms. Whether you're running a kota shop in Soweto, a Cape Malay kitchen in Bo-Kaap, or a braai spot in Tembisa, Foodrest gives you the tools to reach more customers, manage orders digitally, and handle large event catering through our quotation system.
            </p>
            <p className="text-stone-600 leading-relaxed">
              For customers, Foodrest makes it easy to discover authentic local food near you, place orders, and request custom quotes for events and functions — all from one platform.
            </p>
          </div>
        </section>

        {/* Contact */}
        <section id="contact" className="bg-stone-50 border-y border-border py-16">
          <div className="section-container max-w-3xl">
            <h2 className="font-display font-bold text-2xl text-stone-900 mb-8">Contact Us</h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
              {[
                { icon: Mail, label: 'Email', value: 'hello@foodrest.co.za', href: 'mailto:hello@foodrest.co.za' },
                { icon: Phone, label: 'Phone', value: '+27 10 000 0000', href: 'tel:+27100000000' },
                { icon: MapPin, label: 'Country', value: 'South Africa', href: null },
              ].map(({ icon: Icon, label, value, href }) => (
                <div key={label} className="card p-5 text-center">
                  <div className="w-12 h-12 bg-primary-50 rounded-2xl flex items-center justify-center mx-auto mb-3">
                    <Icon className="w-6 h-6 text-primary" />
                  </div>
                  <p className="text-xs text-muted mb-1">{label}</p>
                  {href ? (
                    <a href={href} className="text-sm font-medium text-primary hover:underline">{value}</a>
                  ) : (
                    <p className="text-sm font-medium text-stone-900">{value}</p>
                  )}
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Help */}
        <section id="help" className="section-container section-padding max-w-3xl">
          <div className="flex items-center justify-between mb-6">
            <h2 className="font-display font-bold text-2xl text-stone-900">Help & FAQ</h2>
            <Link href="/faq" className="text-sm text-primary font-medium hover:underline">View full FAQ →</Link>
          </div>
          <div className="space-y-4">
            {[
              { q: 'How do I list my food business?', a: 'Go to "List Your Business", create a vendor account, and complete the onboarding form. Our team will review your application within 24 hours.' },
              { q: 'How does the quotation system work?', a: 'Customers can request a quotation for bulk or scheduled orders (events, funerals, corporate functions). Vendors receive the request, review it, and can accept, revise, or decline. Only after acceptance does payment happen.' },
              { q: 'What payment methods are supported?', a: 'We support PayFast, South Africa\'s leading payment gateway, with more options being added.' },
              { q: 'How do I report a problem with an order?', a: 'Contact us at support@foodrest.co.za with your order number and description. We aim to respond within 24 hours.' },
              { q: 'Is Foodrest available outside South Africa?', a: 'Currently we serve South Africa only. We plan to expand to other African markets in future.' },
            ].map(({ q, a }) => (
              <div key={q} className="card p-5">
                <h3 className="font-semibold text-stone-900 mb-2">{q}</h3>
                <p className="text-sm text-muted leading-relaxed">{a}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Legal */}
        <section className="bg-stone-50 border-t border-border py-16">
          <div className="section-container max-w-3xl">
            <h2 className="font-display font-bold text-2xl text-stone-900 mb-6 text-center">Legal & Compliance</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {[
                { href: '/legal/terms', icon: FileText, title: 'Terms & Conditions', content: 'The full agreement governing your use of Foodrest as a customer, including ordering, payment, and dispute resolution.' },
                { href: '/legal/privacy', icon: Shield, title: 'Privacy Policy (POPIA)', content: 'How we collect, use, and protect your personal information, and your rights as a data subject under POPIA.' },
                { href: '/legal/cookies', icon: Cookie, title: 'Cookie Policy', content: 'What cookies we use, why, and how to manage your preferences.' },
                { href: '/legal/refund-policy', icon: FileText, title: 'Refund & Cancellation', content: 'When you can cancel an order or request a refund, and how the process works.' },
                { href: '/legal/vendor-agreement', icon: FileText, title: 'Vendor Agreement', content: 'Terms for food businesses listing and selling through the Foodrest marketplace.' },
                { href: '/legal/driver-agreement', icon: FileText, title: 'Driver Partner Agreement', content: 'Terms for independent delivery partners, including earnings and conduct.' },
              ].map(({ href, icon: Icon, title, content }) => (
                <Link key={href} href={href} className="card p-5 hover:shadow-card-hover hover:border-primary/20 transition-all">
                  <div className="flex items-center gap-2 mb-3">
                    <Icon className="w-5 h-5 text-primary" />
                    <h3 className="font-semibold text-stone-900">{title}</h3>
                  </div>
                  <p className="text-xs text-muted leading-relaxed">{content}</p>
                </Link>
              ))}
            </div>
            <div className="text-center mt-6">
              <Link href="/legal/data-request" className="text-sm text-primary font-medium hover:underline">
                Exercise your data rights under POPIA →
              </Link>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
