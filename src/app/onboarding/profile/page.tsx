'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Loader2, User } from 'lucide-react';
import { Input } from '@/components/ui/index';
import { toast } from '@/store/uiStore';

const profileSchema = z.object({
  name: z.string().min(2, 'Please enter your full name').max(80),
  email: z.string().email('Enter a valid email').optional().or(z.literal('')),
});

type ProfileInput = z.infer<typeof profileSchema>;

export default function ProfileOnboardingPage() {
  const router = useRouter();
  const { update } = useSession();
  const [submitting, setSubmitting] = useState(false);

  const { register, handleSubmit, formState: { errors } } = useForm<ProfileInput>({
    resolver: zodResolver(profileSchema),
  });

  const onSubmit = async (data: ProfileInput) => {
    setSubmitting(true);
    try {
      const res = await fetch('/api/onboarding/profile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      const json = await res.json();
      if (!json.success) throw new Error(json.error);

      await update();
      router.push('/onboarding/address');
    } catch (err: any) {
      toast.error('Could not save profile', err.message);
    } finally { setSubmitting(false); }
  };

  return (
    <div className="min-h-screen bg-stone-50 flex items-center justify-center p-4">
      <div className="w-full max-w-sm">
        <div className="text-center mb-8">
          <div className="w-14 h-14 bg-primary-50 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <User className="w-7 h-7 text-primary" />
          </div>
          <h1 className="font-display font-bold text-xl text-stone-900 mb-1">What should we call you?</h1>
          <p className="text-sm text-muted">Just a couple of quick details to get started.</p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="card p-6 space-y-4">
          <Input
            label="Full Name"
            placeholder="e.g. Lerato Mokoena"
            autoFocus
            {...register('name')}
            error={errors.name?.message}
            required
          />
          <Input
            label="Email (optional)"
            type="email"
            placeholder="you@example.com"
            {...register('email')}
            error={errors.email?.message}
            hint="We'll send order receipts here if provided"
          />

          <button type="submit" disabled={submitting} className="btn btn-primary btn-lg w-full">
            {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Continue'}
          </button>
        </form>
      </div>
    </div>
  );
}
