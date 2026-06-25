// Computes a restaurant's live open/closed status by combining three signals,
// the same way most delivery marketplaces do:
//   1. The vendor's manual "isOpen" toggle (lets them go offline instantly,
//      e.g. ran out of stock or a staff emergency, without editing schedule)
//   2. Their scheduled weekly hours (RestaurantHours rows, one per weekday)
//   3. The "isAcceptingOrders" flag (lets them pause new orders while still
//      showing as open, e.g. temporarily overwhelmed with existing orders)
//
// South Africa runs a single timezone (SAST, UTC+2, no DST), so day-of-week
// and time-of-day math doesn't need a timezone library.

export interface RestaurantHourRow {
  dayOfWeek: number; // 0=Sunday ... 6=Saturday
  openTime: string;  // "08:00"
  closeTime: string; // "22:00"
  isClosed: boolean;
}

export interface OpenStatus {
  isOpen: boolean;
  reason: 'open' | 'manually_closed' | 'outside_hours' | 'not_accepting_orders' | 'no_hours_set';
  label: string;
  nextOpenTime?: string;
}

const SAST_OFFSET_HOURS = 2;

function getSASTNow(): Date {
  const now = new Date();
  const utcMs = now.getTime() + now.getTimezoneOffset() * 60000;
  return new Date(utcMs + SAST_OFFSET_HOURS * 3600000);
}

function timeStringToMinutes(time: string): number {
  const parts = time.split(':').map(Number);
  return parts[0] * 60 + (parts[1] || 0);
}

const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function computeOpenStatus(params: {
  isOpen: boolean;
  isAcceptingOrders: boolean;
  hours: RestaurantHourRow[];
}): OpenStatus {
  const { isOpen, isAcceptingOrders, hours } = params;

  if (!isOpen) {
    return { isOpen: false, reason: 'manually_closed', label: 'Closed' };
  }

  if (!hours || hours.length === 0) {
    return isAcceptingOrders
      ? { isOpen: true, reason: 'no_hours_set', label: 'Open' }
      : { isOpen: false, reason: 'not_accepting_orders', label: 'Not accepting orders' };
  }

  const now = getSASTNow();
  const dayOfWeek = now.getDay();
  const nowMinutes = now.getHours() * 60 + now.getMinutes();

  const today = hours.find((h) => h.dayOfWeek === dayOfWeek);

  const withinToday =
    today && !today.isClosed &&
    nowMinutes >= timeStringToMinutes(today.openTime) &&
    nowMinutes < timeStringToMinutes(today.closeTime);

  if (!withinToday) {
    for (let offset = 0; offset < 7; offset++) {
      const checkDay = (dayOfWeek + offset) % 7;
      const dayHours = hours.find((h) => h.dayOfWeek === checkDay && !h.isClosed);
      if (!dayHours) continue;
      if (offset === 0 && nowMinutes >= timeStringToMinutes(dayHours.closeTime)) continue;
      const dayLabel = offset === 0 ? 'today' : offset === 1 ? 'tomorrow' : DAY_NAMES[checkDay];
      const opensToday = offset === 0 && nowMinutes < timeStringToMinutes(dayHours.openTime);
      return {
        isOpen: false,
        reason: 'outside_hours',
        label: opensToday ? `Opens at ${dayHours.openTime}` : `Opens ${dayLabel} at ${dayHours.openTime}`,
        nextOpenTime: `${dayLabel} ${dayHours.openTime}`,
      };
    }
    return { isOpen: false, reason: 'outside_hours', label: 'Closed' };
  }

  if (!isAcceptingOrders) {
    return { isOpen: false, reason: 'not_accepting_orders', label: 'Not accepting orders' };
  }

  return { isOpen: true, reason: 'open', label: 'Open' };
}
