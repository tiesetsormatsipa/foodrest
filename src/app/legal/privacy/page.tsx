import type { Metadata } from 'next';
import Link from 'next/link';
import { LegalPageLayout, LegalSection } from '@/components/legal/LegalPageLayout';
import { Mail, ShieldCheck } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Privacy Policy (POPIA) | Foodrest',
  description: 'How Foodrest collects, uses, and protects your personal information under POPIA.',
};

const LAST_UPDATED = '19 June 2026';

export default function PrivacyPolicyPage() {
  return (
    <LegalPageLayout title="Privacy Policy" lastUpdated={LAST_UPDATED}>
      <div className="bg-blue-50 border border-blue-200 rounded-2xl p-4 flex items-start gap-3 not-prose">
        <ShieldCheck className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
        <p className="text-sm text-blue-800">
          This Privacy Policy is written to comply with the <strong>Protection of Personal Information Act
          4 of 2013 (POPIA)</strong>. It explains what personal information Foodrest collects, why, and what
          rights you have over it.
        </p>
      </div>

      <LegalSection title="1. Who Is Responsible for Your Information">
        <p>
          Foodrest (Pty) Ltd is the "Responsible Party" under POPIA for personal information processed
          through the Platform. Our appointed Information Officer can be contacted at the details below for
          any privacy-related queries or to exercise your data subject rights.
        </p>
        <div className="bg-stone-50 rounded-xl p-4 not-prose text-sm">
          <p className="font-semibold text-stone-900 mb-1">Information Officer</p>
          <p className="flex items-center gap-2 text-stone-600"><Mail className="w-3.5 h-3.5" /> privacy@foodrest.co.za</p>
        </div>
      </LegalSection>

      <LegalSection title="2. What Personal Information We Collect">
        <p>We collect the following categories of personal information depending on how you use the Platform:</p>
        <ul className="list-disc ml-5 space-y-2">
          <li><strong>Account information:</strong> name, email address, phone number, password (stored hashed, never in plain text).</li>
          <li><strong>Order information:</strong> delivery address, order history, payment status (we do not store full card numbers — these are handled by our payment processor).</li>
          <li><strong>Location information:</strong> approximate or precise location when you use location-based search, or live GPS coordinates if you are an active Driver.</li>
          <li><strong>Vendor/Driver verification information:</strong> South African ID number, driver's license details, banking details, and uploaded identity documents — collected only from Vendors and Drivers for verification and payout purposes.</li>
          <li><strong>Communication data:</strong> messages, reviews, and ratings you submit through the Platform.</li>
          <li><strong>Technical data:</strong> IP address, device/browser type, and usage analytics collected via cookies (see our <Link href="/legal/cookies" className="text-primary underline">Cookie Policy</Link>).</li>
        </ul>
      </LegalSection>

      <LegalSection title="3. Why We Process Your Information (Lawful Basis)">
        <p>Under POPIA, we process personal information only where one of the following applies:</p>
        <ul className="list-disc ml-5 space-y-2">
          <li><strong>Performance of a contract</strong> — to create your account, process orders, facilitate payment, and arrange delivery.</li>
          <li><strong>Legitimate interest</strong> — to improve the Platform, prevent fraud, and ensure platform security, balanced against your privacy rights.</li>
          <li><strong>Legal obligation</strong> — to comply with tax, consumer protection, and other South African legal requirements.</li>
          <li><strong>Consent</strong> — for optional marketing communications and non-essential cookies, which you can withdraw at any time.</li>
        </ul>
      </LegalSection>

      <LegalSection title="4. How We Use Your Information">
        <ul className="list-disc ml-5 space-y-2">
          <li>To create and manage your account</li>
          <li>To process and fulfil orders, including sharing your delivery address and order details with the relevant Vendor and Driver</li>
          <li>To process payments through our payment service providers</li>
          <li>To send order confirmations, status updates, and service notifications via email, SMS, or in-app notification</li>
          <li>To verify the identity of Vendors and Drivers for safety and compliance purposes</li>
          <li>To respond to support requests and resolve disputes</li>
          <li>To send promotional offers, where you have opted in (you may opt out at any time)</li>
          <li>To detect and prevent fraud, abuse, and security incidents</li>
          <li>To comply with legal and regulatory obligations, including tax record-keeping</li>
        </ul>
      </LegalSection>

      <LegalSection title="5. Who We Share Your Information With">
        <p>We share personal information only as necessary to operate the Platform:</p>
        <ul className="list-disc ml-5 space-y-2">
          <li><strong>Vendors</strong> — receive your name, delivery address, phone number, and order details to fulfil your order.</li>
          <li><strong>Drivers</strong> — receive your delivery address, phone number (for delivery coordination), and order details for orders they are assigned to deliver.</li>
          <li><strong>Payment processors</strong> (e.g., PayFast) — receive payment information necessary to process your transaction. We do not store full card numbers.</li>
          <li><strong>Service providers</strong> — such as email delivery (Resend) and SMS providers (BulkSMS), engaged under contract to send transactional communications on our behalf.</li>
          <li><strong>Law enforcement or regulators</strong> — where required by law, court order, or to protect the rights and safety of our users.</li>
        </ul>
        <p>
          We do <strong>not</strong> sell your personal information to third parties, and we do not share your
          information with advertisers for targeted advertising purposes.
        </p>
      </LegalSection>

      <LegalSection title="6. Cross-Border Information Transfers">
        <p>
          Some of our service providers (such as email and SMS delivery services) may process data on servers
          located outside South Africa. Where this occurs, we take reasonable steps to ensure the receiving
          party is subject to a law, binding corporate rules, or an agreement that provides an adequate level
          of protection substantially similar to POPIA's conditions for lawful processing.
        </p>
      </LegalSection>

      <LegalSection title="7. How Long We Keep Your Information">
        <p>
          We retain personal information only for as long as necessary to fulfil the purposes described in
          this Policy, including:
        </p>
        <ul className="list-disc ml-5 space-y-2">
          <li>Active account data — retained while your account remains active</li>
          <li>Order and transaction records — retained for 5 years to comply with South African tax and financial record-keeping laws</li>
          <li>Vendor/Driver verification documents — retained for the duration of their partnership with Foodrest, plus a reasonable period thereafter for legal compliance</li>
          <li>Marketing consent records — retained until you withdraw consent</li>
        </ul>
        <p>When information is no longer needed, we securely delete or anonymize it.</p>
      </LegalSection>

      <LegalSection title="8. Security Measures">
        <p>We implement reasonable technical and organizational measures to protect your personal information, including:</p>
        <ul className="list-disc ml-5 space-y-2">
          <li>Encrypted password storage (passwords are hashed, never stored in plain text)</li>
          <li>Encrypted data transmission (HTTPS/TLS) across the Platform</li>
          <li>Access controls limiting who within our organization can view personal information</li>
          <li>Regular review of our security practices as the Platform evolves</li>
        </ul>
        <p>
          No system is perfectly secure. If we become aware of a security breach affecting your personal
          information, we will notify you and the Information Regulator as required under POPIA.
        </p>
      </LegalSection>

      <LegalSection title="9. Your Rights Under POPIA">
        <p>As a data subject, you have the right to:</p>
        <ul className="list-disc ml-5 space-y-2">
          <li><strong>Access</strong> the personal information we hold about you</li>
          <li><strong>Correct</strong> inaccurate or outdated personal information</li>
          <li><strong>Request deletion</strong> of personal information we no longer have a lawful basis to retain</li>
          <li><strong>Object</strong> to processing carried out for direct marketing or based on legitimate interest</li>
          <li><strong>Withdraw consent</strong> at any time, where processing is based on consent (this does not affect processing carried out before withdrawal)</li>
          <li><strong>Lodge a complaint</strong> with the Information Regulator of South Africa if you believe your information has been mishandled</li>
        </ul>
        <p>
          You can exercise these rights by visiting our{' '}
          <Link href="/legal/data-request" className="text-primary underline">Data Rights Request page</Link>, or
          by emailing our Information Officer directly. We will respond within a reasonable time, and in any
          event within the timeframes required under POPIA.
        </p>
      </LegalSection>

      <LegalSection title="10. Children's Privacy">
        <p>
          The Platform is not intended for use by children under the age of 18. We do not knowingly collect
          personal information from children. If we become aware that we have inadvertently collected
          information from a child, we will take steps to delete it.
        </p>
      </LegalSection>

      <LegalSection title="11. Cookies and Tracking">
        <p>
          We use cookies and similar technologies to operate the Platform and understand usage patterns. See
          our full <Link href="/legal/cookies" className="text-primary underline">Cookie Policy</Link> for details
          on the specific cookies we use and how to control them.
        </p>
      </LegalSection>

      <LegalSection title="12. Complaints to the Regulator">
        <p>
          If you are unsatisfied with how we have handled your personal information or a data subject
          request, you have the right to lodge a complaint with the Information Regulator of South Africa:
        </p>
        <div className="bg-stone-50 rounded-xl p-4 not-prose text-sm space-y-1">
          <p className="font-semibold text-stone-900">Information Regulator (South Africa)</p>
          <p>Email: complaints.IR@justice.gov.za</p>
          <p>Website: justice.gov.za/inforeg</p>
        </div>
      </LegalSection>

      <LegalSection title="13. Changes to This Policy">
        <p>
          We may update this Privacy Policy from time to time. Material changes will be communicated via
          email or an in-app notice. The "Last updated" date at the top of this page reflects the most recent
          revision.
        </p>
      </LegalSection>

      <LegalSection title="14. Contact Us">
        <p>
          For any privacy-related questions or to exercise your rights, contact our Information Officer at{' '}
          <a href="mailto:privacy@foodrest.co.za" className="text-primary underline">privacy@foodrest.co.za</a>.
        </p>
      </LegalSection>
    </LegalPageLayout>
  );
}
