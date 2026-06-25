'use client';

import { useState } from 'react';
import { signIn } from 'next-auth/react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Eye, EyeOff, Loader2, AlertCircle } from 'lucide-react';
import { loginSchema, type LoginInput } from '@/lib/validations';
import { Input } from '@/components/ui/index';
import { cn } from '@/lib/utils';

export default function LoginPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const callbackUrl = searchParams.get('callbackUrl') || '/dashboard';
  const error = searchParams.get('error');
  const googleConfigured = !!process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;

  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const { register, handleSubmit, formState: { errors } } = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
  });

  const onSubmit = async (data: LoginInput) => {
    setIsLoading(true);
    setAuthError(null);
    const result = await signIn('credentials', {
      email: data.email.toLowerCase().trim(),
      password: data.password,
      redirect: false,
    });

    if (result?.error) {
      setAuthError(result.error === 'CredentialsSignin' ? 'Invalid email or password' : result.error);
      setIsLoading(false);
      return;
    }

    router.push(callbackUrl);
    router.refresh();
  };

  const errorMessage = error === 'unauthorized' ? 'You do not have permission to access that page.' : authError;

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
          <h1 className="font-display font-bold text-xl text-stone-900 mt-6 mb-1">Welcome back</h1>
          <p className="text-sm text-muted">Sign in to your account</p>
        </div>

        {/* Error */}
        {errorMessage && (
          <div className="bg-red-50 border border-red-200 rounded-xl p-3 mb-4 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-red-500 flex-shrink-0 mt-0.5" />
            <p className="text-sm text-red-700">{errorMessage}</p>
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="card p-6 space-y-4">
          <Input
            label="Email address"
            type="email"
            placeholder="you@example.com"
            autoComplete="email"
            {...register('email')}
            error={errors.email?.message}
            required
          />

          <Input
            label="Password"
            type={showPassword ? 'text' : 'password'}
            placeholder="Your password"
            autoComplete="current-password"
            {...register('password')}
            error={errors.password?.message}
            required
            rightElement={
              <button type="button" onClick={() => setShowPassword(!showPassword)} className="text-muted hover:text-stone-700 transition-colors" aria-label={showPassword ? 'Hide password' : 'Show password'}>
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            }
          />

          <div className="flex justify-end">
            <Link href="/forgot-password" className="text-xs text-primary hover:underline">Forgot password?</Link>
          </div>

          <button type="submit" disabled={isLoading} className="btn btn-primary btn-lg w-full">
            {isLoading ? <><Loader2 className="w-4 h-4 animate-spin" /> Signing in…</> : 'Sign In'}
          </button>
        </form>

        <div className="flex items-center gap-3 my-5">
          <div className="flex-1 h-px bg-border" />
          <span className="text-xs text-muted">OR</span>
          <div className="flex-1 h-px bg-border" />
        </div>

        <div className="space-y-2.5">
          <Link href={`/auth${callbackUrl !== '/dashboard' ? `?callbackUrl=${encodeURIComponent(callbackUrl)}` : ''}`} className="btn btn-secondary btn-lg w-full">
            📱 Continue with Phone Number
          </Link>
          {googleConfigured && (
            <button onClick={() => signIn('google', { callbackUrl })} className="btn btn-secondary btn-lg w-full">
              Continue with Google
            </button>
          )}
        </div>

        <p className="text-sm text-center text-muted mt-6">
          Don't have an account?{' '}
          <Link href="/register" className="text-primary font-medium hover:underline">Create one free</Link>
        </p>

        <p className="text-xs text-center text-stone-300 mt-4">
          Want to list your food business?{' '}
          <Link href="/become-a-vendor" className="text-primary/70 hover:text-primary transition-colors">Register as a vendor</Link>
        </p>
      </div>
    </div>
  );
}
