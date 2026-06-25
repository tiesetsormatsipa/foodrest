import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { formatDistanceToNow, format, isToday, isYesterday } from 'date-fns';

// ===== Tailwind class merging =====
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// ===== Currency =====
export function formatCurrency(amount: number, currency = 'ZAR'): string {
  return new Intl.NumberFormat('en-ZA', {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function formatPrice(amount: number): string {
  return `R${amount.toFixed(2)}`;
}

// ===== Dates =====
export function formatDate(date: Date | string): string {
  const d = new Date(date);
  if (isToday(d)) return `Today, ${format(d, 'HH:mm')}`;
  if (isYesterday(d)) return `Yesterday, ${format(d, 'HH:mm')}`;
  return format(d, 'd MMM yyyy');
}

export function formatDateFull(date: Date | string): string {
  return format(new Date(date), 'EEEE, d MMMM yyyy');
}

export function formatTime(date: Date | string): string {
  return format(new Date(date), 'HH:mm');
}

export function timeAgo(date: Date | string): string {
  return formatDistanceToNow(new Date(date), { addSuffix: true });
}

// ===== Distance =====
export function formatDistance(km: number): string {
  if (km < 1) return `${Math.round(km * 1000)}m`;
  if (km < 10) return `${km.toFixed(1)}km`;
  return `${Math.round(km)}km`;
}

export function calculateDistance(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371; // Earth radius in km
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
    Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

function toRad(deg: number): number {
  return deg * (Math.PI / 180);
}

// ===== Slugs =====
export function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

// ===== Order Numbers =====
let orderSeq = 1;
export function generateOrderNumber(): string {
  const year = new Date().getFullYear();
  const seq = String(Date.now()).slice(-6);
  return `FR-${year}-${seq}`;
}

export function generateQuotationNumber(): string {
  const year = new Date().getFullYear();
  const seq = String(Date.now()).slice(-6);
  return `Q-${year}-${seq}`;
}

// ===== Truncate =====
export function truncate(text: string, length = 120): string {
  if (text.length <= length) return text;
  return text.slice(0, length).trim() + '…';
}

// ===== Rating =====
export function renderStars(rating: number): string {
  const full = Math.floor(rating);
  const half = rating % 1 >= 0.5 ? 1 : 0;
  const empty = 5 - full - half;
  return '★'.repeat(full) + (half ? '½' : '') + '☆'.repeat(empty);
}

// ===== Initials =====
export function getInitials(name: string): string {
  return name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
}

// ===== File size =====
export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

// ===== Restaurant open/closed =====
export function isRestaurantOpen(hours: Array<{ dayOfWeek: number; openTime: string; closeTime: string; isClosed: boolean }>): boolean {
  const now = new Date();
  const dayOfWeek = now.getDay();
  const currentTime = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

  const todayHours = hours.find((h) => h.dayOfWeek === dayOfWeek);
  if (!todayHours || todayHours.isClosed) return false;

  return currentTime >= todayHours.openTime && currentTime <= todayHours.closeTime;
}

export function getDayName(dayOfWeek: number): string {
  return ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][dayOfWeek];
}

// ===== Status colours =====
export const ORDER_STATUS_COLORS: Record<string, string> = {
  PENDING:          'bg-amber-100 text-amber-800',
  CONFIRMED:        'bg-blue-100 text-blue-800',
  PREPARING:        'bg-indigo-100 text-indigo-800',
  READY:            'bg-emerald-100 text-emerald-800',
  OUT_FOR_DELIVERY: 'bg-cyan-100 text-cyan-800',
  COMPLETED:        'bg-green-100 text-green-800',
  CANCELED:         'bg-red-100 text-red-800',
  REJECTED:         'bg-red-100 text-red-800',
  REFUNDED:         'bg-purple-100 text-purple-800',
};

export const QUOTATION_STATUS_COLORS: Record<string, string> = {
  DRAFT:           'bg-gray-100 text-gray-600',
  PENDING:         'bg-amber-100 text-amber-800',
  VIEWED:          'bg-blue-100 text-blue-800',
  ACCEPTED:        'bg-green-100 text-green-800',
  REVISED:         'bg-indigo-100 text-indigo-800',
  DECLINED:        'bg-red-100 text-red-800',
  EXPIRED:         'bg-gray-100 text-gray-500',
  PAYMENT_PENDING: 'bg-orange-100 text-orange-800',
  PAID:            'bg-emerald-100 text-emerald-800',
  SCHEDULED:       'bg-cyan-100 text-cyan-800',
  FULFILLED:       'bg-green-100 text-green-800',
  CANCELED:        'bg-red-100 text-red-800',
};

export const RESTAURANT_STATUS_COLORS: Record<string, string> = {
  DRAFT:          'bg-gray-100 text-gray-600',
  PENDING_REVIEW: 'bg-amber-100 text-amber-800',
  ACTIVE:         'bg-green-100 text-green-800',
  SUSPENDED:      'bg-red-100 text-red-800',
  REJECTED:       'bg-red-100 text-red-800',
  CLOSED:         'bg-gray-100 text-gray-600',
};

// ===== Validation helpers =====
export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export function isValidSAPhone(phone: string): boolean {
  return /^(\+27|0)[6-8][0-9]{8}$/.test(phone.replace(/\s/g, ''));
}

// ===== Image fallback =====
export function getImageWithFallback(src: string | null | undefined, fallback = '/images/placeholder-food.jpg'): string {
  return src || fallback;
}

// ===== Error messages =====
export function getErrorMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  if (typeof error === 'string') return error;
  return 'An unexpected error occurred';
}
