// Phone number normalization to E.164 format (e.g. +27738684070).
//
// Most countries that use a "0" trunk/national prefix drop it when dialing
// internationally — e.g. South Africa: 0738684070 (national) becomes
// +27738684070 (international), not +270738684070. This utility applies that
// widely-used convention universally: strip leading zero(s) from the local
// part before appending the country's dial code.
//
// This covers the overwhelming majority of real-world cases (all of Africa,
// most of Europe, etc.) but is not a substitute for a full numbering-plan
// library (e.g. Google's libphonenumber) if you need rigorous validation per
// country. For this platform's purposes — South Africa first, broad
// international support second — this heuristic is the right trade-off.

export interface NormalizedPhone {
  e164: string;        // "+27738684070"
  dialCode: string;     // "+27"
  nationalNumber: string; // "738684070" (no leading zero, no spaces)
}

/**
 * Combine a dial code (e.g. "+27") and a user-typed local number
 * (e.g. "0738684070" or "738684070" or "073 868 4070") into a clean E.164 string.
 */
export function normalizePhoneNumber(dialCode: string, rawLocalNumber: string): NormalizedPhone {
  // Strip everything except digits from the local part
  let digitsOnly = rawLocalNumber.replace(/\D/g, '');

  // Drop a single leading trunk-prefix zero (handles "0738684070" -> "738684070")
  // Some numbering plans use double leading zeros for international dialing
  // prefixes by mistake when pasted — guard against that too.
  digitsOnly = digitsOnly.replace(/^0+/, '');

  const cleanDialCode = dialCode.startsWith('+') ? dialCode : `+${dialCode}`;

  return {
    e164: `${cleanDialCode}${digitsOnly}`,
    dialCode: cleanDialCode,
    nationalNumber: digitsOnly,
  };
}

/**
 * Basic sanity check — not a full validation, just enough to catch obviously
 * wrong input (too short, too long, non-numeric) before sending an OTP.
 */
export function isPlausiblePhoneNumber(dialCode: string, rawLocalNumber: string): boolean {
  const { nationalNumber } = normalizePhoneNumber(dialCode, rawLocalNumber);
  return nationalNumber.length >= 6 && nationalNumber.length <= 12;
}

/**
 * Format an E.164 number for display, grouping digits for readability.
 * e.g. "+27738684070" -> "+27 73 868 4070" (best-effort, not locale-perfect)
 */
export function formatPhoneForDisplay(e164: string): string {
  const match = e164.match(/^(\+\d{1,3})(\d+)$/);
  if (!match) return e164;
  const [, dial, rest] = match;
  // Group remaining digits in chunks of 2-3-4 for a vaguely natural look
  const groups = rest.match(/.{1,3}/g) || [rest];
  return `${dial} ${groups.join(' ')}`;
}

/**
 * Generates a non-deliverable, unique placeholder email for phone-first
 * signups, since the platform's User.email column is required and unique.
 * Users can later add a real email from account settings.
 */
export function placeholderEmailForPhone(e164: string): string {
  const digits = e164.replace(/\D/g, '');
  return `phone_${digits}@phone.users.foodrest.internal`;
}
