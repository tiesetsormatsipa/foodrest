'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Mail, ArrowLeft, CheckCircle, Loader2 } from 'lucide-react';
import { forgotPasswordSchema, type RegisterInput } from '@/lib/validations';
import { Input } from '@/components/ui/index';
import { z } from 'zod';

type FormInput = { email: string };

export default function ForgotPasswordPage() {
  const [submitted, setSubmitted] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const { register, handleSubmit, formState: { errors }, getValues } = useForm<FormInput>({
    resolver: zodResolver(z.object({ email: z.string().email() })),
  });

  const onSubmit = async (data: FormInput) => {
    setIsLoading(true);
    try {
      await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: data.email }),
      });
    } catch {
      // Intentionally ignore errors here — we always show the same success
      // state to avoid revealing whether an email is registered.
    } finally {
      setIsLoading(false);
      setSubmitted(true);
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
          <h1 className="font-display font-bold text-xl text-stone-900 mt-6 mb-1">Reset your password</h1>
          <p className="text-sm text-muted">Enter your email and we'll send you a reset link.</p>
        </div>

        {submitted ? (
          <div className="card p-6 text-center">
            <CheckCircle className="w-12 h-12 text-green-500 mx-auto mb-4" />
            <h2 className="font-semibold text-stone-900 mb-2">Check your email</h2>
            <p className="text-sm text-muted mb-4">
              If an account exists for <strong>{getValues('email')}</strong>, we've sent a password reset link.
            </p>
            <p className="text-xs text-muted">
              Didn't receive it? Check your spam folder or{' '}
              <button onClick={() => setSubmitted(false)} className="text-primary underline">try again</button>.
            </p>
            <Link href="/login" className="btn btn-primary btn-md w-full mt-4">Back to Sign In</Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit(onSubmit)} className="card p-6 space-y-4">
            <Input
              label="Email address"
              type="email"
              placeholder="you@example.com"
              autoComplete="email"
              {...register('email')}
              error={errors.email?.message}
              leftIcon={<Mail className="w-4 h-4" />}
              required
            />

            <button type="submit" disabled={isLoading} className="btn btn-primary btn-lg w-full">
              {isLoading ? <><Loader2 className="w-4 h-4 animate-spin" /> Sending…</> : 'Send Reset Link'}
            </button>

            <div className="text-center">
              <Link href="/login" className="text-sm text-muted hover:text-stone-700 flex items-center justify-center gap-1 transition-colors">
                <ArrowLeft className="w-3.5 h-3.5" /> Back to sign in
              </Link>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
