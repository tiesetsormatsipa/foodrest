import type { Metadata } from 'next';
import Link from 'next/link';
import { LegalPageLayout, LegalSection } from '@/components/legal/LegalPageLayout';

export const metadata: Metadata = {
  title: 'Cookie Policy | Foodrest',
  description: 'How Foodrest uses cookies and similar technologies.',
};

const LAST_UPDATED = '19 June 2026';

const COOKIE_TABLE = [
  { name: 'next-auth.session-token', purpose: 'Keeps you logged in', type: 'Essential', duration: '30 days' },
  { name: 'foodrest-cart', purpose: 'Remembers your cart contents between visits', type: 'Essential', duration: 'Persistent (local storage)' },
  { name: 'foodrest-cookie-consent', purpose: 'Remembers your cookie preference choice', type: 'Essential', duration: '1 year' },
  { name: 'foodrest-location', purpose: 'Remembers your selected delivery location', type: 'Functional', duration: '7 days' },
];

export default function CookiePolicyPage() {
  return (
    <LegalPageLayout title="Cookie Policy" lastUpdated={LAST_UPDATED}>
      <LegalSection title="1. What Are Cookies">
        <p>
          Cookies are small text files stored on your device when you visit a website. They help the website
          remember information about your visit, such as your login state or preferences, making your next
          visit easier and the site more useful.
        </p>
      </LegalSection>

      <LegalSection title="2. Types of Cookies We Use">
        <p>
          <strong>Essential cookies</strong> — required for the Platform to function (e.g., keeping you logged
          in, remembering your cart). These cannot be disabled as the Platform will not work correctly without them.
        </p>
        <p>
          <strong>Functional cookies</strong> — remember your preferences, such as your selected delivery
          location, to improve your experience.
        </p>
        <p>
          <strong>Analytics cookies</strong> — help us understand how the Platform is used so we can improve
          it. We only set these with your consent.
        </p>
        <p>
          We do <strong>not</strong> use third-party advertising cookies or sell cookie data to advertisers.
        </p>
      </LegalSection>

      <LegalSection title="3. Cookies Used on Foodrest">
        <div className="overflow-x-auto not-prose">
          <table className="w-full text-sm border border-border rounded-xl overflow-hidden">
            <thead className="bg-stone-50">
              <tr>
                <th className="px-4 py-2 text-left font-semibold text-stone-700">Cookie</th>
                <th className="px-4 py-2 text-left font-semibold text-stone-700">Purpose</th>
                <th className="px-4 py-2 text-left font-semibold text-stone-700">Type</th>
                <th className="px-4 py-2 text-left font-semibold text-stone-700">Duration</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {COOKIE_TABLE.map((c) => (
                <tr key={c.name}>
                  <td className="px-4 py-2 font-mono text-xs text-stone-600">{c.name}</td>
                  <td className="px-4 py-2 text-stone-600">{c.purpose}</td>
                  <td className="px-4 py-2">
                    <span className={`badge text-[10px] ${c.type === 'Essential' ? 'bg-green-100 text-green-700' : 'bg-blue-100 text-blue-700'}`}>{c.type}</span>
                  </td>
                  <td className="px-4 py-2 text-stone-600">{c.duration}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </LegalSection>

      <LegalSection title="4. How to Control Cookies">
        <p>
          When you first visit Foodrest, you'll see a cookie notice allowing you to accept or manage
          non-essential cookies. You can change your preference at any time by clicking "Cookie Settings" in
          the footer of any page.
        </p>
        <p>
          You can also control cookies through your browser settings — most browsers allow you to block or
          delete cookies. Note that blocking essential cookies will prevent core features (like staying logged
          in or using the cart) from working correctly.
        </p>
      </LegalSection>

      <LegalSection title="5. Local Storage">
        <p>
          In addition to cookies, we use your browser's local storage to remember your cart contents between
          visits. This data stays on your device and is not transmitted to our servers until you complete checkout.
        </p>
      </LegalSection>

      <LegalSection title="6. Related Policies">
        <p>
          For more detail on how we handle personal information generally, see our{' '}
          <Link href="/legal/privacy" className="text-primary underline">Privacy Policy</Link>.
        </p>
      </LegalSection>

      <LegalSection title="7. Changes to This Policy">
        <p>
          We may update this Cookie Policy as our use of cookies evolves. Check back periodically for the
          latest version.
        </p>
      </LegalSection>

      <LegalSection title="8. Contact Us">
        <p>
          Questions about our use of cookies? Email us at{' '}
          <a href="mailto:privacy@foodrest.co.za" className="text-primary underline">privacy@foodrest.co.za</a>.
        </p>
      </LegalSection>
    </LegalPageLayout>
  );
}
