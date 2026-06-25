'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Loader2, Bike, Car, CheckCircle, ChevronRight, Upload } from 'lucide-react';
import { Input, Select, Textarea } from '@/components/ui/index';
import { toast } from '@/store/uiStore';
import { cn } from '@/lib/utils';
import Link from 'next/link';

const SA_CITIES = ['Johannesburg', 'Cape Town', 'Durban', 'Pretoria', 'Port Elizabeth', 'Bloemfontein', 'East London', 'Polokwane', 'Nelspruit', 'Kimberley'];
const VEHICLE_TYPES = [
  { value: 'BICYCLE',    label: '🚲 Bicycle', desc: 'Great for short distances' },
  { value: 'MOTORBIKE',  label: '🏍️ Motorbike / Scooter', desc: 'Most popular for food delivery' },
  { value: 'CAR',        label: '🚗 Car', desc: 'Larger orders, further distances' },
  { value: 'BAKKIE',     label: '🛻 Bakkie / Van', desc: 'Bulk and catering deliveries' },
  { value: 'ON_FOOT',    label: '🚶 On Foot', desc: 'Very short local distances only' },
];

const onboardingSchema = z.object({
  vehicleType: z.string().min(1, 'Select a vehicle type'),
  vehicleReg: z.string().optional(),
  licenseNumber: z.string().optional(),
  idNumber: z.string().min(13, 'Enter a valid SA ID number').max(13),
  currentCity: z.string().min(1, 'Select your operating city'),
  operatingRadius: z.number().min(1).max(100).default(10),
  bankName: z.string().min(1, 'Bank name required'),
  bankAccountNumber: z.string().min(5, 'Account number required'),
  bankAccountHolder: z.string().min(2, 'Account holder name required'),
  bankBranchCode: z.string().optional(),
});

type OnboardingInput = z.infer<typeof onboardingSchema>;

const STEPS = [
  { id: 1, label: 'Vehicle', icon: Bike },
  { id: 2, label: 'Personal', icon: CheckCircle },
  { id: 3, label: 'Banking', icon: CheckCircle },
];

export default function DriverOnboardingPage() {
  const { data: session } = useSession();
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [selectedVehicle, setSelectedVehicle] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formData, setFormData] = useState<Partial<OnboardingInput>>({});
  const [agreedToTerms, setAgreedToTerms] = useState(false);
  const [agreementError, setAgreementError] = useState(false);

  const { register, handleSubmit, formState: { errors }, watch, trigger } = useForm<OnboardingInput>({
    resolver: zodResolver(onboardingSchema),
    defaultValues: { operatingRadius: 10 },
  });

  const handleNext = async (fields: (keyof OnboardingInput)[]) => {
    const valid = await trigger(fields);
    if (valid) setStep(s => s + 1);
  };

  const onSubmit = async (data: OnboardingInput) => {
    if (!agreedToTerms) {
      setAgreementError(true);
      return;
    }
    if (!session) { router.push('/login'); return; }
    setSubmitting(true);
    try {
      const res = await fetch('/api/driver', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...data, vehicleType: selectedVehicle, acceptedAgreement: true }),
      });
      const json = await res.json();
      if (!json.success) throw new Error(json.error);
      toast.success('Application submitted!', 'Our team will review and get back to you within 24 hours.');
      router.push('/driver/dashboard');
    } catch (err: any) {
      toast.error('Submission failed', err.message);
    } finally { setSubmitting(false); }
  };

  return (
    <div className="min-h-screen bg-stone-50 flex flex-col">
      <header className="bg-dark text-white p-4 flex items-center gap-3">
        <div className="w-8 h-8 bg-primary rounded-xl flex items-center justify-center">
          <span className="font-bold">F</span>
        </div>
        <div>
          <p className="font-display font-bold">Foodrest Driver</p>
          <p className="text-xs text-white/60">Partner Application</p>
        </div>
      </header>

      <main className="flex-1 flex items-start justify-center py-10 px-4">
        <div className="w-full max-w-lg">
          {/* Progress */}
          <div className="flex items-center justify-center gap-2 mb-10">
            {STEPS.map((s, i) => (
              <div key={s.id} className="flex items-center">
                <div className={cn(
                  'flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-semibold',
                  step > s.id ? 'bg-green-100 text-green-700' :
                  step === s.id ? 'bg-primary text-white' :
                  'bg-stone-100 text-stone-400'
                )}>
                  {step > s.id ? <CheckCircle className="w-3.5 h-3.5" /> : <s.icon className="w-3.5 h-3.5" />}
                  {s.label}
                </div>
                {i < STEPS.length - 1 && <div className={cn('w-8 h-0.5 mx-1', step > s.id ? 'bg-green-300' : 'bg-stone-200')} />}
              </div>
            ))}
          </div>

          <form onSubmit={handleSubmit(onSubmit)}>
            {/* Step 1: Vehicle */}
            {step === 1 && (
              <div className="space-y-5">
                <div className="text-center mb-8">
                  <h1 className="font-display font-bold text-2xl text-stone-900 mb-2">What will you deliver with?</h1>
                  <p className="text-muted text-sm">Choose your primary delivery vehicle.</p>
                </div>
                <div className="space-y-3">
                  {VEHICLE_TYPES.map(v => (
                    <button
                      key={v.value}
                      type="button"
                      onClick={() => setSelectedVehicle(v.value)}
                      className={cn(
                        'w-full flex items-center gap-4 p-4 rounded-2xl border-2 text-left transition-all',
                        selectedVehicle === v.value ? 'border-primary bg-primary-50' : 'border-border bg-white hover:border-stone-300'
                      )}
                    >
                      <span className="text-2xl">{v.label.split(' ')[0]}</span>
                      <div>
                        <p className={cn('font-semibold text-sm', selectedVehicle === v.value ? 'text-primary' : 'text-stone-900')}>
                          {v.label.split(' ').slice(1).join(' ')}
                        </p>
                        <p className="text-xs text-muted">{v.desc}</p>
                      </div>
                      {selectedVehicle === v.value && <CheckCircle className="w-5 h-5 text-primary ml-auto flex-shrink-0" />}
                    </button>
                  ))}
                </div>
                {selectedVehicle !== 'BICYCLE' && selectedVehicle !== 'ON_FOOT' && (
                  <Input label="Vehicle Registration Number" placeholder="e.g. GP 123 456" {...register('vehicleReg')} />
                )}
                <div className="grid grid-cols-2 gap-3">
                  <Select
                    label="Operating City"
                    options={SA_CITIES.map(c => ({ value: c, label: c }))}
                    placeholder="Select city"
                    {...register('currentCity')}
                    error={errors.currentCity?.message as string}
                    required
                  />
                  <Input
                    type="number"
                    label="Delivery Radius (km)"
                    min={1} max={100}
                    {...register('operatingRadius', { valueAsNumber: true })}
                    hint="How far will you deliver?"
                  />
                </div>
                <button
                  type="button"
                  disabled={!selectedVehicle}
                  onClick={() => handleNext(['vehicleType', 'currentCity'])}
                  className="btn btn-primary btn-xl w-full group"
                >
                  Continue <ChevronRight className="w-5 h-5 transition-transform group-hover:translate-x-1" />
                </button>
              </div>
            )}

            {/* Step 2: Personal Details */}
            {step === 2 && (
              <div className="space-y-5">
                <div className="text-center mb-8">
                  <h1 className="font-display font-bold text-2xl text-stone-900 mb-2">Personal Details</h1>
                  <p className="text-muted text-sm">We need to verify your identity before you can start delivering.</p>
                </div>
                <div className="card p-5 space-y-4">
                  <Input
                    label="South African ID Number"
                    placeholder="8001015009087"
                    {...register('idNumber')}
                    error={errors.idNumber?.message as string}
                    required
                    hint="Your 13-digit SA ID number"
                  />
                  {selectedVehicle !== 'BICYCLE' && selectedVehicle !== 'ON_FOOT' && (
                    <Input
                      label="Driver's License Number"
                      placeholder="e.g. 7312155082082"
                      {...register('licenseNumber')}
                      hint="Required for motorbike, car, and bakkie"
                    />
                  )}
                  <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 text-xs text-amber-800">
                    📄 Document uploads: After your application is submitted, our team will contact you to verify your ID document and license. You can also upload them in your profile.
                  </div>
                </div>
                <div className="flex gap-3">
                  <button type="button" onClick={() => setStep(1)} className="btn btn-secondary btn-lg flex-none px-6">Back</button>
                  <button type="button" onClick={() => handleNext(['idNumber'])} className="btn btn-primary btn-lg flex-1 group">
                    Continue <ChevronRight className="w-5 h-5 transition-transform group-hover:translate-x-1" />
                  </button>
                </div>
              </div>
            )}

            {/* Step 3: Banking */}
            {step === 3 && (
              <div className="space-y-5">
                <div className="text-center mb-8">
                  <h1 className="font-display font-bold text-2xl text-stone-900 mb-2">Banking Details</h1>
                  <p className="text-muted text-sm">Your earnings will be paid directly to your bank account.</p>
                </div>
                <div className="card p-5 space-y-4">
                  <Input label="Bank Name" placeholder="e.g. FNB, Capitec, Absa" {...register('bankName')} error={errors.bankName?.message as string} required />
                  <Input label="Account Holder Name" placeholder="Full name as on account" {...register('bankAccountHolder')} error={errors.bankAccountHolder?.message as string} required />
                  <Input label="Account Number" placeholder="e.g. 62012345678" {...register('bankAccountNumber')} error={errors.bankAccountNumber?.message as string} required />
                  <Input label="Branch Code (optional)" placeholder="e.g. 250655" {...register('bankBranchCode')} />
                  <div className="bg-green-50 border border-green-200 rounded-xl p-3 text-xs text-green-800">
                    💳 Earnings are paid out weekly every Friday. You'll be able to track your earnings in your driver dashboard.
                  </div>
                </div>

                <div className="bg-stone-50 border border-border rounded-2xl p-4 text-sm">
                  <p className="font-semibold text-stone-900 mb-2">What happens next:</p>
                  <ol className="space-y-1 text-xs text-stone-600 list-decimal ml-4">
                    <li>Your application is reviewed within 24–48 hours</li>
                    <li>We'll contact you to verify your documents</li>
                    <li>Once approved, your driver account activates immediately</li>
                    <li>You start receiving delivery requests in your area</li>
                    <li>Earnings deposited every Friday</li>
                  </ol>
                </div>

                <label className="flex items-start gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={agreedToTerms}
                    onChange={(e) => { setAgreedToTerms(e.target.checked); if (e.target.checked) setAgreementError(false); }}
                    className="mt-0.5 w-4 h-4 accent-primary flex-shrink-0"
                  />
                  <span className="text-xs text-stone-600">
                    I confirm I will provide delivery services as an <strong>independent contractor</strong>, not
                    as an employee of Foodrest, and I agree to the{' '}
                    <Link href="/legal/driver-agreement" target="_blank" className="text-primary underline">Driver Partner Agreement</Link>{' '}
                    and <Link href="/legal/privacy" target="_blank" className="text-primary underline">Privacy Policy</Link>.
                  </span>
                </label>
                {agreementError && <p className="text-xs text-red-600">Please accept the Driver Partner Agreement to continue.</p>}

                <div className="flex gap-3">
                  <button type="button" onClick={() => setStep(2)} className="btn btn-secondary btn-lg flex-none px-6">Back</button>
                  <button type="submit" disabled={submitting} className="btn btn-primary btn-lg flex-1">
                    {submitting ? <><Loader2 className="w-5 h-5 animate-spin" /> Submitting…</> : 'Submit Application'}
                  </button>
                </div>
              </div>
            )}
          </form>
        </div>
      </main>
    </div>
  );
}
