'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Home, Building2, Briefcase, MapPin, Loader2, CheckCircle, PawPrint, Volume2, Phone, Hand, PackageCheck } from 'lucide-react';
import { GooglePlacesAutocomplete, isGoogleMapsConfigured, type PlaceResult } from '@/components/address/GooglePlacesAutocomplete';
import { Input, Select, Textarea, Toggle } from '@/components/ui/index';
import { toast } from '@/store/uiStore';
import { cn } from '@/lib/utils';

const SA_PROVINCES = ['Gauteng', 'Western Cape', 'KwaZulu-Natal', 'Eastern Cape', 'Limpopo', 'Mpumalanga', 'North West', 'Northern Cape', 'Free State'];

const ADDRESS_TYPES = [
  { value: 'HOUSE', label: 'House', icon: Home },
  { value: 'APARTMENT', label: 'Apartment', icon: Building2 },
  { value: 'COMPLEX', label: 'Complex', icon: Building2 },
  { value: 'OFFICE', label: 'Office', icon: Briefcase },
  { value: 'OTHER', label: 'Other', icon: MapPin },
] as const;

const ARRIVAL_OPTIONS = [
  { value: 'KNOCK', label: 'Knock / Ring the bell', icon: Hand, desc: "It's safe to come to the door" },
  { value: 'HOOT', label: 'Hoot from outside', icon: Volume2, desc: "Driver should hoot, not approach the door" },
  { value: 'CALL', label: 'Call when you arrive', icon: Phone, desc: 'Driver should phone instead of approaching' },
  { value: 'LEAVE_AT_DOOR', label: 'Leave at the door', icon: PackageCheck, desc: 'No need to wait, just leave it safely' },
] as const;

export default function AddressOnboardingPage() {
  const router = useRouter();
  const [step, setStep] = useState<'search' | 'details'>('search');
  const [submitting, setSubmitting] = useState(false);

  const [place, setPlace] = useState<PlaceResult>({
    formattedAddress: '', street: '', suburb: '', city: '', province: '', postalCode: '', country: 'South Africa', latitude: 0, longitude: 0,
  });

  const [label, setLabel] = useState('Home');
  const [addressType, setAddressType] = useState<typeof ADDRESS_TYPES[number]['value']>('HOUSE');
  const [unitInfo, setUnitInfo] = useState('');
  const [gateCode, setGateCode] = useState('');
  const [deliveryInstructions, setDeliveryInstructions] = useState('');
  const [hasPets, setHasPets] = useState(false);
  const [petInstructions, setPetInstructions] = useState('');
  const [arrivalInstruction, setArrivalInstruction] = useState<typeof ARRIVAL_OPTIONS[number]['value']>('KNOCK');

  const handlePlaceSelected = (selected: PlaceResult) => {
    setPlace(selected);
    setStep('details');
  };

  const handleManualContinue = () => {
    if (!place.street || !place.city || !place.province) {
      toast.error('Please fill in at least street, city, and province');
      return;
    }
    setStep('details');
  };

  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      const res = await fetch('/api/onboarding/address', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          label,
          addressType,
          formattedAddress: place.formattedAddress,
          street: place.street,
          unitInfo,
          suburb: place.suburb,
          city: place.city,
          province: place.province,
          postalCode: place.postalCode,
          country: place.country,
          latitude: place.latitude || null,
          longitude: place.longitude || null,
          gateCode,
          deliveryInstructions,
          hasPets,
          petInstructions: hasPets ? petInstructions : null,
          arrivalInstruction,
          isDefault: true,
        }),
      });
      const json = await res.json();
      if (!json.success) throw new Error(json.error);
      toast.success("You're all set!", 'Finding restaurants near you...');
      router.push('/');
      router.refresh();
    } catch (err: any) {
      toast.error('Could not save address', err.message);
    } finally { setSubmitting(false); }
  };

  return (
    <div className="min-h-screen bg-stone-50 py-8 px-4">
      <div className="max-w-lg mx-auto">
        {step === 'search' ? (
          <>
            <div className="text-center mb-6">
              <div className="w-14 h-14 bg-primary-50 rounded-2xl flex items-center justify-center mx-auto mb-4">
                <MapPin className="w-7 h-7 text-primary" />
              </div>
              <h1 className="font-display font-bold text-2xl text-stone-900 mb-1">Where should we deliver?</h1>
              <p className="text-sm text-muted">We'll show you restaurants that deliver to this address.</p>
            </div>

            <div className="card p-6 space-y-4">
              {isGoogleMapsConfigured() ? (
                <GooglePlacesAutocomplete onPlaceSelected={handlePlaceSelected} />
              ) : (
                <>
                  <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 text-xs text-amber-800 mb-2">
                    Address search isn't configured yet — enter your address manually below. (An admin can add a Google Maps API key to enable search-as-you-type.)
                  </div>
                  <Input label="Street Address" placeholder="e.g. 142 Vilakazi Street" value={place.street} onChange={(e) => setPlace((p) => ({ ...p, street: e.target.value }))} required />
                  <div className="grid grid-cols-2 gap-3">
                    <Input label="Suburb" placeholder="e.g. Orlando West" value={place.suburb} onChange={(e) => setPlace((p) => ({ ...p, suburb: e.target.value }))} />
                    <Input label="City" placeholder="e.g. Soweto" value={place.city} onChange={(e) => setPlace((p) => ({ ...p, city: e.target.value }))} required />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <Select label="Province" options={SA_PROVINCES.map((p) => ({ value: p, label: p }))} placeholder="Select province" value={place.province} onChange={(e: any) => setPlace((p) => ({ ...p, province: e.target.value }))} required />
                    <Input label="Postal Code" placeholder="e.g. 1804" value={place.postalCode} onChange={(e) => setPlace((p) => ({ ...p, postalCode: e.target.value }))} />
                  </div>
                  <button onClick={handleManualContinue} className="btn btn-primary btn-lg w-full">Continue</button>
                </>
              )}
            </div>
          </>
        ) : (
          <>
            <button onClick={() => setStep('search')} className="text-sm text-muted hover:text-stone-700 mb-4">← Change address</button>

            <div className="card p-6 space-y-6">
              {/* Confirmed address */}
              <div className="bg-stone-50 rounded-xl p-3 flex items-start gap-2">
                <MapPin className="w-4 h-4 text-primary flex-shrink-0 mt-0.5" />
                <p className="text-sm text-stone-700">{place.formattedAddress || `${place.street}, ${place.city}`}</p>
              </div>

              {/* Label */}
              <div>
                <label className="label">Save this address as</label>
                <div className="flex gap-2">
                  {['Home', 'Work', 'Other'].map((l) => (
                    <button key={l} type="button" onClick={() => setLabel(l)} className={cn('flex-1 py-2 rounded-xl text-sm font-medium border-2 transition-all', label === l ? 'border-primary bg-primary-50 text-primary' : 'border-border text-stone-600')}>
                      {l}
                    </button>
                  ))}
                </div>
              </div>

              {/* Address type */}
              <div>
                <label className="label">Property Type</label>
                <div className="grid grid-cols-5 gap-2">
                  {ADDRESS_TYPES.map(({ value, label: typeLabel, icon: Icon }) => (
                    <button
                      key={value}
                      type="button"
                      onClick={() => setAddressType(value)}
                      className={cn('flex flex-col items-center gap-1 py-3 rounded-xl border-2 transition-all', addressType === value ? 'border-primary bg-primary-50 text-primary' : 'border-border text-stone-500')}
                    >
                      <Icon className="w-4 h-4" />
                      <span className="text-[10px] font-medium">{typeLabel}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Unit info */}
              {addressType !== 'HOUSE' && (
                <Input
                  label={addressType === 'COMPLEX' ? 'Complex Name & Unit Number' : addressType === 'APARTMENT' ? 'Building Name & Unit/Flat Number' : 'Unit / Office Number'}
                  placeholder={addressType === 'COMPLEX' ? 'e.g. Sunrise Villas, Unit 12' : 'e.g. Flat 4B'}
                  value={unitInfo}
                  onChange={(e) => setUnitInfo(e.target.value)}
                />
              )}

              <Input
                label="Gate / Access Code (optional)"
                placeholder="e.g. #1234 or buzzer code"
                value={gateCode}
                onChange={(e) => setGateCode(e.target.value)}
              />

              <Textarea
                label="Delivery Instructions (optional)"
                placeholder="e.g. Blue gate on the left, second driveway after the corner shop"
                rows={2}
                value={deliveryInstructions}
                onChange={(e) => setDeliveryInstructions(e.target.value)}
              />

              {/* Arrival instructions */}
              <div>
                <label className="label mb-2 block">When the driver arrives, they should</label>
                <div className="space-y-2">
                  {ARRIVAL_OPTIONS.map(({ value, label: arrLabel, icon: Icon, desc }) => (
                    <button
                      key={value}
                      type="button"
                      onClick={() => setArrivalInstruction(value)}
                      className={cn('w-full flex items-center gap-3 p-3 rounded-xl border-2 text-left transition-all', arrivalInstruction === value ? 'border-primary bg-primary-50' : 'border-border')}
                    >
                      <Icon className={cn('w-4 h-4 flex-shrink-0', arrivalInstruction === value ? 'text-primary' : 'text-muted')} />
                      <div>
                        <p className={cn('text-sm font-medium', arrivalInstruction === value ? 'text-primary' : 'text-stone-800')}>{arrLabel}</p>
                        <p className="text-xs text-muted">{desc}</p>
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Pet safety */}
              <div className="bg-amber-50 border border-amber-200 rounded-xl p-4">
                <div className="flex items-center gap-1.5 mb-1">
                  <PawPrint className="w-4 h-4 text-amber-700" />
                  <span className="text-xs font-semibold text-amber-800 uppercase tracking-wide">Driver Safety</span>
                </div>
                <Toggle
                  checked={hasPets}
                  onChange={setHasPets}
                  label="I have a pet at this address"
                  description="Helps your driver stay safe and know what to expect"
                />
                {hasPets && (
                  <Textarea
                    className="mt-3"
                    placeholder="e.g. Friendly dog but barks loudly — please hoot rather than knock"
                    rows={2}
                    value={petInstructions}
                    onChange={(e) => setPetInstructions(e.target.value)}
                  />
                )}
              </div>

              <button onClick={handleSubmit} disabled={submitting} className="btn btn-primary btn-xl w-full">
                {submitting ? <Loader2 className="w-5 h-5 animate-spin" /> : <><CheckCircle className="w-5 h-5" /> Save Address & Continue</>}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
