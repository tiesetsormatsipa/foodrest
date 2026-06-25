'use client';

import { useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { signIn } from 'next-auth/react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Eye, EyeOff, Loader2, AlertCircle, CheckCircle } from 'lucide-react';
import { registerSchema, type RegisterInput } from '@/lib/validations';
import { Input } from '@/components/ui/index';
import { cn } from '@/lib/utils';

export default function RegisterPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const asVendor = searchParams.get('vendor') === 'true';
  const callbackUrl = searchParams.get('callbackUrl');
  const prefillEmail = searchParams.get('email');

  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [acceptTerms, setAcceptTerms] = useState(false);
  const [termsError, setTermsError] = useState(false);

  const { register, handleSubmit, watch, formState: { errors } } = useForm<RegisterInput>({
    resolver: zodResolver(registerSchema),
    defaultValues: prefillEmail ? { email: prefillEmail } : undefined,
  });

  const password = watch('password', '');
  const passwordChecks = {
    length: password.length >= 8,
    upper: /[A-Z]/.test(password),
    number: /[0-9]/.test(password),
  };

  const onSubmit = async (data: RegisterInput) => {
    if (!acceptTerms) {
      setTermsError(true);
      return;
    }
    setTermsError(false);
    setIsLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: data.name,
          email: data.email.toLowerCase().trim(),
          phone: data.phone,
          password: data.password,
          role: asVendor ? 'VENDOR' : 'CUSTOMER',
          acceptTerms: true,
        }),
      });

      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Registration failed');

      // Auto sign in
      const signInResult = await signIn('credentials', {
        email: data.email.toLowerCase().trim(),
        password: data.password,
        redirect: false,
      });

      if (signInResult?.error) { throw new Error('Account created but sign-in failed. Please log in manually.'); }

      const redirectTo = callbackUrl || (asVendor ? '/vendor/onboarding' : '/dashboard');
      router.push(redirectTo);
      router.refresh();
    } catch (err: any) {
      setError(err.message);
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-stone-50 flex items-center justify-center p-4">
      <div className="w-full max-w-sm">
        {/* Logo */}
        <div className="text-center mb-8">
          <Link href="/" className="inline-flex items-center gap-2">
            <div className="w-10 h-10 bg-primary rounded-2xl flex items-center justify-center">
              <span className="text-white font-bold text-xl">F</span>
            </div>
            <span className="font-display font-bold text-2xl text-stone-900">Foodrest</span>
          </Link>
          <h1 className="font-display font-bold text-xl text-stone-900 mt-6 mb-1">
            {asVendor ? 'List your food business' : 'Create your account'}
          </h1>
          <p className="text-sm text-muted">
            {asVendor ? 'Join hundreds of local food businesses' : 'Start ordering from local restaurants'}
          </p>
        </div>

        {/* Role toggle */}
        <div className="flex bg-stone-100 rounded-xl p-1 mb-5">
          <Link href="/register" className={cn('flex-1 text-center py-2 rounded-lg text-sm font-medium transition-all', !asVendor ? 'bg-white shadow-sm text-stone-900' : 'text-muted')}>
            Customer
          </Link>
          <Link href="/register?vendor=true" className={cn('flex-1 text-center py-2 rounded-lg text-sm font-medium transition-all', asVendor ? 'bg-white shadow-sm text-stone-900' : 'text-muted')}>
            Vendor / Business
          </Link>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 rounded-xl p-3 mb-4 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-red-500 flex-shrink-0 mt-0.5" />
            <p className="text-sm text-red-700">{error}</p>
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="card p-6 space-y-4">
          <Input label="Full name" placeholder="Your full name" autoComplete="name" {...register('name')} error={errors.name?.message} required />
          <Input label="Email address" type="email" placeholder="you@example.com" autoComplete="email" {...register('email')} error={errors.email?.message} required />
          <Input label="Phone number" type="tel" placeholder="+27 71 234 5678" autoComplete="tel" {...register('phone')} error={errors.phone?.message} hint="Optional — used for order notifications" />

          <div>
            <Input
              label="Password"
              type={showPassword ? 'text' : 'password'}
              placeholder="Create a strong password"
              autoComplete="new-password"
              {...register('password')}
              error={errors.password?.message}
              required
              rightElement={
                <button type="button" onClick={() => setShowPassword(!showPassword)} className="text-muted hover:text-stone-700 transition-colors">
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              }
            />
            {password && (
              <div className="mt-2 space-y-1">
                {[
                  { check: passwordChecks.length, label: 'At least 8 characters' },
                  { check: passwordChecks.upper, label: 'One uppercase letter' },
                  { check: passwordChecks.number, label: 'One number' },
                ].map(({ check, label }) => (
                  <div key={label} className={cn('flex items-center gap-1.5 text-xs', check ? 'text-green-600' : 'text-stone-400')}>
                    <CheckCircle className={cn('w-3 h-3', check ? 'text-green-500' : 'text-stone-200')} />
                    {label}
                  </div>
                ))}
              </div>
            )}
          </div>

          <Input
            label="Confirm password"
            type={showPassword ? 'text' : 'password'}
            placeholder="Re-enter your password"
            autoComplete="new-password"
            {...register('confirmPassword')}
            error={errors.confirmPassword?.message}
            required
          />

          {asVendor && (
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 text-xs text-amber-800">
              After creating your account, you'll set up your restaurant profile. It will be reviewed by our team before going live — usually within 24 hours.
            </div>
          )}

          <label className="flex items-start gap-2.5 cursor-pointer">
            <input
              type="checkbox"
              checked={acceptTerms}
              onChange={(e) => { setAcceptTerms(e.target.checked); if (e.target.checked) setTermsError(false); }}
              className="mt-0.5 w-4 h-4 accent-primary flex-shrink-0"
            />
            <span className="text-xs text-stone-600">
              I agree to Foodrest's{' '}
              <Link href="/legal/terms" target="_blank" className="text-primary underline">Terms & Conditions</Link> and{' '}
              <Link href="/legal/privacy" target="_blank" className="text-primary underline">Privacy Policy</Link>, and consent
              to the processing of my personal information as described therein.
            </span>
          </label>
          {termsError && <p className="text-xs text-red-600 -mt-2">Please accept the Terms & Conditions to continue.</p>}

          <button type="submit" disabled={isLoading} className="btn btn-primary btn-lg w-full">
            {isLoading ? <><Loader2 className="w-4 h-4 animate-spin" /> Creating account…</> : asVendor ? 'Create Vendor Account' : 'Create Account'}
          </button>
        </form>

        <p className="text-sm text-center text-muted mt-6">
          Already have an account?{' '}
          <Link href="/login" className="text-primary font-medium hover:underline">Sign in</Link>
        </p>
      </div>
    </div>
  );
}
