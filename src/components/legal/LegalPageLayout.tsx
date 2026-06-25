import Link from 'next/link';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { ChevronRight } from 'lucide-react';

const LEGAL_NAV = [
  { href: '/legal/terms', label: 'Terms & Conditions' },
  { href: '/legal/privacy', label: 'Privacy Policy (POPIA)' },
  { href: '/legal/cookies', label: 'Cookie Policy' },
  { href: '/legal/refund-policy', label: 'Refund & Cancellation' },
  { href: '/legal/vendor-agreement', label: 'Vendor Agreement' },
  { href: '/legal/driver-agreement', label: 'Driver Partner Agreement' },
  { href: '/legal/data-request', label: 'Your Data Rights' },
];

interface LegalPageLayoutProps {
  title: string;
  lastUpdated: string;
  children: React.ReactNode;
}

export function LegalPageLayout({ title, lastUpdated, children }: LegalPageLayoutProps) {
  return (
    <>
      <Navbar />
      <main className="min-h-screen bg-stone-50">
        <div className="section-container py-10 max-w-6xl">
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
            {/* Sidebar nav */}
            <aside className="lg:col-span-1">
              <div className="card p-4 sticky top-20">
                <p className="text-xs font-semibold text-muted uppercase tracking-wide mb-3 px-2">Legal Documents</p>
                <nav className="space-y-1">
                  {LEGAL_NAV.map((item) => (
                    <Link
                      key={item.href}
                      href={item.href}
                      className="flex items-center justify-between gap-1 px-3 py-2 rounded-xl text-sm text-stone-600 hover:bg-stone-50 hover:text-primary transition-colors group"
                    >
                      {item.label}
                      <ChevronRight className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0" />
                    </Link>
                  ))}
                </nav>
              </div>
            </aside>

            {/* Content */}
            <article className="lg:col-span-3 card p-6 sm:p-10">
              <header className="mb-8 pb-6 border-b border-border">
                <h1 className="font-display font-extrabold text-3xl text-stone-900 mb-2">{title}</h1>
                <p className="text-sm text-muted">Last updated: {lastUpdated}</p>
              </header>
              <div className="legal-content space-y-6 text-stone-700 leading-relaxed">
                {children}
              </div>
            </article>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}

export function LegalSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section>
      <h2 className="font-display font-bold text-xl text-stone-900 mb-3">{title}</h2>
      <div className="space-y-3 text-sm sm:text-base">{children}</div>
    </section>
  );
}
