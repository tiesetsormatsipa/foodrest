'use client';

import { create } from 'zustand';
import type { ToastType, Location } from '@/types';

function generateId(): string {
  return Math.random().toString(36).substring(2) + Date.now().toString(36);
}

interface UIStore {
  // Toast notifications
  toasts: ToastType[];
  addToast: (toast: Omit<ToastType, 'id'>) => void;
  removeToast: (id: string) => void;

  // Cart drawer
  isCartOpen: boolean;
  openCart: () => void;
  closeCart: () => void;
  toggleCart: () => void;

  // Location
  location: Location | null;
  locationDenied: boolean;
  setLocation: (loc: Location) => void;
  setLocationDenied: (denied: boolean) => void;

  // Global loading
  isLoading: boolean;
  setLoading: (val: boolean) => void;

  // Mobile menu
  isMobileMenuOpen: boolean;
  setMobileMenuOpen: (val: boolean) => void;
}

export const useUIStore = create<UIStore>((set, get) => ({
  toasts: [],

  addToast: (toast) => {
    const id = generateId();
    const newToast: ToastType = { ...toast, id, duration: toast.duration ?? 4000 };
    set((s) => ({ toasts: [...s.toasts, newToast] }));

    // Auto-remove after duration
    if (newToast.duration && newToast.duration > 0) {
      setTimeout(() => get().removeToast(id), newToast.duration);
    }
  },

  removeToast: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),

  isCartOpen: false,
  openCart: () => set({ isCartOpen: true }),
  closeCart: () => set({ isCartOpen: false }),
  toggleCart: () => set((s) => ({ isCartOpen: !s.isCartOpen })),

  location: null,
  locationDenied: false,
  setLocation: (loc) => set({ location: loc, locationDenied: false }),
  setLocationDenied: (denied) => set({ locationDenied: denied }),

  isLoading: false,
  setLoading: (val) => set({ isLoading: val }),

  isMobileMenuOpen: false,
  setMobileMenuOpen: (val) => set({ isMobileMenuOpen: val }),
}));

// Toast convenience helpers
export const toast = {
  success: (title: string, message?: string) =>
    useUIStore.getState().addToast({ type: 'success', title, message }),
  error: (title: string, message?: string) =>
    useUIStore.getState().addToast({ type: 'error', title, message }),
  info: (title: string, message?: string) =>
    useUIStore.getState().addToast({ type: 'info', title, message }),
  warning: (title: string, message?: string) =>
    useUIStore.getState().addToast({ type: 'warning', title, message }),
};
