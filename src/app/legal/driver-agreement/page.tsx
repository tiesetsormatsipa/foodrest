import type { Metadata } from 'next';
import Link from 'next/link';
import { LegalPageLayout, LegalSection } from '@/components/legal/LegalPageLayout';

export const metadata: Metadata = {
  title: 'Driver Partner Agreement | Foodrest',
  description: 'Terms governing independent delivery partners on the Foodrest platform.',
};

const LAST_UPDATED = '19 June 2026';

export default function DriverAgreementPage() {
  return (
    <LegalPageLayout title="Driver Partner Agreement" lastUpdated={LAST_UPDATED}>
      <p className="text-sm text-muted italic">
        This Driver Partner Agreement applies in addition to our general{' '}
        <Link href="/legal/terms" className="text-primary underline">Terms & Conditions</Link> to any
        individual ("Driver", "Driver Partner") who registers to provide delivery services through the
        Foodrest Platform.
      </p>

      <LegalSection title="1. Independent Contractor Status">
        <p>
          You acknowledge and agree that you provide delivery services as an <strong>independent
          contractor</strong> and not as an employee, worker, agent, or partner of Foodrest. This means:
        </p>
        <ul className="list-disc ml-5 space-y-2">
          <li>You are free to choose when, whether, and how often you make yourself available to accept delivery requests.</li>
          <li>You are not required to wear a uniform, work exclusively for Foodrest, or accept any minimum number of deliveries.</li>
          <li>You are responsible for your own tax registration and obligations (including provisional tax as a self-employed individual, where applicable under SARS requirements) on income earned through the Platform.</li>
          <li>You are not entitled to employee benefits such as paid leave, UIF contributions made on your behalf, or notice pay, as these apply to employment relationships, not independent contracting arrangements.</li>
          <li>You are responsible for your own vehicle, fuel, maintenance, and any applicable licensing or insurance costs.</li>
        </ul>
        <p>
          This Agreement does not create, and is not intended to create, an employment relationship,
          partnership, or joint venture between you and Foodrest.
        </p>
      </LegalSection>

      <LegalSection title="2. Eligibility Requirements">
        <ul className="list-disc ml-5 space-y-2">
          <li>You must be at least 18 years old.</li>
          <li>You must hold a valid South African ID and, where using a motorized vehicle, a valid driver's license appropriate to that vehicle class.</li>
          <li>You must have access to a roadworthy vehicle (bicycle, motorbike, car, or bakkie) suitable for food delivery.</li>
          <li>You must complete Foodrest's verification process, which may include identity and license document checks.</li>
          <li>Foodrest reserves the right to decline or revoke approval for any applicant who does not meet our verification or safety standards.</li>
        </ul>
      </LegalSection>

      <LegalSection title="3. How Delivery Requests Work">
        <ul className="list-disc ml-5 space-y-2">
          <li>When you set your status to "Online," you may receive delivery requests for orders near your location.</li>
          <li>You may accept or decline any delivery request — there is no penalty for declining a request.</li>
          <li>Once you accept a delivery, you agree to collect the order from the Vendor and deliver it to the Customer's specified address within a reasonable time.</li>
          <li>You must use the Platform's GPS tracking while actively online and on a delivery, so Customers and Vendors can see accurate delivery progress.</li>
        </ul>
      </LegalSection>

      <LegalSection title="4. Earnings and Payment">
        <ul className="list-disc ml-5 space-y-2">
          <li>You earn a fee for each completed delivery, calculated based on distance and displayed to you before you accept a request.</li>
          <li>Foodrest currently retains a 20% platform fee from each delivery fee, with the remaining 80% paid to you. This split may be adjusted with reasonable advance notice.</li>
          <li>100% of any Customer tips (where enabled) are paid to you.</li>
          <li>Earnings are paid out on a weekly basis (currently every Friday) to your nominated bank account, provided your account has reached the minimum payout threshold.</li>
          <li>You are responsible for declaring this income to SARS and paying any applicable tax as a self-employed individual.</li>
        </ul>
      </LegalSection>

      <LegalSection title="5. Vehicle, Safety, and Conduct">
        <ul className="list-disc ml-5 space-y-2">
          <li>You must operate your vehicle safely and in compliance with the National Road Traffic Act and all applicable road regulations.</li>
          <li>You are responsible for your own vehicle insurance. Foodrest does not provide vehicle insurance coverage for Driver Partners.</li>
          <li>You must handle food hygienically during transport and avoid actions that could contaminate or damage orders.</li>
          <li>You must treat Customers, Vendors, and Foodrest support staff with respect. Abusive, threatening, or discriminatory conduct is grounds for immediate suspension.</li>
          <li>You must not consume alcohol or any substance that impairs your ability to safely operate a vehicle while delivering.</li>
        </ul>
      </LegalSection>

      <LegalSection title="6. Ratings and Performance">
        <p>
          Customers may rate their delivery experience after each order. Consistently low ratings, a high
          rate of failed/canceled deliveries after acceptance, or substantiated safety complaints may result
          in temporary or permanent suspension from the Platform, following a reasonable opportunity to
          respond where practicable.
        </p>
      </LegalSection>

      <LegalSection title="7. Liability and Insurance">
        <p>
          You are solely responsible for any loss, damage, injury, or liability arising from your operation
          of a vehicle while delivering, except to the extent caused by Foodrest's gross negligence or willful
          misconduct. You are strongly encouraged to maintain appropriate personal accident and vehicle
          insurance, as Foodrest does not provide this coverage.
        </p>
      </LegalSection>

      <LegalSection title="8. Suspension and Termination">
        <p>
          Either you or Foodrest may end this arrangement at any time, for any reason, by deactivating your
          driver account. Foodrest may immediately suspend your account without notice in cases of suspected
          fraud, safety violations, or serious misconduct, pending investigation.
        </p>
      </LegalSection>

      <LegalSection title="9. Data and Location Tracking">
        <p>
          While you are online and accepting deliveries, the Platform collects your live location to
          facilitate delivery tracking and matching with nearby orders. This tracking stops when you go
          offline. See our{' '}
          <Link href="/legal/privacy" className="text-primary underline">Privacy Policy</Link> for full
          details on how this data is used and protected.
        </p>
      </LegalSection>

      <LegalSection title="10. Governing Law">
        <p>This Agreement is governed by the laws of the Republic of South Africa.</p>
      </LegalSection>

      <LegalSection title="11. Contact Us">
        <p>
          For Driver Partner support, contact{' '}
          <a href="mailto:drivers@foodrest.co.za" className="text-primary underline">drivers@foodrest.co.za</a>.
        </p>
      </LegalSection>
    </LegalPageLayout>
  );
}
