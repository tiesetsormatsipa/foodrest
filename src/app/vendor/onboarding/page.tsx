'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import Link from 'next/link';
import { Check, ChevronRight, Loader2, Store, MapPin, Settings } from 'lucide-react';
import { onboardingStep1Schema, onboardingStep2Schema, onboardingStep3Schema } from '@/lib/validations';
import { Input, Textarea, Select, Toggle } from '@/components/ui/index';
import { toast } from '@/store/uiStore';
import { cn } from '@/lib/utils';

const SA_PROVINCES = ['Gauteng', 'Western Cape', 'KwaZulu-Natal', 'Eastern Cape', 'Limpopo', 'Mpumalanga', 'North West', 'Northern Cape', 'Free State'];
const BUSINESS_TYPES = ['Kota / Sphatlo Shop', 'Braai Spot', 'Home Kitchen', 'Takeaway / Fast Food', 'Street Food', 'Catering Business', 'Sit-down Restaurant', 'Bakery / Confectionery', 'Other'];

const STEPS = [
  { id: 1, label: 'Your Business', icon: Store },
  { id: 2, label: 'Location',      icon: MapPin },
  { id: 3, label: 'Services',      icon: Settings },
];

export default function VendorOnboardingPage() {
  const { data: session } = useSession();
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [formData, setFormData] = useState<any>({});
  const [categories, setCategories] = useState<any[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [categoriesLoaded, setCategoriesLoaded] = useState(false);
  const [agreedToTerms, setAgreedToTerms] = useState(false);
  const [agreementError, setAgreementError] = useState(false);

  useEffect(() => {
    if (categoriesLoaded) return;
    setCategoriesLoaded(true);
    fetch('/api/admin/categories')
      .then(r => r.json())
      .then(j => { if (j.success) setCategories(j.data); })
      .catch(() => toast.error('Could not load categories'));
  }, [categoriesLoaded]);

  // Step 1 form
  const step1 = useForm({ resolver: zodResolver(onboardingStep1Schema), defaultValues: formData });
  const step2 = useForm({ resolver: zodResolver(onboardingStep2Schema), defaultValues: formData });
  const step3 = useForm({
    resolver: zodResolver(onboardingStep3Schema),
    defaultValues: { deliveryEnabled: true, pickupEnabled: true, deliveryFee: 25, minOrderAmount: 50, avgPrepTime: 30, maxDeliveryRadius: 10, quotationLeadTime: 48, ...formData },
  });

  const deliveryEnabled = step3.watch('deliveryEnabled');
  const pickupEnabled = step3.watch('pickupEnabled');

  const handleStep1 = step1.handleSubmit(data => {
    setFormData((prev: Record<string, unknown>) => ({ ...prev, ...data }));
    setStep(2);
  });

  const handleStep2 = step2.handleSubmit(data => {
    setFormData((prev: Record<string, unknown>) => ({ ...prev, ...data }));
    setStep(3);
  });

  const handleStep3 = step3.handleSubmit(async data => {
    if (!agreedToTerms) {
      setAgreementError(true);
      return;
    }
    const allData = { ...formData, ...data };
    setSubmitting(true);
    try {
      const res = await fetch('/api/restaurants', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...allData, acceptedAgreement: true }),
      });
      const json = await res.json();
      if (!json.success) throw new Error(json.error);
      toast.success('Restaurant created!', 'Your application is under review — usually within 24 hours.');
      router.push('/vendor/dashboard');
    } catch (err: any) {
      toast.error('Submission failed', err.message);
    } finally { setSubmitting(false); }
  });

  return (
    <div className="min-h-screen bg-stone-50 flex flex-col">
      {/* Header */}
      <header className="bg-white border-b border-border">
        <div className="section-container flex items-center justify-between h-16">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-primary rounded-xl flex items-center justify-center">
              <span className="text-white font-bold">F</span>
            </div>
            <span className="font-display font-bold text-stone-900">Foodrest</span>
          </div>
          <span className="text-sm text-muted">Restaurant Setup</span>
        </div>
      </header>

      <main className="flex-1 flex items-start justify-center py-10 px-4">
        <div className="w-full max-w-lg">
          {/* Progress steps */}
          <div className="flex items-center justify-center gap-2 mb-10">
            {STEPS.map((s, i) => (
              <div key={s.id} className="flex items-center">
                <div className={cn(
                  'flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-semibold transition-all',
                  step > s.id ? 'bg-green-100 text-green-700' :
                  step === s.id ? 'bg-primary text-white' :
                  'bg-stone-100 text-stone-400'
                )}>
                  {step > s.id ? <Check className="w-3.5 h-3.5" /> : <s.icon className="w-3.5 h-3.5" />}
                  <span className="hidden sm:inline">{s.label}</span>
                  <span className="sm:hidden">{s.id}</span>
                </div>
                {i < STEPS.length - 1 && <div className={cn('w-8 h-0.5 mx-1', step > s.id ? 'bg-green-300' : 'bg-stone-200')} />}
              </div>
            ))}
          </div>

          {/* Step 1: Business Info */}
          {step === 1 && (
            <form onSubmit={handleStep1} className="space-y-5">
              <div className="text-center mb-8">
                <h1 className="font-display font-bold text-2xl text-stone-900 mb-2">Tell us about your business</h1>
                <p className="text-muted text-sm">This is what customers will see on your profile.</p>
              </div>

              <div className="card p-5 space-y-4">
                <Input label="Business Name" placeholder="e.g. Mama Joyce's Kitchen" {...step1.register('businessName')} error={step1.formState.errors.businessName?.message as string | undefined} required />
                <Input label="Tagline" placeholder="e.g. Real home cooking, straight from Soweto" {...step1.register('tagline')} hint="Optional — a short catchy phrase" />
                <Textarea label="About Your Business" placeholder="Tell customers what you sell, your story, and what makes your food special. The more detail, the better." rows={4} {...step1.register('description')} error={step1.formState.errors.description?.message as string | undefined} required />
                <Select
                  label="Business Category"
                  options={categories.map(c => ({ value: c.id, label: `${c.icon} ${c.name}` }))}
                  placeholder="Select a category"
                  {...step1.register('categoryId')}
                  error={step1.formState.errors.categoryId?.message as string | undefined}
                  required
                />
                <Select
                  label="Business Type"
                  options={BUSINESS_TYPES.map(t => ({ value: t, label: t }))}
                  placeholder="Select business type"
                  {...step1.register('businessType')}
                  error={step1.formState.errors.businessType?.message as string | undefined}
                  required
                />
                <div className="grid grid-cols-2 gap-3">
                  <Input label="Phone Number" type="tel" placeholder="+27 71 234 5678" {...step1.register('phone')} error={step1.formState.errors.phone?.message as string | undefined} required />
                  <Input label="Business Email" type="email" placeholder="you@business.co.za" {...step1.register('email')} error={step1.formState.errors.email?.message as string | undefined} required />
                </div>
                <Input label="Website (optional)" type="url" placeholder="https://..." {...step1.register('website')} />
              </div>

              <button type="submit" className="btn btn-primary btn-xl w-full group">
                Continue <ChevronRight className="w-5 h-5 transition-transform group-hover:translate-x-1" />
              </button>
            </form>
          )}

          {/* Step 2: Location */}
          {step === 2 && (
            <form onSubmit={handleStep2} className="space-y-5">
              <div className="text-center mb-8">
                <h1 className="font-display font-bold text-2xl text-stone-900 mb-2">Where are you located?</h1>
                <p className="text-muted text-sm">Used for location-based discovery and delivery calculations.</p>
              </div>

              <div className="card p-5 space-y-4">
                <Input label="Street Address" placeholder="e.g. 142 Main Street" {...step2.register('address')} error={step2.formState.errors.address?.message as string | undefined} required />
                <div className="grid grid-cols-2 gap-3">
                  <Input label="Suburb / Township" placeholder="e.g. Soweto" {...step2.register('suburb')} />
                  <Input label="City / Town" placeholder="e.g. Johannesburg" {...step2.register('city')} error={step2.formState.errors.city?.message as string | undefined} required />
                </div>
                <Select
                  label="Province"
                  options={SA_PROVINCES.map(p => ({ value: p, label: p }))}
                  placeholder="Select province"
                  {...step2.register('province')}
                  error={step2.formState.errors.province?.message as string | undefined}
                  required
                />
                <Input label="Postal Code (optional)" placeholder="e.g. 1804" {...step2.register('postalCode')} />
              </div>

              <div className="flex gap-3">
                <button type="button" onClick={() => setStep(1)} className="btn btn-secondary btn-lg flex-none px-6">Back</button>
                <button type="submit" className="btn btn-primary btn-lg flex-1 group">
                  Continue <ChevronRight className="w-5 h-5 transition-transform group-hover:translate-x-1" />
                </button>
              </div>
            </form>
          )}

          {/* Step 3: Services */}
          {step === 3 && (
            <form onSubmit={handleStep3} className="space-y-5">
              <div className="text-center mb-8">
                <h1 className="font-display font-bold text-2xl text-stone-900 mb-2">Services & Pricing</h1>
                <p className="text-muted text-sm">Configure how customers can order from you.</p>
              </div>

              <div className="card p-5 space-y-4">
                <div className="space-y-3">
                  <Toggle
                    checked={deliveryEnabled}
                    onChange={v => step3.setValue('deliveryEnabled', v)}
                    label="Offer Delivery"
                    description="Customers can request delivery to their address"
                  />
                  <Toggle
                    checked={pickupEnabled}
                    onChange={v => step3.setValue('pickupEnabled', v)}
                    label="Offer Pickup / Collection"
                    description="Customers can come to you to collect their order"
                  />
                </div>

                {step3.formState.errors.deliveryEnabled && (
                  <p className="text-xs text-red-600">{String(step3.formState.errors.deliveryEnabled.message ?? '')}</p>
                )}

                <div className="border-t border-border pt-4 space-y-3">
                  {deliveryEnabled && (
                    <>
                      <Input type="number" label="Base Delivery Fee (R)" step="0.50" min="0" {...step3.register('deliveryFee', { valueAsNumber: true })} hint="Customers pay this for delivery" />
                      <Input type="number" label="Max Delivery Radius (km)" step="0.5" min="0.5" {...step3.register('maxDeliveryRadius', { valueAsNumber: true })} />
                    </>
                  )}
                  <Input type="number" label="Minimum Order Amount (R)" step="1" min="0" {...step3.register('minOrderAmount', { valueAsNumber: true })} />
                  <Input type="number" label="Average Prep Time (minutes)" step="5" min="5" max="240" {...step3.register('avgPrepTime', { valueAsNumber: true })} hint="How long does it take to prepare an average order?" />
                  <Input type="number" label="Quotation Lead Time (hours)" step="1" min="1" {...step3.register('quotationLeadTime', { valueAsNumber: true })} hint="Minimum hours before an event that you need for quotation requests" />
                </div>
              </div>

              <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 text-sm text-amber-800">
                <p className="font-semibold mb-1">What happens next:</p>
                <ul className="space-y-1 text-xs text-amber-700 list-disc ml-4">
                  <li>Your application goes to our review team</li>
                  <li>We verify your details within 24 hours</li>
                  <li>Once approved, you'll be live and visible to customers</li>
                  <li>You can complete your menu and profile while waiting</li>
                </ul>
              </div>

              <label className="flex items-start gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={agreedToTerms}
                  onChange={(e) => { setAgreedToTerms(e.target.checked); if (e.target.checked) setAgreementError(false); }}
                  className="mt-0.5 w-4 h-4 accent-primary flex-shrink-0"
                />
                <span className="text-xs text-stone-600">
                  I confirm my business complies with applicable South African food safety regulations, and I
                  agree to the{' '}
                  <Link href="/legal/vendor-agreement" target="_blank" className="text-primary underline">Vendor Agreement</Link>{' '}
                  and <Link href="/legal/privacy" target="_blank" className="text-primary underline">Privacy Policy</Link>.
                </span>
              </label>
              {agreementError && <p className="text-xs text-red-600">Please accept the Vendor Agreement to continue.</p>}

              <div className="flex gap-3">
                <button type="button" onClick={() => setStep(2)} className="btn btn-secondary btn-lg flex-none px-6">Back</button>
                <button type="submit" disabled={submitting} className="btn btn-primary btn-lg flex-1">
                  {submitting ? <><Loader2 className="w-5 h-5 animate-spin" /> Submitting…</> : 'Submit Application'}
                </button>
              </div>
            </form>
          )}
        </div>
      </main>
    </div>
  );
}
