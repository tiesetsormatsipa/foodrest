'use client';

import { useEffect } from 'react';
import Link from 'next/link';

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error('[Foodrest Error]', error);
  }, [error]);

  return (
    <html lang="en-ZA">
      <body className="min-h-screen bg-stone-50 flex items-center justify-center p-4">
        <div className="text-center max-w-md">
          <div className="text-7xl mb-6">😓</div>
          <h1 className="font-bold text-2xl text-stone-900 mb-3">Something went wrong</h1>
          <p className="text-stone-500 mb-8">
            We encountered an unexpected error. Our team has been notified.
            {error.digest && <span className="block text-xs text-stone-400 mt-2">Ref: {error.digest}</span>}
          </p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <button onClick={reset} className="px-6 py-3 bg-primary text-white font-semibold rounded-xl hover:bg-primary-600 transition-colors">
              Try Again
            </button>
            <a href="/" className="px-6 py-3 border border-stone-200 text-stone-700 font-semibold rounded-xl hover:bg-stone-50 transition-colors">
              Back to Home
            </a>
          </div>
        </div>
      </body>
    </html>
  );
}
