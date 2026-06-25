'use client';

import { useEffect, useMemo, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useSession } from 'next-auth/react';
import {
  ArrowLeft,
  BadgeCheck,
  CalendarDays,
  ChevronRight,
  Clock,
  FileText,
  Loader2,
  Minus,
  Plus,
  Search,
  ShoppingBag,
  Trash2,
  Truck,
  Users,
} from 'lucide-react';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { EmptyState, Input, Select, Textarea } from '@/components/ui/index';
import { toast } from '@/store/uiStore';
import { cn, formatPrice } from '@/lib/utils';

const EVENT_TYPES = [
  'Birthday Party',
  'Corporate Function',
  'Wedding',
  'Funeral / Wake',
  'Church Event',
  'School Event',
  'Sports Event',
  'Year-End Function',
  'Graduation',
  'Other',
];

type RestaurantOption = {
  id: string;
  slug: string;
  name: string;
  suburb?: string | null;
  city?: string | null;
};

type MenuItem = {
  id: string;
  name: string;
  description?: string | null;
  price: number;
  image?: string | null;
  tags: string[];
  allergens: string[];
  isAvailable: boolean;
  isFeatured: boolean;
  variants?: Array<{ name: string; options: any; isRequired?: boolean }>;
  addons?: Array<{ name: string; price: number }>;
};

type MenuCategory = {
  id: string;
  name: string;
  description?: string | null;
  items: MenuItem[];
};

type QuoteRestaurant = RestaurantOption & {
  tagline?: string | null;
  logoImage?: string | null;
  coverImage?: string | null;
  deliveryEnabled: boolean;
  pickupEnabled: boolean;
  deliveryFee: number;
  quotationLeadTime: number;
  minOrderAmount: number;
  avgRating: number;
  totalReviews: number;
  menuCategories: MenuCategory[];
};

type SelectedQuoteItem = {
  key: string;
  menuItemId?: string;
  name: string;
  price: number;
  quantity: number;
  notes: string;
  image?: string | null;
  custom?: boolean;
};

export default function QuotationRequestPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { data: session } = useSession();
  const prefilledRestaurantId = searchParams.get('restaurant') || '';

  const [restaurantOptions, setRestaurantOptions] = useState<RestaurantOption[]>([]);
  const [restaurantRef, setRestaurantRef] = useState(prefilledRestaurantId);
  const [restaurant, setRestaurant] = useState<QuoteRestaurant | null>(null);
  const [menuLoading, setMenuLoading] = useState(false);
  const [menuError, setMenuError] = useState('');
  const [query, setQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState('');

  const [eventDate, setEventDate] = useState('');
  const [eventType, setEventType] = useState('');
  const [headCount, setHeadCount] = useState('');
  const [serviceType, setServiceType] = useState<'PICKUP' | 'DELIVERY'>('PICKUP');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [notes, setNotes] = useState('');
  const [selectedItems, setSelectedItems] = useState<SelectedQuoteItem[]>([]);
  const [customName, setCustomName] = useState('');
  const [customQty, setCustomQty] = useState(1);
  const [customNotes, setCustomNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    fetch('/api/restaurants?pageSize=50&sort=rating')
      .then((res) => res.json())
      .then((json) => {
        if (json.success) setRestaurantOptions(json.data);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!restaurantRef) {
      setRestaurant(null);
      return;
    }

    setMenuLoading(true);
    setMenuError('');
    fetch(`/api/quotations/menu?restaurant=${encodeURIComponent(restaurantRef)}`)
      .then((res) => res.json())
      .then((json) => {
        if (!json.success) throw new Error(json.error || 'Could not load restaurant menu');
        setRestaurant(json.data);
        setRestaurantRef(json.data.id);
        setActiveCategory(json.data.menuCategories?.[0]?.id || '');
        setSelectedItems([]);
        setServiceType(json.data.pickupEnabled ? 'PICKUP' : 'DELIVERY');
      })
      .catch((err) => {
        setRestaurant(null);
        setMenuError(err.message || 'Could not load restaurant menu');
      })
      .finally(() => setMenuLoading(false));
  }, [restaurantRef]);

  const allMenuItems = useMemo(() => {
    if (!restaurant) return [];
    return restaurant.menuCategories.flatMap((category) =>
      category.items.map((item) => ({ ...item, categoryName: category.name })),
    );
  }, [restaurant]);

  const filteredCategories = useMemo(() => {
    if (!restaurant) return [];
    const normalizedQuery = query.trim().toLowerCase();
    if (!normalizedQuery) return restaurant.menuCategories;
    return restaurant.menuCategories
      .map((category) => ({
        ...category,
        items: category.items.filter((item) => {
          return (
            item.name.toLowerCase().includes(normalizedQuery) ||
            item.description?.toLowerCase().includes(normalizedQuery) ||
            item.tags.some((tag) => tag.toLowerCase().includes(normalizedQuery))
          );
        }),
      }))
      .filter((category) => category.items.length > 0);
  }, [query, restaurant]);

  const subtotal = selectedItems.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const estimatedDeliveryFee = serviceType === 'DELIVERY' ? restaurant?.deliveryFee || 0 : 0;
  const estimatedTotal = subtotal + estimatedDeliveryFee;
  const selectedCount = selectedItems.reduce((sum, item) => sum + item.quantity, 0);

  const addMenuItem = (item: MenuItem) => {
    if (!item.isAvailable) return;
    setSelectedItems((current) => {
      const existing = current.find((selected) => selected.menuItemId === item.id && !selected.notes);
      if (existing) {
        return current.map((selected) =>
          selected.key === existing.key ? { ...selected, quantity: selected.quantity + 1 } : selected,
        );
      }
      return current.concat({
        key: item.id,
        menuItemId: item.id,
        name: item.name,
        price: item.price,
        quantity: 1,
        notes: '',
        image: item.image,
      });
    });
  };

  const updateItem = (key: string, patch: Partial<SelectedQuoteItem>) => {
    setSelectedItems((current) => current.map((item) => (item.key === key ? { ...item, ...patch } : item)));
  };

  const removeItem = (key: string) => {
    setSelectedItems((current) => current.filter((item) => item.key !== key));
  };

  const addCustomItem = () => {
    if (!customName.trim()) {
      toast.warning('Add a custom item name', 'Use this only for off-menu catering requests.');
      return;
    }
    setSelectedItems((current) =>
      current.concat({
        key: `custom-${Date.now()}`,
        name: customName.trim(),
        price: 0,
        quantity: Math.max(1, customQty),
        notes: customNotes.trim(),
        custom: true,
      }),
    );
    setCustomName('');
    setCustomQty(1);
    setCustomNotes('');
  };

  const onSubmit = async () => {
    if (!session) {
      router.push('/login?callbackUrl=/quotations/request' + (restaurantRef ? `?restaurant=${restaurantRef}` : ''));
      return;
    }

    if (!restaurant) {
      toast.error('Choose a restaurant', 'Select the business you want to request a quote from.');
      return;
    }
    if (!eventDate) {
      toast.error('Choose an event date', 'The restaurant needs to know when the order is required.');
      return;
    }
    if (serviceType === 'DELIVERY' && !deliveryAddress.trim()) {
      toast.error('Delivery address required', 'Add the delivery address or switch to pickup.');
      return;
    }
    if (selectedItems.length === 0) {
      toast.error('Choose menu items', 'Add at least one menu item or custom catering request.');
      return;
    }

    setIsSubmitting(true);
    try {
      const payload = {
        restaurantId: restaurant.id,
        eventDate,
        eventType: eventType || undefined,
        headCount: headCount ? Number(headCount) : undefined,
        serviceType,
        deliveryAddress: serviceType === 'DELIVERY' ? deliveryAddress : undefined,
        notes: notes || undefined,
        items: selectedItems.map((item) => ({
          menuItemId: item.menuItemId,
          name: item.name,
          quantity: item.quantity,
          unitPrice: item.custom ? 0 : item.price,
          notes: item.notes || undefined,
        })),
      };

      const res = await fetch('/api/quotations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error || 'Failed to submit quotation');

      toast.success('Quotation submitted', `${restaurant.name} can now price and confirm your request.`);
      router.push(`/quotations/${json.data.id}`);
    } catch (err: any) {
      toast.error('Submission failed', err.message || 'Please try again.');
      setIsSubmitting(false);
    }
  };

  return (
    <>
      <Navbar />
      <main className="min-h-screen bg-stone-50 pb-28 md:pb-12">
        <div className="section-container py-6 md:py-8">
          <Link href={restaurant ? `/restaurants/${restaurant.slug}` : '/restaurants'} className="mb-5 inline-flex items-center gap-2 text-sm text-muted transition-colors hover:text-stone-900">
            <ArrowLeft className="h-4 w-4" /> Back to restaurants
          </Link>

          <div className="mb-6 grid gap-5 lg:grid-cols-[minmax(0,1fr)_380px]">
            <div className="rounded-xl border border-border bg-white p-5 shadow-card">
              <div className="mb-5 inline-flex items-center gap-2 rounded-full bg-primary-50 px-3 py-1.5 text-xs font-bold uppercase tracking-[0.16em] text-primary">
                <CalendarDays className="h-4 w-4" />
                Menu-based quotation
              </div>
              <h1 className="text-2xl font-bold text-stone-950 md:text-4xl">Build a bulk quote from the restaurant’s real menu.</h1>
              <p className="mt-3 max-w-3xl text-sm leading-7 text-muted md:text-base">
                Select dishes, quantities, pickup or delivery, event details, and any special notes. The restaurant can accept, decline, or revise the price before you pay.
              </p>
            </div>

            <QuoteSummary
              restaurant={restaurant}
              selectedCount={selectedCount}
              subtotal={subtotal}
              deliveryFee={estimatedDeliveryFee}
              total={estimatedTotal}
              onSubmit={onSubmit}
              submitting={isSubmitting}
            />
          </div>

          <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start">
            <div className="space-y-5">
              <section className="rounded-xl border border-border bg-white p-5 shadow-card">
                <h2 className="mb-4 text-base font-bold text-stone-950">1. Choose the restaurant</h2>
                {prefilledRestaurantId && restaurant ? (
                  <RestaurantHeader restaurant={restaurant} />
                ) : (
                  <div className="grid gap-3 md:grid-cols-[1fr_auto]">
                    <Select
                      label="Restaurant"
                      value={restaurantRef}
                      onChange={(event) => setRestaurantRef(event.target.value)}
                      placeholder="Select a restaurant"
                      options={restaurantOptions.map((option) => ({
                        value: option.id,
                        label: `${option.name}${option.suburb || option.city ? ` - ${[option.suburb, option.city].filter(Boolean).join(', ')}` : ''}`,
                      }))}
                    />
                    <div className="flex items-end">
                      <Link href="/restaurants" className="btn btn-secondary btn-md w-full md:w-auto">
                        Browse first
                      </Link>
                    </div>
                  </div>
                )}
                {menuLoading && <p className="mt-3 text-sm text-muted">Loading menu...</p>}
                {menuError && <p className="mt-3 text-sm text-red-600">{menuError}</p>}
              </section>

              <section className="rounded-xl border border-border bg-white p-5 shadow-card">
                <h2 className="mb-4 text-base font-bold text-stone-950">2. Event and service details</h2>
                <div className="grid gap-4 md:grid-cols-2">
                  <Input
                    type="date"
                    label="Required date"
                    min={new Date().toISOString().split('T')[0]}
                    value={eventDate}
                    onChange={(event) => setEventDate(event.target.value)}
                    required
                  />
                  <Select
                    label="Event type"
                    value={eventType}
                    onChange={(event) => setEventType(event.target.value)}
                    placeholder="Select event type"
                    options={EVENT_TYPES.map((type) => ({ value: type, label: type }))}
                  />
                  <Input
                    type="number"
                    label="Head count"
                    min={1}
                    value={headCount}
                    onChange={(event) => setHeadCount(event.target.value)}
                    leftIcon={<Users className="h-4 w-4" />}
                    placeholder="e.g. 40"
                  />
                  <div>
                    <p className="label">Service option</p>
                    <div className="grid grid-cols-2 gap-2">
                      {(['PICKUP', 'DELIVERY'] as const).map((type) => {
                        const disabled = restaurant ? (type === 'DELIVERY' ? !restaurant.deliveryEnabled : !restaurant.pickupEnabled) : false;
                        return (
                          <button
                            key={type}
                            type="button"
                            disabled={disabled}
                            onClick={() => setServiceType(type)}
                            className={cn(
                              'flex min-h-[48px] items-center justify-center gap-2 rounded-lg border px-3 text-sm font-bold transition-colors disabled:cursor-not-allowed disabled:opacity-40',
                              serviceType === type ? 'border-primary bg-primary-50 text-primary' : 'border-border bg-white text-stone-700 hover:border-primary/40',
                            )}
                          >
                            {type === 'DELIVERY' ? <Truck className="h-4 w-4" /> : <ShoppingBag className="h-4 w-4" />}
                            {type === 'DELIVERY' ? 'Delivery' : 'Pickup'}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
                {serviceType === 'DELIVERY' && (
                  <div className="mt-4">
                    <Input
                      label="Delivery address"
                      value={deliveryAddress}
                      onChange={(event) => setDeliveryAddress(event.target.value)}
                      placeholder="Street, suburb, city, province"
                      required
                    />
                  </div>
                )}
              </section>

              <section className="rounded-xl border border-border bg-white p-5 shadow-card">
                <div className="mb-4 flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
                  <div>
                    <h2 className="text-base font-bold text-stone-950">3. Select menu items</h2>
                    <p className="mt-1 text-sm text-muted">Add quantities directly from the restaurant menu.</p>
                  </div>
                  <label className="relative w-full md:w-72">
                    <span className="sr-only">Search menu</span>
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                    <input
                      value={query}
                      onChange={(event) => setQuery(event.target.value)}
                      placeholder="Search this menu"
                      className="input py-2.5 pl-9"
                    />
                  </label>
                </div>

                {!restaurant && !menuLoading && (
                  <EmptyState
                    icon={<FileText className="h-12 w-12" />}
                    title="Select a restaurant first"
                    description="Once a restaurant is selected, its menu will appear here for quote building."
                  />
                )}

                {restaurant && (
                  <>
                    <div className="mb-4 flex gap-2 overflow-x-auto no-scrollbar">
                      {restaurant.menuCategories.map((category) => (
                        <button
                          key={category.id}
                          type="button"
                          onClick={() => setActiveCategory(category.id)}
                          className={cn(
                            'flex-shrink-0 rounded-lg border px-3 py-2 text-sm font-semibold transition-colors',
                            activeCategory === category.id ? 'border-primary bg-primary text-white' : 'border-border bg-stone-50 text-stone-700 hover:border-primary/40',
                          )}
                        >
                          {category.name}
                        </button>
                      ))}
                    </div>

                    <div className="space-y-6">
                      {filteredCategories.map((category) => (
                        <div key={category.id} className={cn(activeCategory && activeCategory !== category.id && !query ? 'hidden' : '')}>
                          <h3 className="mb-3 text-sm font-bold uppercase tracking-[0.12em] text-stone-500">{category.name}</h3>
                          <div className="grid gap-3">
                            {category.items.map((item) => (
                              <MenuQuoteItem key={item.id} item={item} onAdd={() => addMenuItem(item)} />
                            ))}
                          </div>
                        </div>
                      ))}
                      {filteredCategories.length === 0 && (
                        <div className="rounded-xl border border-dashed border-border p-8 text-center text-sm text-muted">
                          No menu items match your search.
                        </div>
                      )}
                    </div>
                  </>
                )}
              </section>

              <section className="rounded-xl border border-border bg-white p-5 shadow-card">
                <h2 className="mb-1 text-base font-bold text-stone-950">4. Off-menu catering request</h2>
                <p className="mb-4 text-sm text-muted">Use this only when you need something not listed, like extra trays, disposable plates, or a custom combo.</p>
                <div className="grid gap-3 md:grid-cols-[1fr_110px_auto] md:items-end">
                  <Input label="Custom item" value={customName} onChange={(event) => setCustomName(event.target.value)} placeholder="e.g. 2 trays extra chakalaka" />
                  <Input label="Qty" type="number" min={1} value={customQty} onChange={(event) => setCustomQty(Number(event.target.value) || 1)} />
                  <button type="button" onClick={addCustomItem} className="btn btn-secondary btn-md">
                    <Plus className="h-4 w-4" /> Add
                  </button>
                </div>
                <Textarea
                  className="mt-3"
                  label="Custom item notes"
                  value={customNotes}
                  onChange={(event) => setCustomNotes(event.target.value)}
                  rows={2}
                  placeholder="Any details the restaurant needs to price this item."
                />
              </section>

              <section className="rounded-xl border border-border bg-white p-5 shadow-card">
                <h2 className="mb-4 text-base font-bold text-stone-950">5. Notes for the restaurant</h2>
                <Textarea
                  label="Overall quotation notes"
                  value={notes}
                  onChange={(event) => setNotes(event.target.value)}
                  rows={4}
                  placeholder="Dietary requirements, setup time, packaging, allergies, preferred collection time, or event instructions."
                  hint="Optional, but useful for accurate pricing."
                />
              </section>
            </div>

            <aside className="hidden lg:block">
              <SelectedItemsPanel
                items={selectedItems}
                updateItem={updateItem}
                removeItem={removeItem}
                subtotal={subtotal}
                deliveryFee={estimatedDeliveryFee}
                total={estimatedTotal}
              />
            </aside>
          </div>
        </div>

        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-white p-3 shadow-[0_-8px_24px_rgba(0,0,0,0.08)] lg:hidden">
          <div className="mx-auto flex max-w-xl items-center gap-3">
            <div className="min-w-0 flex-1">
              <p className="text-xs text-muted">{selectedCount} item{selectedCount === 1 ? '' : 's'} selected</p>
              <p className="font-bold text-stone-950">{formatPrice(estimatedTotal)} estimated</p>
            </div>
            <button onClick={onSubmit} disabled={isSubmitting} className="btn btn-primary btn-md min-w-[150px]">
              {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <>Submit <ChevronRight className="h-4 w-4" /></>}
            </button>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}

function RestaurantHeader({ restaurant }: { restaurant: QuoteRestaurant }) {
  return (
    <div className="overflow-hidden rounded-xl border border-border bg-stone-50">
      {restaurant.coverImage && (
        <div className="relative h-28 bg-stone-100">
          <Image src={restaurant.coverImage} alt={restaurant.name} fill className="object-cover" sizes="800px" />
        </div>
      )}
      <div className="flex items-center gap-3 p-4">
        <div className="relative h-14 w-14 overflow-hidden rounded-lg bg-white shadow-sm">
          {restaurant.logoImage ? <Image src={restaurant.logoImage} alt="" fill className="object-cover" /> : null}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <p className="truncate font-bold text-stone-950">{restaurant.name}</p>
            <BadgeCheck className="h-4 w-4 flex-shrink-0 text-primary" />
          </div>
          <p className="truncate text-sm text-muted">{restaurant.tagline || [restaurant.suburb, restaurant.city].filter(Boolean).join(', ')}</p>
          <div className="mt-1 flex flex-wrap gap-2 text-xs text-muted">
            <span className="inline-flex items-center gap-1"><Clock className="h-3 w-3" /> Quote lead time: {restaurant.quotationLeadTime}h</span>
            {restaurant.deliveryEnabled && <span>Delivery from {formatPrice(restaurant.deliveryFee)}</span>}
          </div>
        </div>
        <Link href="/restaurants" className="text-xs font-semibold text-primary hover:text-primary-700">
          Change
        </Link>
      </div>
    </div>
  );
}

function MenuQuoteItem({ item, onAdd }: { item: MenuItem; onAdd: () => void }) {
  const optionCount = (item.variants?.length || 0) + (item.addons?.length || 0);

  return (
    <div className={cn('flex gap-3 rounded-xl border border-border bg-white p-3 transition-shadow hover:shadow-card', !item.isAvailable && 'opacity-60')}>
      <div className="relative h-20 w-20 flex-shrink-0 overflow-hidden rounded-lg bg-stone-100">
        {item.image ? <Image src={item.image} alt={item.name} fill className="object-cover" sizes="96px" /> : null}
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h4 className="font-bold text-stone-950">{item.name}</h4>
              {item.isFeatured && <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-700">Popular</span>}
            </div>
            {item.description && <p className="mt-1 line-clamp-2 text-sm leading-6 text-muted">{item.description}</p>}
          </div>
          <p className="whitespace-nowrap text-sm font-bold text-stone-950">{formatPrice(item.price)}</p>
        </div>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          {item.tags.slice(0, 3).map((tag) => (
            <span key={tag} className="rounded-full bg-stone-100 px-2 py-0.5 text-[10px] font-semibold text-stone-600">{tag}</span>
          ))}
          {optionCount > 0 && <span className="rounded-full bg-primary-50 px-2 py-0.5 text-[10px] font-semibold text-primary">{optionCount} options/add-ons</span>}
          {!item.isAvailable && <span className="rounded-full bg-red-50 px-2 py-0.5 text-[10px] font-bold text-red-600">Sold out</span>}
        </div>
      </div>
      <button
        type="button"
        onClick={onAdd}
        disabled={!item.isAvailable}
        className="mt-auto flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-lg bg-primary text-white transition-colors hover:bg-primary-600 disabled:bg-stone-200"
        aria-label={`Add ${item.name}`}
      >
        <Plus className="h-4 w-4" />
      </button>
    </div>
  );
}

function SelectedItemsPanel({
  items,
  updateItem,
  removeItem,
  subtotal,
  deliveryFee,
  total,
}: {
  items: SelectedQuoteItem[];
  updateItem: (key: string, patch: Partial<SelectedQuoteItem>) => void;
  removeItem: (key: string) => void;
  subtotal: number;
  deliveryFee: number;
  total: number;
}) {
  return (
    <div className="sticky top-24 rounded-xl border border-border bg-white p-5 shadow-card">
      <h2 className="font-bold text-stone-950">Selected quote items</h2>
      <p className="mt-1 text-sm text-muted">The restaurant can revise final pricing before payment.</p>

      <div className="mt-5 max-h-[52vh] space-y-3 overflow-y-auto pr-1">
        {items.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border p-6 text-center text-sm text-muted">
            Add menu items to start the quote.
          </div>
        ) : (
          items.map((item) => (
            <div key={item.key} className="rounded-xl border border-border p-3">
              <div className="flex gap-3">
                {item.image && (
                  <div className="relative h-12 w-12 flex-shrink-0 overflow-hidden rounded-lg bg-stone-100">
                    <Image src={item.image} alt="" fill className="object-cover" sizes="64px" />
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <p className="font-semibold leading-5 text-stone-950">{item.name}</p>
                  <p className="text-xs text-muted">{item.custom ? 'Custom request - restaurant will price' : formatPrice(item.price)}</p>
                </div>
                <button type="button" onClick={() => removeItem(item.key)} className="h-8 w-8 rounded-lg text-stone-400 transition-colors hover:bg-red-50 hover:text-red-600" aria-label={`Remove ${item.name}`}>
                  <Trash2 className="mx-auto h-4 w-4" />
                </button>
              </div>
              <div className="mt-3 flex items-center gap-2">
                <button type="button" onClick={() => updateItem(item.key, { quantity: Math.max(1, item.quantity - 1) })} className="flex h-8 w-8 items-center justify-center rounded-lg border border-border">
                  <Minus className="h-3.5 w-3.5" />
                </button>
                <span className="w-8 text-center text-sm font-bold">{item.quantity}</span>
                <button type="button" onClick={() => updateItem(item.key, { quantity: item.quantity + 1 })} className="flex h-8 w-8 items-center justify-center rounded-lg border border-border">
                  <Plus className="h-3.5 w-3.5" />
                </button>
                <p className="ml-auto text-sm font-bold text-stone-950">{item.custom ? 'TBC' : formatPrice(item.price * item.quantity)}</p>
              </div>
              <textarea
                value={item.notes}
                onChange={(event) => updateItem(item.key, { notes: event.target.value })}
                rows={2}
                className="mt-3 w-full resize-none rounded-lg border border-border px-3 py-2 text-xs outline-none focus:ring-2 focus:ring-primary"
                placeholder="Variants, add-ons, spice level, packaging, or item notes"
              />
            </div>
          ))
        )}
      </div>

      <div className="mt-5 space-y-2 border-t border-border pt-4 text-sm">
        <div className="flex justify-between text-muted"><span>Menu subtotal</span><span>{formatPrice(subtotal)}</span></div>
        <div className="flex justify-between text-muted"><span>Estimated delivery</span><span>{deliveryFee ? formatPrice(deliveryFee) : 'R0.00'}</span></div>
        <div className="flex justify-between text-base font-bold text-stone-950"><span>Estimated total</span><span>{formatPrice(total)}</span></div>
        <p className="pt-1 text-xs leading-5 text-muted">Custom items and final bulk pricing can be revised by the restaurant.</p>
      </div>
    </div>
  );
}

function QuoteSummary({
  restaurant,
  selectedCount,
  subtotal,
  deliveryFee,
  total,
  onSubmit,
  submitting,
}: {
  restaurant: QuoteRestaurant | null;
  selectedCount: number;
  subtotal: number;
  deliveryFee: number;
  total: number;
  onSubmit: () => void;
  submitting: boolean;
}) {
  return (
    <div className="rounded-xl border border-border bg-white p-5 shadow-card">
      <p className="text-sm font-bold text-stone-950">Quote summary</p>
      <div className="mt-4 grid grid-cols-3 gap-2 text-center">
        <div className="rounded-lg bg-stone-50 p-3">
          <p className="text-lg font-bold text-stone-950">{selectedCount}</p>
          <p className="text-[11px] text-muted">Items</p>
        </div>
        <div className="rounded-lg bg-stone-50 p-3">
          <p className="text-lg font-bold text-stone-950">{formatPrice(subtotal)}</p>
          <p className="text-[11px] text-muted">Menu</p>
        </div>
        <div className="rounded-lg bg-primary-50 p-3">
          <p className="text-lg font-bold text-primary">{formatPrice(total)}</p>
          <p className="text-[11px] text-primary/70">Estimate</p>
        </div>
      </div>
      {restaurant && (
        <p className="mt-4 text-xs leading-5 text-muted">
          {restaurant.name} usually needs {restaurant.quotationLeadTime} hours lead time. Delivery estimate: {formatPrice(deliveryFee)}.
        </p>
      )}
      <button onClick={onSubmit} disabled={submitting} className="btn btn-primary btn-lg mt-5 hidden w-full lg:flex">
        {submitting ? <><Loader2 className="h-4 w-4 animate-spin" /> Submitting...</> : <>Submit quotation <ChevronRight className="h-4 w-4" /></>}
      </button>
    </div>
  );
}
