'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { Loader2 } from 'lucide-react';
import { toast } from '@/store/uiStore';

interface UpgradeButtonProps {
  targetRole: 'VENDOR';
  label: string;
}

export function UpgradeButton({ targetRole, label }: UpgradeButtonProps) {
  const router = useRouter();
  const { update } = useSession();
  const [loading, setLoading] = useState(false);

  const handleUpgrade = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/users/upgrade', { method: 'POST' });
      const json = await res.json();
      if (!json.success) throw new Error(json.error);

      toast.success('Account upgraded!', json.message);

      // Refresh the session so the new role is reflected immediately
      await update();
      router.push(json.redirectTo || '/vendor/onboarding');
      router.refresh();
    } catch (err: any) {
      toast.error('Upgrade failed', err.message);
      setLoading(false);
    }
  };

  return (
    <button onClick={handleUpgrade} disabled={loading} className="btn btn-primary btn-sm w-full justify-center">
      {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : label}
    </button>
  );
}
