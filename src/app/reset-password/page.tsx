'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useSearchParams, useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Lock, CheckCircle, XCircle, Loader2, ArrowLeft } from 'lucide-react';
import { Input } from '@/components/ui/index';
import { toast } from '@/store/uiStore';

const resetSchema = z.object({
  password: z.string().min(8, 'Must be at least 8 characters').regex(/[A-Z]/, 'Must contain an uppercase letter').regex(/[0-9]/, 'Must contain a number'),
  confirmPassword: z.string(),
}).refine((data) => data.password === data.confirmPassword, {
  message: "Passwords don't match",
  path: ['confirmPassword'],
});

type ResetInput = z.infer<typeof resetSchema>;

export default function ResetPasswordPage() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const token = searchParams.get('token');

  const [validating, setValidating] = useState(true);
  const [tokenValid, setTokenValid] = useState(false);
  const [tokenError, setTokenError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);

  const { register, handleSubmit, formState: { errors } } = useForm<ResetInput>({
    resolver: zodResolver(resetSchema),
  });

  useEffect(() => {
    if (!token) { setTokenError('Missing reset token'); setValidating(false); return; }
    fetch(`/api/auth/reset-password?token=${token}`)
      .then((r) => r.json())
      .then((json) => {
        if (json.success) setTokenValid(true);
        else setTokenError(json.error || 'Invalid reset link');
      })
      .catch(() => setTokenError('Failed to validate reset link'))
      .finally(() => setValidating(false));
  }, [token]);

  const onSubmit = async (data: ResetInput) => {
    setSubmitting(true);
    try {
      const res = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, password: data.password }),
      });
      const json = await res.json();
      if (!json.success) throw new Error(json.error);
      setSuccess(true);
      toast.success('Password updated!', 'You can now log in with your new password.');
      setTimeout(() => router.push('/login'), 2000);
    } catch (err: any) {
      toast.error('Reset failed', err.message);
    } finally { setSubmitting(false); }
  };

  if (validating) {
    return (
      <div className="min-h-screen bg-stone-50 flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-stone-50 flex items-center justify-center p-4">
      <div className="w-full max-w-sm">
        <div className="text-center mb-8">
          <Link href="/" className="inline-flex items-center gap-2">
            <div className="w-10 h-10 bg-primary rounded-2xl flex items-center justify-center">
              <span className="text-white font-bold text-xl">F</span>
            </div>
            <span className="font-display font-bold text-2xl text-stone-900">Foodrest</span>
          </Link>
        </div>

        {tokenError ? (
          <div className="card p-6 text-center">
            <XCircle className="w-12 h-12 text-red-400 mx-auto mb-4" />
            <h2 className="font-semibold text-stone-900 mb-2">Link Invalid or Expired</h2>
            <p className="text-sm text-muted mb-4">{tokenError}</p>
            <Link href="/forgot-password" className="btn btn-primary btn-md w-full">Request a New Link</Link>
          </div>
        ) : success ? (
          <div className="card p-6 text-center">
            <CheckCircle className="w-12 h-12 text-green-500 mx-auto mb-4" />
            <h2 className="font-semibold text-stone-900 mb-2">Password Updated!</h2>
            <p className="text-sm text-muted">Redirecting you to log in...</p>
          </div>
        ) : (
          <form onSubmit={handleSubmit(onSubmit)} className="card p-6 space-y-4">
            <div className="text-center mb-2">
              <h1 className="font-display font-bold text-xl text-stone-900 mb-1">Set a new password</h1>
              <p className="text-sm text-muted">Choose a strong password for your account.</p>
            </div>

            <Input
              label="New Password"
              type="password"
              autoComplete="new-password"
              {...register('password')}
              error={errors.password?.message}
              leftIcon={<Lock className="w-4 h-4" />}
              required
            />
            <Input
              label="Confirm Password"
              type="password"
              autoComplete="new-password"
              {...register('confirmPassword')}
              error={errors.confirmPassword?.message}
              leftIcon={<Lock className="w-4 h-4" />}
              required
            />

            <button type="submit" disabled={submitting} className="btn btn-primary btn-lg w-full">
              {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Update Password'}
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
