import type { Metadata } from 'next';
import Link from 'next/link';
import { LegalPageLayout, LegalSection } from '@/components/legal/LegalPageLayout';
import { Clock, CheckCircle, XCircle } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Refund & Cancellation Policy | Foodrest',
  description: 'When and how you can cancel an order or request a refund on Foodrest.',
};

const LAST_UPDATED = '19 June 2026';

export default function RefundPolicyPage() {
  return (
    <LegalPageLayout title="Refund & Cancellation Policy" lastUpdated={LAST_UPDATED}>
      <p className="text-sm text-muted italic">
        Because food is prepared fresh and often immediately upon order confirmation, refund eligibility
        depends heavily on order status. This policy explains exactly when a refund applies.
      </p>

      <LegalSection title="1. Standard Orders">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 not-prose mb-4">
          <div className="bg-green-50 border border-green-200 rounded-xl p-4">
            <CheckCircle className="w-5 h-5 text-green-600 mb-2" />
            <p className="font-semibold text-sm text-green-800">Full Refund</p>
            <p className="text-xs text-green-700 mt-1">Order still "Pending" — Vendor hasn't confirmed yet</p>
          </div>
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-4">
            <Clock className="w-5 h-5 text-amber-600 mb-2" />
            <p className="font-semibold text-sm text-amber-800">Case-by-Case</p>
            <p className="text-xs text-amber-700 mt-1">Order "Confirmed" or "Preparing" — contact support immediately</p>
          </div>
          <div className="bg-red-50 border border-red-200 rounded-xl p-4">
            <XCircle className="w-5 h-5 text-red-600 mb-2" />
            <p className="font-semibold text-sm text-red-800">No Refund</p>
            <p className="text-xs text-red-700 mt-1">Order "Out for Delivery" or "Completed"</p>
          </div>
        </div>
        <ul className="list-disc ml-5 space-y-2">
          <li>If you cancel before the Vendor confirms your order, you receive a full refund automatically.</li>
          <li>If the Vendor rejects your order (e.g., they're closed or out of stock), you receive a full automatic refund.</li>
          <li>Once a Vendor begins preparing your order, cancellation is at the Vendor's discretion — food preparation has already incurred a cost. Contact support immediately if you need to cancel at this stage.</li>
          <li>Orders that have been delivered or marked "Completed" are not eligible for cancellation, but may be eligible for a quality-related refund (see Section 2).</li>
        </ul>
      </LegalSection>

      <LegalSection title="2. Quality or Order Issues">
        <p>If your order arrives incorrect, incomplete, or with a genuine food quality issue, you may request a refund or partial refund within <strong>24 hours</strong> of delivery by:</p>
        <ul className="list-disc ml-5 space-y-2">
          <li>Contacting Foodrest support at <a href="mailto:support@foodrest.co.za" className="text-primary underline">support@foodrest.co.za</a> with your order number, a description of the issue, and photos where possible.</li>
          <li>Our support team will review the claim with the Vendor and, where appropriate, issue a full or partial refund to your original payment method, or a Foodrest credit.</li>
        </ul>
        <p>
          We assess these requests in good faith but reserve the right to decline claims that appear fraudulent
          or unsubstantiated.
        </p>
      </LegalSection>

      <LegalSection title="3. Late or Non-Delivery">
        <p>
          If your order significantly exceeds the estimated delivery time, or never arrives, contact support.
          Depending on the cause (Driver issue, Vendor delay, or address issue), you may be entitled to a full
          refund, partial refund, or delivery fee waiver.
        </p>
      </LegalSection>

      <LegalSection title="4. Quotation & Bulk Orders">
        <p>
          Quotations for events and bulk orders follow a different cancellation structure due to advance
          preparation commitments:
        </p>
        <ul className="list-disc ml-5 space-y-2">
          <li><strong>Before acceptance:</strong> You may cancel a pending quotation request at any time with no charge.</li>
          <li><strong>After acceptance, before payment:</strong> You may cancel with no charge, as no payment has been made.</li>
          <li><strong>After payment:</strong> Cancellation terms depend on how close the cancellation is to the scheduled event date, as agreed with the specific Vendor. As a general guideline:
            <ul className="list-disc ml-5 mt-2 space-y-1">
              <li>More than 7 days before the event: full refund minus a 5% processing fee</li>
              <li>3–7 days before the event: 50% refund</li>
              <li>Less than 3 days before the event: no refund, as the Vendor has likely already purchased ingredients and allocated staff</li>
            </ul>
          </li>
        </ul>
        <p>Individual Vendors may offer more generous terms at their discretion — check your quotation confirmation for specific terms.</p>
      </LegalSection>

      <LegalSection title="5. How Refunds Are Processed">
        <ul className="list-disc ml-5 space-y-2">
          <li>Approved refunds are issued to your original payment method within 5–10 business days, depending on your bank or payment provider's processing times.</li>
          <li>If a refund is issued as Foodrest credit, it will be available in your account immediately and can be applied to future orders.</li>
        </ul>
      </LegalSection>

      <LegalSection title="6. Your Rights Under the Consumer Protection Act">
        <p>
          This policy operates alongside, and does not limit, your statutory rights under the Consumer
          Protection Act 68 of 2008. Nothing in this policy excludes any right you have to a refund, repair,
          or replacement where goods are defective or not of the quality reasonably expected.
        </p>
      </LegalSection>

      <LegalSection title="7. Contact Us">
        <p>
          To request a refund or report an order issue, email{' '}
          <a href="mailto:support@foodrest.co.za" className="text-primary underline">support@foodrest.co.za</a> with
          your order number. See also our full <Link href="/legal/terms" className="text-primary underline">Terms & Conditions</Link>.
        </p>
      </LegalSection>
    </LegalPageLayout>
  );
}
