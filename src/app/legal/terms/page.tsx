import type { Metadata } from 'next';
import Link from 'next/link';
import { LegalPageLayout, LegalSection } from '@/components/legal/LegalPageLayout';

export const metadata: Metadata = {
  title: 'Terms & Conditions | Foodrest',
  description: 'Terms and Conditions governing the use of the Foodrest platform.',
};

const LAST_UPDATED = '19 June 2026';

export default function TermsPage() {
  return (
    <LegalPageLayout title="Terms & Conditions" lastUpdated={LAST_UPDATED}>
      <p className="text-sm text-muted italic">
        These Terms & Conditions ("Terms") form a binding agreement between you and Foodrest (Pty) Ltd
        ("Foodrest", "we", "us", "our"), a company operating in South Africa. By creating an account,
        browsing, or placing an order through the Foodrest platform (the "Platform"), you agree to these Terms.
      </p>

      <LegalSection title="1. Who We Are and What We Do">
        <p>
          Foodrest operates an online marketplace that connects independent food businesses ("Vendors"),
          independent delivery partners ("Drivers"), and customers ("Customers", "you"). Foodrest itself does
          not prepare, cook, or sell food, and does not employ Drivers as staff. We provide the technology
          platform that facilitates these connections.
        </p>
        <p>
          Because Foodrest is a marketplace facilitator rather than the seller of food or the provider of
          delivery services, Vendors are solely responsible for the quality, safety, pricing, and preparation
          of the food they sell, and Drivers operate as independent contractors responsible for safe and
          timely delivery.
        </p>
      </LegalSection>

      <LegalSection title="2. Eligibility and Account Registration">
        <ul className="list-disc ml-5 space-y-2">
          <li>You must be at least 18 years old to create an account or place an order on the Platform.</li>
          <li>You must provide accurate, current, and complete information when registering.</li>
          <li>You are responsible for maintaining the confidentiality of your account credentials and for all activity under your account.</li>
          <li>Foodrest may suspend or terminate accounts that violate these Terms, provide false information, or engage in fraudulent activity.</li>
          <li>One person may hold one customer account. Operating multiple accounts to abuse promotions or referral programs is prohibited.</li>
        </ul>
      </LegalSection>

      <LegalSection title="3. Placing Orders">
        <p>
          When you place an order, you are making an offer to purchase food from the Vendor at the displayed
          price. The Vendor's acceptance of your order (shown as "Confirmed" status) forms a contract of sale
          directly between you and the Vendor. Foodrest is not a party to that contract of sale but facilitates
          payment processing and order communication.
        </p>
        <p>
          Prices, availability, and menu items are set by Vendors and may change without notice. Foodrest
          makes reasonable efforts to keep listings accurate but does not guarantee menu availability at the
          time of ordering.
        </p>
      </LegalSection>

      <LegalSection title="4. Pricing, Fees, and Payment">
        <ul className="list-disc ml-5 space-y-2">
          <li>All prices displayed are in South African Rand (ZAR) and are inclusive of VAT where applicable.</li>
          <li>Delivery fees, service fees, and small order fees may apply and are displayed before checkout.</li>
          <li>Payments are processed through third-party payment providers (e.g., PayFast). Foodrest does not store your full payment card details.</li>
          <li>By submitting payment, you confirm you are authorized to use the selected payment method.</li>
          <li>Promotional codes are subject to the specific terms attached to each promotion, including minimum order values, expiry dates, and usage limits.</li>
        </ul>
      </LegalSection>

      <LegalSection title="5. Cancellations and Refunds">
        <p>
          Cancellation eligibility depends on the order status at the time of the cancellation request. See
          our <Link href="/legal/refund-policy" className="text-primary underline">Refund & Cancellation Policy</Link> for
          full details on when refunds are available and how to request one.
        </p>
      </LegalSection>

      <LegalSection title="6. Delivery">
        <p>
          Estimated delivery times are provided for guidance only and are not guaranteed. Delivery times can
          be affected by weather, traffic, order volume, and Driver availability. Where a Driver cannot
          complete delivery (e.g., due to an incorrect address or being unable to reach the Customer), Foodrest
          and the Vendor will attempt to resolve the issue, but additional fees may apply for redelivery.
        </p>
        <p>
          You are responsible for providing an accurate delivery address and being reasonably available to
          receive your order. Food left at a specified safe-drop location is your responsibility once delivered.
        </p>
      </LegalSection>

      <LegalSection title="7. Vendor and Driver Obligations">
        <p>
          Vendors using the Platform agree to the separate <Link href="/legal/vendor-agreement" className="text-primary underline">Vendor Agreement</Link>,
          which covers food safety compliance, listing accuracy, and commission terms.
        </p>
        <p>
          Drivers using the Platform agree to the separate <Link href="/legal/driver-agreement" className="text-primary underline">Driver Partner Agreement</Link>,
          which confirms their status as independent contractors and sets out conduct and vehicle requirements.
        </p>
      </LegalSection>

      <LegalSection title="8. User Conduct">
        <p>You agree not to:</p>
        <ul className="list-disc ml-5 space-y-2">
          <li>Use the Platform for any unlawful purpose or in violation of any South African law or regulation.</li>
          <li>Submit false, abusive, or harassing reviews, messages, or ratings.</li>
          <li>Attempt to interfere with, disrupt, or gain unauthorized access to the Platform's systems.</li>
          <li>Use automated means (bots, scrapers) to access the Platform without our written permission.</li>
          <li>Misrepresent your identity or impersonate another person or business.</li>
        </ul>
      </LegalSection>

      <LegalSection title="9. Intellectual Property">
        <p>
          The Foodrest name, logo, app, and website design are the property of Foodrest (Pty) Ltd and may not
          be used without our written permission. Vendors retain ownership of their own business names, logos,
          and menu content, and grant Foodrest a license to display this content on the Platform for the
          purpose of operating the marketplace.
        </p>
      </LegalSection>

      <LegalSection title="10. Limitation of Liability">
        <p>
          To the maximum extent permitted by South African law, Foodrest's liability for any claim arising
          from your use of the Platform is limited to the value of the order giving rise to the claim.
          Foodrest is not liable for indirect, incidental, or consequential damages, including loss of profits
          or data, except where such liability cannot be excluded under the Consumer Protection Act 68 of 2008.
        </p>
        <p>
          Nothing in these Terms limits liability for death, personal injury, or fraud caused by Foodrest's
          gross negligence or willful misconduct, where such limitation is prohibited by law.
        </p>
      </LegalSection>

      <LegalSection title="11. Consumer Protection Act">
        <p>
          Nothing in these Terms is intended to limit any rights you have under the Consumer Protection Act 68
          of 2008 ("CPA") that cannot lawfully be excluded. Where there is a conflict between these Terms and
          the CPA, the CPA prevails to the extent of that conflict.
        </p>
      </LegalSection>

      <LegalSection title="12. Dispute Resolution">
        <p>
          If you have a dispute with Foodrest, please contact us first at{' '}
          <a href="mailto:support@foodrest.co.za" className="text-primary underline">support@foodrest.co.za</a> so
          we can attempt to resolve it informally. If a dispute cannot be resolved informally within 30 days,
          either party may refer the matter to the National Consumer Commission, the Consumer Goods and
          Services Ombud, or pursue resolution through the South African courts with appropriate jurisdiction.
        </p>
      </LegalSection>

      <LegalSection title="13. Governing Law">
        <p>
          These Terms are governed by the laws of the Republic of South Africa. Any disputes not resolved
          informally or through an applicable ombud scheme are subject to the non-exclusive jurisdiction of
          the South African courts.
        </p>
      </LegalSection>

      <LegalSection title="14. Changes to These Terms">
        <p>
          We may update these Terms from time to time to reflect changes in our services or legal
          requirements. We will notify registered users of material changes via email or an in-app notice.
          Continued use of the Platform after changes take effect constitutes acceptance of the updated Terms.
        </p>
      </LegalSection>

      <LegalSection title="15. Contact Us">
        <p>
          For questions about these Terms, contact us at{' '}
          <a href="mailto:support@foodrest.co.za" className="text-primary underline">support@foodrest.co.za</a> or
          write to us at our registered address in South Africa.
        </p>
      </LegalSection>
    </LegalPageLayout>
  );
}
