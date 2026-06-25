'use client';

import { useState, useRef, useEffect, useMemo } from 'react';
import { Search, ChevronDown } from 'lucide-react';
import { COUNTRIES, isoToFlag, searchCountries, type Country } from '@/lib/countries';
import { cn } from '@/lib/utils';

interface CountryCodePickerProps {
  value: Country;
  onChange: (country: Country) => void;
}

export function CountryCodePicker({ value, onChange }: CountryCodePickerProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // searchCountries is a simple in-memory filter over ~190 entries — fast
  // enough to run on every keystroke with no debounce needed.
  const filtered = useMemo(() => searchCountries(query), [query]);

  useEffect(() => {
    if (open) {
      // Focus the search box as soon as the dropdown opens
      setTimeout(() => inputRef.current?.focus(), 50);
    } else {
      setQuery('');
    }
  }, [open]);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSelect = (country: Country) => {
    onChange(country);
    setOpen(false);
  };

  return (
    <div ref={containerRef} className="relative flex-shrink-0">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex items-center gap-1.5 h-full px-3 py-3 border-r border-border bg-stone-50 hover:bg-stone-100 rounded-l-xl transition-colors"
        aria-label="Select country code"
      >
        <span className="text-lg leading-none">{isoToFlag(value.iso2)}</span>
        <span className="text-sm font-medium text-stone-700">{value.dialCode}</span>
        <ChevronDown className={cn('w-3.5 h-3.5 text-muted transition-transform', open && 'rotate-180')} />
      </button>

      {open && (
        <div className="absolute z-50 top-full left-0 mt-2 w-72 bg-white rounded-2xl shadow-xl border border-border overflow-hidden animate-slide-up">
          {/* Search box */}
          <div className="p-2 border-b border-border">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted" />
              <input
                ref={inputRef}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search country or code…"
                className="w-full pl-9 pr-3 py-2 text-sm bg-stone-50 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>
          </div>

          {/* Results */}
          <div className="max-h-64 overflow-y-auto">
            {filtered.length === 0 ? (
              <p className="text-sm text-muted text-center py-6">No countries found</p>
            ) : (
              filtered.map((country) => (
                <button
                  key={country.iso2}
                  type="button"
                  onClick={() => handleSelect(country)}
                  className={cn(
                    'w-full flex items-center gap-3 px-4 py-2.5 text-left hover:bg-stone-50 transition-colors',
                    country.iso2 === value.iso2 && 'bg-primary-50'
                  )}
                >
                  <span className="text-lg leading-none flex-shrink-0">{isoToFlag(country.iso2)}</span>
                  <span className="flex-1 text-sm text-stone-800 truncate">{country.name}</span>
                  <span className="text-sm text-muted flex-shrink-0">{country.dialCode}</span>
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
