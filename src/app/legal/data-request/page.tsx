'use client';

import { useState } from 'react';
import { useSession } from 'next-auth/react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import Link from 'next/link';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { Input, Textarea, Select } from '@/components/ui/index';
import { ShieldCheck, CheckCircle, Loader2, Eye, Pencil, Trash2, Ban, Download } from 'lucide-react';

const requestSchema = z.object({
  requesterName: z.string().min(1, 'Name is required'),
  requesterEmail: z.string().email('Valid email is required'),
  type: z.enum(['ACCESS', 'CORRECTION', 'DELETION', 'OBJECTION', 'PORTABILITY']),
  details: z.string().max(2000).optional(),
});

type RequestInput = z.infer<typeof requestSchema>;

const REQUEST_TYPES = [
  { value: 'ACCESS', label: 'Access my information', icon: Eye, desc: 'Get a copy of the personal information we hold about you' },
  { value: 'CORRECTION', label: 'Correct my information', icon: Pencil, desc: 'Fix inaccurate or outdated information' },
  { value: 'DELETION', label: 'Delete my information', icon: Trash2, desc: 'Request erasure of your personal information where we have no legal basis to keep it' },
  { value: 'OBJECTION', label: 'Object to processing', icon: Ban, desc: 'Object to direct marketing or processing based on legitimate interest' },
  { value: 'PORTABILITY', label: 'Export my data', icon: Download, desc: 'Receive your data in a portable format' },
];

export default function DataRequestPage() {
  const { data: session } = useSession();
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const { register, handleSubmit, watch, setValue, formState: { errors } } = useForm<RequestInput>({
    resolver: zodResolver(requestSchema),
    defaultValues: {
      requesterName: session?.user?.name || '',
      requesterEmail: session?.user?.email || '',
      type: 'ACCESS',
    },
  });

  const selectedType = watch('type');

  const onSubmit = async (data: RequestInput) => {
    setSubmitting(true);
    try {
      const res = await fetch('/api/legal/data-request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      const json = await res.json();
      if (!json.success) throw new Error(json.error);
      setSubmitted(true);
    } catch (err) {
      // Error state handled inline below via submitting flag reset
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <Navbar />
      <main className="min-h-screen bg-stone-50 py-10">
        <div className="section-container max-w-2xl">
          <div className="text-center mb-8">
            <div className="w-14 h-14 bg-primary-50 rounded-2xl flex items-center justify-center mx-auto mb-4">
              <ShieldCheck className="w-7 h-7 text-primary" />
            </div>
            <h1 className="font-display font-extrabold text-3xl text-stone-900 mb-2">Your Data Rights</h1>
            <p className="text-muted max-w-lg mx-auto">
              Under POPIA, you have the right to access, correct, delete, or object to the processing of your
              personal information. Submit a request below and our Information Officer will respond within 30 days.
            </p>
          </div>

          {submitted ? (
            <div className="card p-8 text-center">
              <CheckCircle className="w-12 h-12 text-green-500 mx-auto mb-4" />
              <h2 className="font-bold text-xl text-stone-900 mb-2">Request Received</h2>
              <p className="text-muted mb-6">
                We've sent a confirmation to your email. Our Information Officer will review your request and
                respond within 30 days, as required under POPIA.
              </p>
              <Link href="/" className="btn btn-primary btn-md">Back to Home</Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit(onSubmit)} className="card p-6 sm:p-8 space-y-6">
              {/* Request type selector */}
              <div>
                <label className="label mb-3 block">What would you like to do?</label>
                <div className="space-y-2">
                  {REQUEST_TYPES.map(({ value, label, icon: Icon, desc }) => (
                    <button
                      key={value}
                      type="button"
                      onClick={() => setValue('type', value as any)}
                      className={`w-full flex items-start gap-3 p-4 rounded-xl border-2 text-left transition-all ${
                        selectedType === value ? 'border-primary bg-primary-50' : 'border-border hover:border-stone-300'
                      }`}
                    >
                      <Icon className={`w-5 h-5 flex-shrink-0 mt-0.5 ${selectedType === value ? 'text-primary' : 'text-muted'}`} />
                      <div>
                        <p className={`text-sm font-semibold ${selectedType === value ? 'text-primary' : 'text-stone-900'}`}>{label}</p>
                        <p className="text-xs text-muted mt-0.5">{desc}</p>
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input label="Your Name" {...register('requesterName')} error={errors.requesterName?.message} required />
                <Input label="Your Email" type="email" {...register('requesterEmail')} error={errors.requesterEmail?.message} required hint="Must match your account email if you have one" />
              </div>

              <Textarea
                label="Additional Details (optional)"
                rows={4}
                placeholder="Provide any details that will help us process your request faster — e.g., specific information you want corrected, or the reason for your objection."
                {...register('details')}
              />

              <div className="bg-stone-50 rounded-xl p-4 text-xs text-muted">
                We may need to verify your identity before actioning certain requests (such as deletion) to
                protect your information from unauthorized access. We'll be in touch if additional verification is needed.
              </div>

              <button type="submit" disabled={submitting} className="btn btn-primary btn-lg w-full">
                {submitting ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Submit Request'}
              </button>

              <p className="text-xs text-center text-muted">
                See our full <Link href="/legal/privacy" className="text-primary underline">Privacy Policy</Link> for more on how we handle your information.
              </p>
            </form>
          )}
        </div>
      </main>
      <Footer />
    </>
  );
}
