import type { Metadata } from 'next';
import Link from 'next/link';
import { LegalPageLayout, LegalSection } from '@/components/legal/LegalPageLayout';

export const metadata: Metadata = {
  title: 'Vendor Agreement | Foodrest',
  description: 'Terms governing food businesses listing on the Foodrest marketplace.',
};

const LAST_UPDATED = '19 June 2026';

export default function VendorAgreementPage() {
  return (
    <LegalPageLayout title="Vendor Agreement" lastUpdated={LAST_UPDATED}>
      <p className="text-sm text-muted italic">
        This Vendor Agreement applies in addition to our general{' '}
        <Link href="/legal/terms" className="text-primary underline">Terms & Conditions</Link> to any
        business ("Vendor") that lists food for sale through the Foodrest Platform.
      </p>

      <LegalSection title="1. Relationship Between Foodrest and Vendors">
        <p>
          Foodrest provides a marketplace platform and does not purchase, resell, or take ownership of any
          food sold by Vendors. The contract of sale for each order is between the Vendor and the Customer.
          Vendors operate as independent businesses and are not employees, agents, or partners of Foodrest.
        </p>
      </LegalSection>

      <LegalSection title="2. Onboarding and Verification">
        <ul className="list-disc ml-5 space-y-2">
          <li>Vendors must complete the onboarding process, providing accurate business information, location, and operating hours.</li>
          <li>Foodrest reserves the right to request proof of food business registration, health/safety certification, or other compliance documentation before or after approval.</li>
          <li>Foodrest may decline or revoke approval for any Vendor that does not meet our quality, safety, or compliance standards, at our reasonable discretion.</li>
        </ul>
      </LegalSection>

      <LegalSection title="3. Food Safety and Regulatory Compliance">
        <p>Vendors are solely responsible for:</p>
        <ul className="list-disc ml-5 space-y-2">
          <li>Complying with all applicable South African food safety laws, including the Foodstuffs, Cosmetics and Disinfectants Act 54 of 1972 and related regulations</li>
          <li>Holding any required municipal health certification, trading licenses, or permits for their type of food business</li>
          <li>Maintaining hygienic food preparation, storage, and packaging practices</li>
          <li>Accurately disclosing allergens and ingredients where requested by Customers</li>
          <li>Ensuring food is fit for human consumption at the time of handover to the Customer or Driver</li>
        </ul>
        <p>
          Foodrest does not inspect Vendor kitchens and is not responsible for verifying ongoing compliance.
          Vendors found to be operating without required permits or in violation of food safety law will have
          their listing suspended immediately upon discovery.
        </p>
      </LegalSection>

      <LegalSection title="4. Listing Accuracy">
        <ul className="list-disc ml-5 space-y-2">
          <li>Vendors must keep menu items, prices, and availability up to date. Listing an item that is not actually available for purchase is a breach of this Agreement.</li>
          <li>Vendors must honestly represent portion sizes, ingredients, and images used in listings.</li>
          <li>Operating hours displayed on the Platform must reflect actual hours during which the Vendor is accepting and fulfilling orders.</li>
        </ul>
      </LegalSection>

      <LegalSection title="5. Commission and Fees">
        <ul className="list-disc ml-5 space-y-2">
          <li>Foodrest charges a commission on each completed order, calculated as a percentage of the order subtotal (displayed in your Vendor dashboard and confirmed at onboarding).</li>
          <li>Commission rates may vary by promotional arrangement and will be communicated to Vendors in advance of any change, with reasonable notice.</li>
          <li>Vendors are responsible for their own tax obligations, including VAT registration and reporting where applicable, on income earned through the Platform.</li>
          <li>Payouts are processed on a regular schedule (currently weekly) to the Vendor's nominated bank account, net of commission and any applicable payment processing fees.</li>
        </ul>
      </LegalSection>

      <LegalSection title="6. Order Fulfilment Obligations">
        <ul className="list-disc ml-5 space-y-2">
          <li>Vendors must respond to incoming orders promptly — accepting or rejecting within a reasonable time (target: within 5 minutes during operating hours).</li>
          <li>Once accepted, Vendors must prepare orders within the estimated preparation time displayed to the Customer.</li>
          <li>Vendors must not cancel confirmed orders except in genuine circumstances (e.g., unexpected stock shortage), and should do so as early as possible to minimize Customer inconvenience.</li>
          <li>Repeated unjustified cancellations or consistently late fulfilment may result in a temporary or permanent suspension from the Platform.</li>
        </ul>
      </LegalSection>

      <LegalSection title="7. Staff Accounts">
        <p>
          Vendors may invite staff members to access their restaurant dashboard with limited permissions
          (order management, menu editing, quotation handling, etc.) via the Team & Staff feature. The Vendor
          (account owner) remains fully responsible for all actions taken by staff members they invite,
          including compliance with this Agreement.
        </p>
      </LegalSection>

      <LegalSection title="8. Quotations and Bulk Orders">
        <p>
          Vendors offering quotation-based bulk or event catering must honor accepted quotations once payment
          is received, subject to the cancellation terms in our{' '}
          <Link href="/legal/refund-policy" className="text-primary underline">Refund & Cancellation Policy</Link>.
          Vendors should ensure they have the capacity to fulfil the agreed head count and event date before accepting a quotation.
        </p>
      </LegalSection>

      <LegalSection title="9. Reviews and Ratings">
        <p>
          Customer reviews and ratings are displayed publicly on Vendor listings. Foodrest does not edit or
          remove genuine reviews on a Vendor's request, but will investigate and remove reviews that violate
          our content policies (e.g., hate speech, spam, or reviews unrelated to an actual order).
        </p>
      </LegalSection>

      <LegalSection title="10. Suspension and Termination">
        <p>Foodrest may suspend or terminate a Vendor's access to the Platform where the Vendor:</p>
        <ul className="list-disc ml-5 space-y-2">
          <li>Breaches this Agreement or our general Terms & Conditions</li>
          <li>Operates without required food safety permits or licenses</li>
          <li>Receives a pattern of serious, substantiated food safety or quality complaints</li>
          <li>Engages in fraudulent activity, including manipulating reviews or order data</li>
        </ul>
        <p>
          Vendors may close their account and stop accepting orders at any time by adjusting their
          availability settings or contacting support to deactivate their listing entirely.
        </p>
      </LegalSection>

      <LegalSection title="11. Liability and Indemnity">
        <p>
          Vendors agree to indemnify Foodrest against claims, losses, or damages arising from the Vendor's
          food preparation, food safety practices, or breach of this Agreement, to the extent permitted by
          South African law.
        </p>
      </LegalSection>

      <LegalSection title="12. Governing Law">
        <p>This Agreement is governed by the laws of the Republic of South Africa, consistent with our general Terms & Conditions.</p>
      </LegalSection>

      <LegalSection title="13. Contact Us">
        <p>
          For Vendor support, contact{' '}
          <a href="mailto:vendors@foodrest.co.za" className="text-primary underline">vendors@foodrest.co.za</a>.
        </p>
      </LegalSection>
    </LegalPageLayout>
  );
}
