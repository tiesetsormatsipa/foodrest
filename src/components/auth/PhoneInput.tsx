'use client';

import { useState } from 'react';
import { CountryCodePicker } from './CountryCodePicker';
import { COUNTRIES, findCountryByIso2, type Country } from '@/lib/countries';
import { normalizePhoneNumber, isPlausiblePhoneNumber } from '@/lib/phone';

interface PhoneInputProps {
  onSubmit: (e164: string) => void;
  submitting?: boolean;
  submitLabel?: string;
  error?: string | null;
}

const DEFAULT_COUNTRY: Country = findCountryByIso2('ZA') || COUNTRIES[0];

export function PhoneInput({ onSubmit, submitting, submitLabel = 'Continue', error }: PhoneInputProps) {
  const [country, setCountry] = useState<Country>(DEFAULT_COUNTRY);
  const [localNumber, setLocalNumber] = useState('');
  const [touched, setTouched] = useState(false);

  const isValid = isPlausiblePhoneNumber(country.dialCode, localNumber);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setTouched(true);
    if (!isValid) return;
    const { e164 } = normalizePhoneNumber(country.dialCode, localNumber);
    onSubmit(e164);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <div>
        <label className="label">Mobile Number</label>
        <div className="flex items-stretch border border-border rounded-xl overflow-hidden bg-white focus-within:ring-2 focus-within:ring-primary transition-shadow">
          <CountryCodePicker value={country} onChange={setCountry} />
          <input
            type="tel"
            inputMode="numeric"
            autoComplete="tel-national"
            value={localNumber}
            onChange={(e) => setLocalNumber(e.target.value.replace(/[^\d\s]/g, ''))}
            placeholder="73 868 4070"
            className="flex-1 px-3 py-3 text-sm focus:outline-none"
          />
        </div>
        {touched && !isValid && (
          <p className="text-xs text-red-600 mt-1.5">Enter a valid mobile number.</p>
        )}
        {error && <p className="text-xs text-red-600 mt-1.5">{error}</p>}
        <p className="text-xs text-muted mt-1.5">
          You can type with or without the leading 0 — e.g. {country.iso2 === 'ZA' ? '0738684070 or 738684070' : 'either format works'}.
        </p>
      </div>

      <button type="submit" disabled={submitting} className="btn btn-primary btn-lg w-full">
        {submitting ? 'Sending…' : submitLabel}
      </button>
    </form>
  );
}
