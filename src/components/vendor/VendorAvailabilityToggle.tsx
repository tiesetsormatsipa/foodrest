'use client';

import { useState } from 'react';
import { Toggle } from '@/components/ui/index';
import { toast } from '@/store/uiStore';

interface VendorAvailabilityToggleProps {
  restaurantId: string;
  initialIsOpen: boolean;
}

export function VendorAvailabilityToggle({ restaurantId, initialIsOpen }: VendorAvailabilityToggleProps) {
  const [isOpen, setIsOpen] = useState(initialIsOpen);
  const [isUpdating, setIsUpdating] = useState(false);

  const handleToggle = async (newValue: boolean) => {
    setIsUpdating(true);
    const prev = isOpen;
    setIsOpen(newValue);
    try {
      const res = await fetch(`/api/vendor/restaurant`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isOpen: newValue }),
      });
      if (!res.ok) throw new Error();
      toast.success(newValue ? 'You\'re now open!' : 'You\'re now closed', newValue ? 'Customers can see you and place orders.' : 'You won\'t receive new orders.');
    } catch {
      setIsOpen(prev);
      toast.error('Update failed', 'Could not update status. Try again.');
    } finally {
      setIsUpdating(false);
    }
  };

  return (
    <Toggle
      checked={isOpen}
      onChange={handleToggle}
      disabled={isUpdating}
      label={isOpen ? '🟢 Open' : '🔴 Closed'}
    />
  );
}
