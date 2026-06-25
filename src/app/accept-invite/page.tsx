'use client';

import { useState, useEffect } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import Link from 'next/link';
import { CheckCircle, XCircle, Loader2, Store, Users } from 'lucide-react';
import { toast } from '@/store/uiStore';

export default function AcceptInvitePage() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { data: session, status: sessionStatus } = useSession();
  const token = searchParams.get('token');

  const [invite, setInvite] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [accepting, setAccepting] = useState(false);

  useEffect(() => {
    if (!token) { setError('Missing invite token'); setLoading(false); return; }
    fetch(`/api/invites/accept?token=${token}`)
      .then((r) => r.json())
      .then((json) => {
        if (json.success) setInvite(json.data);
        else setError(json.error || 'Invite not found');
      })
      .catch(() => setError('Failed to load invite'))
      .finally(() => setLoading(false));
  }, [token]);

  const handleAccept = async () => {
    setAccepting(true);
    try {
      const res = await fetch('/api/invites/accept', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token }),
      });
      const json = await res.json();
      if (!json.success) throw new Error(json.error);
      toast.success('Welcome to the team!', `You now have access to ${invite?.restaurantName}.`);
      router.push(json.redirectTo || '/vendor/dashboard');
    } catch (err: any) {
      toast.error('Could not accept invite', err.message);
    } finally { setAccepting(false); }
  };

  if (loading || sessionStatus === 'loading') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-stone-50">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-stone-50 p-4">
        <div className="card p-8 max-w-sm text-center">
          <XCircle className="w-12 h-12 text-red-400 mx-auto mb-4" />
          <h1 className="font-bold text-stone-900 mb-2">Invite Not Valid</h1>
          <p className="text-sm text-muted mb-6">{error}</p>
          <Link href="/" className="btn btn-primary btn-md">Back to Home</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-stone-50 p-4">
      <div className="card p-8 max-w-sm text-center">
        <div className="w-16 h-16 bg-primary-50 rounded-2xl flex items-center justify-center mx-auto mb-5">
          <Users className="w-8 h-8 text-primary" />
        </div>
        <h1 className="font-display font-bold text-xl text-stone-900 mb-2">
          You're invited to join {invite?.restaurantName}
        </h1>
        <p className="text-sm text-muted mb-1">
          Role: <span className="font-semibold text-stone-700">{invite?.role}</span>
        </p>
        <p className="text-xs text-muted mb-6">Invite sent to {invite?.inviteEmail}</p>

        {!session ? (
          <div className="space-y-3">
            <p className="text-sm text-stone-600 mb-3">Log in or create an account with <strong>{invite?.inviteEmail}</strong> to accept.</p>
            <Link href={`/login?callbackUrl=/accept-invite?token=${token}`} className="btn btn-primary btn-md w-full">
              Log In
            </Link>
            <Link href={`/register?callbackUrl=/accept-invite?token=${token}&email=${encodeURIComponent(invite?.inviteEmail || '')}`} className="btn btn-secondary btn-md w-full">
              Create Account
            </Link>
          </div>
        ) : session.user.email?.toLowerCase() !== invite?.inviteEmail?.toLowerCase() ? (
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-sm text-amber-800">
            You're logged in as {session.user.email}. Please log out and sign in with <strong>{invite?.inviteEmail}</strong> to accept this invite.
          </div>
        ) : (
          <button onClick={handleAccept} disabled={accepting} className="btn btn-primary btn-lg w-full">
            {accepting ? <Loader2 className="w-5 h-5 animate-spin" /> : <><CheckCircle className="w-5 h-5" /> Accept Invitation</>}
          </button>
        )}
      </div>
    </div>
  );
}
