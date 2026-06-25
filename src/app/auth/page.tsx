'use client';

import { useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { signIn } from 'next-auth/react';
import Link from 'next/link';
import { MessageSquare, Phone as PhoneIcon, ArrowLeft, Loader2, ShieldCheck } from 'lucide-react';
import { PhoneInput } from '@/components/auth/PhoneInput';
import { OtpCodeInput } from '@/components/auth/OtpCodeInput';
import { formatPhoneForDisplay } from '@/lib/phone';
import { toast } from '@/store/uiStore';

type Step = 'phone' | 'channel' | 'otp';

const googleConfigured = !!process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;

const CHANNELS = [
  { id: 'SMS', label: 'Text Message (SMS)', icon: MessageSquare, desc: 'Get a code via SMS' },
  { id: 'WHATSAPP', label: 'WhatsApp', icon: MessageSquare, desc: 'Get a code via WhatsApp' },
  { id: 'CALL', label: 'Phone Call', icon: PhoneIcon, desc: "We'll read the code aloud" },
] as const;

export default function AuthPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const callbackUrl = searchParams.get('callbackUrl') || '/';

  const [step, setStep] = useState<Step>('phone');
  const [phone, setPhone] = useState('');
  const [sending, setSending] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [otpError, setOtpError] = useState<string | null>(null);
  const [phoneError, setPhoneError] = useState<string | null>(null);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [devCode, setDevCode] = useState<string | null>(null);

  const handlePhoneSubmit = (e164: string) => {
    setPhone(e164);
    setPhoneError(null);
    setStep('channel');
  };

  const sendCode = async (channel: 'SMS' | 'WHATSAPP' | 'CALL') => {
    setSending(true);
    setPhoneError(null);
    try {
      const res = await fetch('/api/auth/otp/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone, channel }),
      });
      const json = await res.json();
      if (!json.success) throw new Error(json.error);

      toast.success(json.message || 'Code sent!');
      setDevCode(json.devCode || null);
      setStep('otp');
      startResendCooldown();
    } catch (err: any) {
      setPhoneError(err.message);
      setStep('phone');
    } finally {
      setSending(false);
    }
  };

  const startResendCooldown = () => {
    setResendCooldown(30);
    const interval = setInterval(() => {
      setResendCooldown((s) => {
        if (s <= 1) { clearInterval(interval); return 0; }
        return s - 1;
      });
    }, 1000);
  };

  const handleVerify = async (code: string) => {
    setVerifying(true);
    setOtpError(null);
    try {
      const res = await fetch('/api/auth/otp/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone, code }),
      });
      const json = await res.json();
      if (!json.success) throw new Error(json.error);

      const signInResult = await signIn('phone-otp', {
        phone,
        ticket: json.ticket,
        redirect: false,
      });

      if (signInResult?.error) {
        throw new Error('Verification succeeded but sign-in failed. Please try again.');
      }

      if (json.isNewUser) {
        router.push('/onboarding/profile');
      } else {
        router.push(callbackUrl);
      }
      router.refresh();
    } catch (err: any) {
      setOtpError(err.message);
    } finally {
      setVerifying(false);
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
        </div>

        <div className="card p-6">
          {/* Step: Phone entry */}
          {step === 'phone' && (
            <>
              <h1 className="font-display font-bold text-xl text-stone-900 mb-1 text-center">Welcome</h1>
              <p className="text-sm text-muted text-center mb-6">Enter your mobile number to sign up or log in.</p>

              <PhoneInput onSubmit={handlePhoneSubmit} error={phoneError} />

              {googleConfigured && (
                <>
                  <div className="flex items-center gap-3 my-6">
                    <div className="flex-1 h-px bg-border" />
                    <span className="text-xs text-muted">OR</span>
                    <div className="flex-1 h-px bg-border" />
                  </div>

                  <button
                    onClick={() => signIn('google', { callbackUrl })}
                    className="btn btn-secondary btn-lg w-full"
                  >
                    <GoogleIcon className="w-4 h-4" /> Continue with Google
                  </button>
                </>
              )}

              <p className="text-center mt-5">
                <Link href="/login" className="text-sm text-muted hover:text-stone-700 underline">
                  Use email instead
                </Link>
              </p>
            </>
          )}

          {/* Step: Channel selection */}
          {step === 'channel' && (
            <>
              <button onClick={() => setStep('phone')} className="flex items-center gap-1.5 text-sm text-muted hover:text-stone-700 mb-4">
                <ArrowLeft className="w-4 h-4" /> Back
              </button>
              <h1 className="font-display font-bold text-xl text-stone-900 mb-1 text-center">Verify your number</h1>
              <p className="text-sm text-muted text-center mb-6">
                How should we send your code to <strong>{formatPhoneForDisplay(phone)}</strong>?
              </p>

              <div className="space-y-2">
                {CHANNELS.map(({ id, label, icon: Icon, desc }) => (
                  <button
                    key={id}
                    onClick={() => sendCode(id)}
                    disabled={sending}
                    className="w-full flex items-center gap-3 p-4 rounded-xl border-2 border-border hover:border-primary hover:bg-primary-50 transition-all text-left disabled:opacity-50"
                  >
                    <Icon className="w-5 h-5 text-primary flex-shrink-0" />
                    <div>
                      <p className="text-sm font-semibold text-stone-900">{label}</p>
                      <p className="text-xs text-muted">{desc}</p>
                    </div>
                    {sending && <Loader2 className="w-4 h-4 animate-spin ml-auto" />}
                  </button>
                ))}
              </div>
            </>
          )}

          {/* Step: OTP verification */}
          {step === 'otp' && (
            <>
              <button onClick={() => setStep('channel')} className="flex items-center gap-1.5 text-sm text-muted hover:text-stone-700 mb-4">
                <ArrowLeft className="w-4 h-4" /> Back
              </button>
              <div className="w-12 h-12 bg-primary-50 rounded-2xl flex items-center justify-center mx-auto mb-4">
                <ShieldCheck className="w-6 h-6 text-primary" />
              </div>
              <h1 className="font-display font-bold text-xl text-stone-900 mb-1 text-center">Enter the code</h1>
              <p className="text-sm text-muted text-center mb-6">
                We sent a 6-digit code to <strong>{formatPhoneForDisplay(phone)}</strong>
              </p>

              {devCode && (
                <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 text-xs text-amber-800 text-center mb-4">
                  Dev mode — no SMS/WhatsApp provider configured. Your code is: <strong className="font-mono text-base">{devCode}</strong>
                </div>
              )}

              <OtpCodeInput onComplete={handleVerify} disabled={verifying} error={otpError} />

              {verifying && (
                <div className="flex items-center justify-center gap-2 mt-4 text-sm text-muted">
                  <Loader2 className="w-4 h-4 animate-spin" /> Verifying…
                </div>
              )}

              <div className="text-center mt-6">
                {resendCooldown > 0 ? (
                  <p className="text-xs text-muted">Resend code in {resendCooldown}s</p>
                ) : (
                  <button onClick={() => setStep('channel')} className="text-sm text-primary underline">
                    Didn't get a code? Try again
                  </button>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function GoogleIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
      <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.99.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
      <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
      <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
    </svg>
  );
}
