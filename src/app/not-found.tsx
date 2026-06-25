import Link from 'next/link';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';

export default function NotFound() {
  return (
    <>
      <Navbar />
      <main className="min-h-[70vh] flex items-center justify-center px-4">
        <div className="text-center max-w-md">
          <div className="text-8xl mb-6 animate-float">🍽️</div>
          <h1 className="font-display font-extrabold text-5xl text-stone-900 mb-3">404</h1>
          <h2 className="font-display font-bold text-xl text-stone-700 mb-3">Page Not Found</h2>
          <p className="text-muted mb-8 leading-relaxed">
            This page doesn't exist or may have moved. Let's get you back to the good stuff.
          </p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Link href="/" className="btn btn-primary btn-lg">Back to Home</Link>
            <Link href="/restaurants" className="btn btn-secondary btn-lg">Browse Restaurants</Link>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
