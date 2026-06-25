'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { Cookie, X } from 'lucide-react';

const CONSENT_KEY = 'foodrest-cookie-consent';

type ConsentValue = 'accepted' | 'essential-only' | null;

function getStoredConsent(): ConsentValue {
  if (typeof window === 'undefined') return null;
  const stored = window.localStorage.getItem(CONSENT_KEY);
  return stored === 'accepted' || stored === 'essential-only' ? stored : null;
}

export function CookieConsentBanner() {
  const [visible, setVisible] = useState(false);
  const [showDetails, setShowDetails] = useState(false);

  useEffect(() => {
    // Only show if no choice has been made yet
    if (!getStoredConsent()) {
      // Small delay so it doesn't flash before the page has rendered
      const timer = setTimeout(() => setVisible(true), 600);
      return () => clearTimeout(timer);
    }
  }, []);

  const handleChoice = (value: 'accepted' | 'essential-only') => {
    window.localStorage.setItem(CONSENT_KEY, value);
    setVisible(false);
  };

  if (!visible) return null;

  return (
    <div className="fixed bottom-0 inset-x-0 z-[60] p-4 animate-slide-up">
      <div className="max-w-2xl mx-auto bg-white rounded-2xl shadow-2xl border border-border p-5">
        <div className="flex items-start gap-3 mb-3">
          <div className="w-9 h-9 bg-primary-50 rounded-xl flex items-center justify-center flex-shrink-0">
            <Cookie className="w-4.5 h-4.5 text-primary" />
          </div>
          <div className="flex-1">
            <p className="font-semibold text-stone-900 text-sm">We use cookies</p>
            <p className="text-xs text-muted mt-1">
              We use essential cookies to run Foodrest, and optional cookies to remember your preferences and
              improve the app. Read our{' '}
              <Link href="/legal/cookies" className="text-primary underline">Cookie Policy</Link> for details.
            </p>
          </div>
          <button onClick={() => handleChoice('essential-only')} className="text-muted hover:text-stone-600 flex-shrink-0" aria-label="Dismiss">
            <X className="w-4 h-4" />
          </button>
        </div>

        {showDetails && (
          <div className="bg-stone-50 rounded-xl p-3 mb-3 text-xs text-stone-600 space-y-2">
            <p><strong>Essential cookies</strong> (always on) — login sessions, cart contents.</p>
            <p><strong>Functional cookies</strong> (optional) — remembers your delivery location.</p>
          </div>
        )}

        <div className="flex items-center gap-2">
          <button onClick={() => setShowDetails((s) => !s)} className="text-xs text-muted hover:text-stone-700 underline">
            {showDetails ? 'Hide details' : 'Manage preferences'}
          </button>
          <div className="flex-1" />
          <button onClick={() => handleChoice('essential-only')} className="btn btn-secondary btn-sm">Essential Only</button>
          <button onClick={() => handleChoice('accepted')} className="btn btn-primary btn-sm">Accept All</button>
        </div>
      </div>
    </div>
  );
}

/**
 * Returns whether non-essential (functional/analytics) cookies are allowed.
 * Use this to conditionally set functional cookies elsewhere in the app.
 */
export function hasFunctionalConsent(): boolean {
  return getStoredConsent() === 'accepted';
}
