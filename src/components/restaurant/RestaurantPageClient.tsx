'use client';

import { useState, useRef, useCallback } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useSession } from 'next-auth/react';
import {
  MapPin, Clock, Phone, Globe, Share2, Heart, BadgeCheck, Star,
  Truck, ShoppingBag, ChevronDown, ChevronUp, Plus, Minus,
  FileText, ExternalLink, X,
} from 'lucide-react';
import { useCartStore } from '@/store/cartStore';
import { useUIStore, toast } from '@/store/uiStore';
import { Modal, ConfirmDialog, StarRating, EmptyState } from '@/components/ui/index';
import { formatPrice, getDayName, cn, timeAgo } from '@/lib/utils';
// Types resolved after prisma generate
type MenuItemVariant = { id: string; name: string; options: any[]; isRequired: boolean };
type MenuItemAddon = { id: string; name: string; price: number };

type FullRestaurant = any; // Full restaurant with all relations

export function RestaurantPageClient({ restaurant: r }: { restaurant: FullRestaurant }) {
  const { data: session } = useSession();
  const { openCart } = useUIStore();
  const addItem = useCartStore((s) => s.addItem);
  const cartRestaurantId = useCartStore((s) => s.restaurantId);

  const [activeCategory, setActiveCategory] = useState<string>(r.menuCategories[0]?.id || '');
  const [selectedItem, setSelectedItem] = useState<any>(null);
  const [isSaved, setIsSaved] = useState(false);
  const [showHours, setShowHours] = useState(false);
  const [switchCartOpen, setSwitchCartOpen] = useState(false);
  const [pendingItem, setPendingItem] = useState<any>(null);
  const sectionRefs = useRef<Record<string, HTMLElement | null>>({});
  const menuNavRef = useRef<HTMLDivElement>(null);

  const scrollToCategory = (id: string) => {
    setActiveCategory(id);
    sectionRefs.current[id]?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    // Also scroll tab into view
    menuNavRef.current?.querySelector(`[data-cat="${id}"]`)?.scrollIntoView({ behavior: 'smooth', inline: 'center' });
  };

  const handleSave = async () => {
    if (!session) { window.location.href = '/login'; return; }
    setIsSaved(!isSaved);
    try {
      await fetch('/api/restaurants/' + r.id + '/save', { method: isSaved ? 'DELETE' : 'POST' });
    } catch { setIsSaved(isSaved); }
  };

  const handleShare = () => {
    if (navigator.share) {
      navigator.share({ title: r.name, text: r.tagline || '', url: window.location.href });
    } else {
      navigator.clipboard.writeText(window.location.href);
      toast.success('Link copied!');
    }
  };

  const handleAddToCart = (item: any, variants: any[], addons: any[], quantity: number, notes: string) => {
    if (cartRestaurantId && cartRestaurantId !== r.id) {
      setPendingItem({ item, variants, addons, quantity, notes });
      setSwitchCartOpen(true);
      return;
    }
    doAddToCart(item, variants, addons, quantity, notes);
  };

  const doAddToCart = (item: any, variants: any[], addons: any[], quantity: number, notes: string) => {
    const result = addItem({
      menuItemId: item.id,
      restaurantId: r.id,
      restaurantName: r.name,
      restaurantSlug: r.slug,
      name: item.name,
      price: item.price,
      image: item.image,
      quantity,
      variants,
      addons,
      notes,
    });
    if (result.success) {
      toast.success(`${item.name} added to cart`, `${quantity}x added`);
      setSelectedItem(null);
      openCart();
    }
  };

  const todayHours = r.hours.find((h: any) => h.dayOfWeek === new Date().getDay());

  return (
    <div className="bg-stone-50">
      {/* Cover image */}
      <div className="relative h-52 md:h-80 bg-stone-200 overflow-hidden">
        {r.coverImage && (
          <Image src={r.coverImage} alt={r.name} fill className="object-cover" priority sizes="100vw" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/20 to-transparent" />

        {/* Back button on mobile */}
        <div className="absolute top-4 left-4 md:hidden">
          <Link href="/restaurants" className="w-8 h-8 bg-white/90 rounded-full flex items-center justify-center shadow-sm">
            ‹
          </Link>
        </div>
      </div>

      {/* Restaurant info card */}
      <div className="section-container">
        <div className="card -mt-12 md:-mt-20 relative z-10 p-4 md:p-6 mb-4">
          <div className="flex items-start gap-4">
            {/* Logo */}
            <div className="relative w-16 h-16 md:w-24 md:h-24 rounded-2xl overflow-hidden bg-stone-100 border-4 border-white shadow-md flex-shrink-0 -mt-10 md:-mt-14">
              {r.logoImage ? (
                <Image src={r.logoImage} alt={`${r.name} logo`} fill className="object-cover" />
              ) : (
                <div className="w-full h-full bg-primary-100 flex items-center justify-center text-2xl">🍽️</div>
              )}
            </div>

            {/* Info */}
            <div className="flex-1 min-w-0 pt-2 md:pt-0">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h1 className="font-display font-bold text-xl md:text-2xl text-stone-900">{r.name}</h1>
                    {r.isVerified && <BadgeCheck className="w-5 h-5 text-primary flex-shrink-0" aria-label="Verified" />}
                  </div>
                  {r.tagline && <p className="text-sm text-muted mt-0.5">{r.tagline}</p>}
                </div>

                {/* Actions */}
                <div className="flex items-center gap-2 flex-shrink-0">
                  <button onClick={handleSave} className={cn('p-2 rounded-xl border transition-colors', isSaved ? 'border-red-200 bg-red-50 text-red-500' : 'border-border hover:bg-stone-50 text-muted')} aria-label="Save restaurant">
                    <Heart className={cn('w-4 h-4', isSaved && 'fill-red-500')} />
                  </button>
                  <button onClick={handleShare} className="p-2 rounded-xl border border-border hover:bg-stone-50 text-muted transition-colors" aria-label="Share">
                    <Share2 className="w-4 h-4" />
                  </button>
                  <Link href={`/quotations/request?restaurant=${r.id}`} className="hidden sm:flex items-center gap-1.5 px-3 py-2 rounded-xl border border-primary text-primary text-sm font-medium hover:bg-primary-50 transition-colors">
                    <FileText className="w-4 h-4" /> Get Quote
                  </Link>
                </div>
              </div>

              {/* Meta row */}
              <div className="flex flex-wrap items-center gap-3 mt-3 text-sm">
                {r.avgRating > 0 && <StarRating rating={r.avgRating} count={r.totalReviews} />}
                <span className="text-muted">·</span>
                <span className={cn('flex items-center gap-1 text-xs font-medium', r.isOpen ? 'text-green-600' : 'text-muted')}>
                  <span className={cn('w-2 h-2 rounded-full flex-shrink-0', r.isOpen ? 'bg-green-500' : 'bg-stone-300')} />
                  {r.isOpen ? 'Open now' : 'Currently closed'}
                </span>
                {r.city && (
                  <span className="flex items-center gap-1 text-xs text-muted">
                    <MapPin className="w-3.5 h-3.5" /> {r.suburb ? `${r.suburb}, ` : ''}{r.city}
                  </span>
                )}
              </div>

              {/* Service pills */}
              <div className="flex flex-wrap gap-2 mt-3">
                {r.deliveryEnabled && (
                  <span className="flex items-center gap-1 px-2.5 py-1 bg-primary-50 text-primary rounded-full text-xs font-medium">
                    <Truck className="w-3 h-3" /> Delivery {r.deliveryFee > 0 ? `from ${formatPrice(r.deliveryFee)}` : '· Free'}
                  </span>
                )}
                {r.pickupEnabled && (
                  <span className="flex items-center gap-1 px-2.5 py-1 bg-stone-100 text-stone-600 rounded-full text-xs font-medium">
                    <ShoppingBag className="w-3 h-3" /> Pickup available
                  </span>
                )}
                {r.avgPrepTime > 0 && (
                  <span className="flex items-center gap-1 px-2.5 py-1 bg-stone-100 text-stone-600 rounded-full text-xs font-medium">
                    <Clock className="w-3 h-3" /> ~{r.avgPrepTime} min prep
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Description */}
          {r.description && (
            <p className="text-sm text-stone-600 mt-4 leading-relaxed border-t border-border pt-4">{r.description}</p>
          )}

          {/* Hours toggle */}
          {r.hours.length > 0 && (
            <div className="mt-4 pt-4 border-t border-border">
              <button
                onClick={() => setShowHours(!showHours)}
                className="flex items-center gap-2 text-sm text-stone-700 hover:text-primary transition-colors"
              >
                <Clock className="w-4 h-4" />
                {todayHours && !todayHours.isClosed
                  ? `Today: ${todayHours.openTime} – ${todayHours.closeTime}`
                  : 'Closed today'}
                {showHours ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
              </button>
              {showHours && (
                <div className="mt-3 grid grid-cols-2 gap-1 text-xs animate-fade-in">
                  {r.hours.map((h: any) => (
                    <div key={h.dayOfWeek} className={cn('flex justify-between px-3 py-1.5 rounded-lg', h.dayOfWeek === new Date().getDay() ? 'bg-primary-50 text-primary font-medium' : 'text-stone-600')}>
                      <span>{getDayName(h.dayOfWeek).slice(0, 3)}</span>
                      <span>{h.isClosed ? 'Closed' : `${h.openTime}–${h.closeTime}`}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Menu navigation */}
        {r.menuCategories.length > 0 && (
          <div className="sticky top-16 md:top-18 z-20 bg-stone-50 py-2 -mx-4 px-4 border-b border-border">
            <div ref={menuNavRef} className="flex gap-2 overflow-x-auto no-scrollbar menu-nav">
              {r.menuCategories.map((cat: any) => (
                <button
                  key={cat.id}
                  data-cat={cat.id}
                  onClick={() => scrollToCategory(cat.id)}
                  className={cn(
                    'flex-shrink-0 px-4 py-2 rounded-xl text-sm font-medium transition-all duration-150 border',
                    activeCategory === cat.id
                      ? 'bg-primary text-white border-primary shadow-sm'
                      : 'bg-white text-stone-600 border-border hover:border-primary/40 hover:text-primary'
                  )}
                >
                  {cat.name} <span className="text-xs opacity-60 ml-1">({cat.items.length})</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Menu sections */}
        <div className="py-4 space-y-8">
          {r.menuCategories.map((cat: any) => (
            <section
              key={cat.id}
              ref={(el) => { sectionRefs.current[cat.id] = el; }}
              className="scroll-mt-40"
            >
              <h2 className="font-display font-bold text-lg text-stone-900 mb-1">{cat.name}</h2>
              {cat.description && <p className="text-sm text-muted mb-4">{cat.description}</p>}

              <div className="space-y-3">
                {cat.items.map((item: any) => (
                  <MenuItemRow
                    key={item.id}
                    item={item}
                    isOpen={r.isOpen}
                    onSelect={() => setSelectedItem(item)}
                  />
                ))}
                {cat.items.length === 0 && (
                  <p className="text-sm text-muted italic px-4">No items in this category yet.</p>
                )}
              </div>
            </section>
          ))}
        </div>

        {/* Reviews */}
        {r.reviews.length > 0 && (
          <section className="py-6 border-t border-border">
            <h2 className="font-display font-bold text-xl text-stone-900 mb-4">Customer Reviews</h2>
            <div className="space-y-4">
              {r.reviews.map((review: any) => (
                <div key={review.id} className="card p-4">
                  <div className="flex items-start gap-3">
                    <div className="w-9 h-9 bg-primary-100 text-primary rounded-full flex items-center justify-center text-sm font-bold flex-shrink-0">
                      {review.customer.name?.[0]?.toUpperCase()}
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-sm font-semibold text-stone-900">{review.customer.name}</span>
                        <StarRating rating={review.rating} size="sm" />
                        <span className="text-xs text-muted ml-auto">{timeAgo(review.createdAt)}</span>
                      </div>
                      {review.comment && <p className="text-sm text-stone-600 leading-relaxed">{review.comment}</p>}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Delivery zones */}
        {r.deliveryZones.length > 0 && (
          <section className="py-6 border-t border-border mb-8">
            <h2 className="font-display font-bold text-lg text-stone-900 mb-3">Delivery Areas</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {r.deliveryZones.map((zone: any) => (
                <div key={zone.id} className="flex items-center justify-between p-3 bg-white rounded-xl border border-border">
                  <div>
                    <p className="text-sm font-medium text-stone-900">{zone.name}</p>
                    {zone.radiusKm && <p className="text-xs text-muted">Within {zone.radiusKm}km</p>}
                  </div>
                  <span className="text-sm font-semibold text-primary">{zone.fee > 0 ? formatPrice(zone.fee) : 'Free'}</span>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>

      {/* Mobile floating quote button */}
      <div className="fixed bottom-20 right-4 md:hidden z-30">
        <Link href={`/quotations/request?restaurant=${r.id}`} className="flex items-center gap-2 px-4 py-3 bg-primary text-white rounded-2xl shadow-card-lg text-sm font-semibold">
          <FileText className="w-4 h-4" /> Get Quote
        </Link>
      </div>

      {/* Item customizer modal */}
      {selectedItem && (
        <ItemCustomizerModal
          item={selectedItem}
          restaurantName={r.name}
          onClose={() => setSelectedItem(null)}
          onAdd={(variants, addons, qty, notes) => handleAddToCart(selectedItem, variants, addons, qty, notes)}
        />
      )}

      {/* Switch cart confirm */}
      <ConfirmDialog
        isOpen={switchCartOpen}
        onClose={() => { setSwitchCartOpen(false); setPendingItem(null); }}
        onConfirm={() => {
          useCartStore.getState().clearCart();
          setSwitchCartOpen(false);
          if (pendingItem) {
            doAddToCart(pendingItem.item, pendingItem.variants, pendingItem.addons, pendingItem.quantity, pendingItem.notes);
            setPendingItem(null);
          }
        }}
        title="Start a new cart?"
        message={`Your cart currently has items from another restaurant. Starting a new order will remove those items.`}
        confirmLabel="Clear & Start New Cart"
        variant="danger"
      />
    </div>
  );
}

// ===== Menu Item Row =====

function MenuItemRow({ item, isOpen, onSelect }: { item: any; isOpen: boolean; onSelect: () => void }) {
  return (
    <button
      onClick={isOpen && item.isAvailable ? onSelect : undefined}
      className={cn(
        'w-full flex gap-3 p-4 bg-white rounded-xl border border-border text-left transition-all duration-150',
        isOpen && item.isAvailable ? 'hover:shadow-card-hover hover:border-primary/30 cursor-pointer' : 'opacity-60 cursor-default'
      )}
      disabled={!isOpen || !item.isAvailable}
      aria-disabled={!isOpen || !item.isAvailable}
    >
      <div className="flex-1 min-w-0">
        <div className="flex items-start justify-between gap-2">
          <div className="flex-1">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-sm font-semibold text-stone-900">{item.name}</h3>
              {item.isFeatured && <span className="badge bg-gold/15 text-amber-700 text-[10px]">★ Popular</span>}
            </div>
            {item.description && <p className="text-xs text-muted mt-1 line-clamp-2 leading-relaxed">{item.description}</p>}
            {item.allergens?.length > 0 && (
              <p className="text-[10px] text-stone-400 mt-1">Contains: {item.allergens.join(', ')}</p>
            )}
          </div>
          {/* Price */}
          <div className="flex-shrink-0 text-right">
            <div className="flex items-baseline gap-1.5">
              {item.compareAtPrice && item.compareAtPrice > item.price && (
                <span className="text-xs text-muted line-through">{formatPrice(item.compareAtPrice)}</span>
              )}
              <span className="font-bold text-sm text-stone-900">{formatPrice(item.price)}</span>
            </div>
            {!item.isAvailable && <span className="text-[10px] text-red-500 mt-0.5 block">Sold out</span>}
          </div>
        </div>
      </div>

      {/* Image */}
      {item.image && (
        <div className="relative w-20 h-20 md:w-24 md:h-24 rounded-xl overflow-hidden bg-stone-100 flex-shrink-0">
          <Image src={item.image} alt={item.name} fill className="object-cover" sizes="96px" />
          {item.isAvailable && isOpen && (
            <div className="absolute bottom-1.5 right-1.5 w-6 h-6 bg-primary text-white rounded-full flex items-center justify-center shadow-md">
              <Plus className="w-3.5 h-3.5" />
            </div>
          )}
        </div>
      )}
    </button>
  );
}

// ===== Item Customizer Modal =====

function ItemCustomizerModal({ item, restaurantName, onClose, onAdd }: {
  item: any; restaurantName: string; onClose: () => void;
  onAdd: (variants: any[], addons: any[], qty: number, notes: string) => void;
}) {
  const [quantity, setQuantity] = useState(1);
  const [notes, setNotes] = useState('');
  const [selectedVariants, setSelectedVariants] = useState<Record<string, { label: string; priceAdjust: number }>>({});
  const [selectedAddons, setSelectedAddons] = useState<Record<string, boolean>>({});

  const variantAdjust = Object.values(selectedVariants).reduce((s, v) => s + v.priceAdjust, 0);
  const addonTotal = item.addons.filter((a: any) => selectedAddons[a.id]).reduce((s: number, a: any) => s + a.price, 0);
  const unitPrice = item.price + variantAdjust + addonTotal;
  const total = unitPrice * quantity;

  const canAdd = item.variants.every((v: any) => !v.isRequired || selectedVariants[v.id]);

  const handleAdd = () => {
    const variants = Object.entries(selectedVariants).map(([variantId, opt]) => ({
      name: item.variants.find((v: any) => v.id === variantId)?.name || '',
      selectedOption: opt.label,
      priceAdjust: opt.priceAdjust,
    }));
    const addons = item.addons.filter((a: any) => selectedAddons[a.id]).map((a: any) => ({
      id: a.id, name: a.name, price: a.price,
    }));
    onAdd(variants, addons, quantity, notes);
  };

  return (
    <Modal isOpen onClose={onClose} size="md">
      {/* Header image */}
      {item.image && (
        <div className="relative h-44 bg-stone-100">
          <Image src={item.image} alt={item.name} fill className="object-cover" />
        </div>
      )}

      <div className="p-5 space-y-5">
        {/* Item info */}
        <div>
          <div className="flex items-start justify-between gap-3">
            <h2 className="font-display font-bold text-lg text-stone-900">{item.name}</h2>
            <span className="font-bold text-primary text-lg flex-shrink-0">{formatPrice(item.price)}</span>
          </div>
          {item.description && <p className="text-sm text-muted mt-1 leading-relaxed">{item.description}</p>}
        </div>

        {/* Variants */}
        {item.variants.map((variant: MenuItemVariant & { options: any[] }) => (
          <div key={variant.id}>
            <p className="text-sm font-semibold text-stone-900 mb-2">
              {variant.name} {variant.isRequired && <span className="text-red-500">*</span>}
            </p>
            <div className="space-y-2">
              {(variant.options as any[]).map((opt: any) => (
                <label key={opt.label} className="flex items-center justify-between p-3 border border-border rounded-xl cursor-pointer hover:border-primary/40 transition-colors">
                  <div className="flex items-center gap-3">
                    <input
                      type="radio"
                      name={variant.id}
                      checked={selectedVariants[variant.id]?.label === opt.label}
                      onChange={() => setSelectedVariants(prev => ({ ...prev, [variant.id]: { label: opt.label, priceAdjust: opt.priceAdjust || 0 } }))}
                      className="accent-primary"
                    />
                    <span className="text-sm text-stone-800">{opt.label}</span>
                  </div>
                  {opt.priceAdjust > 0 && <span className="text-sm text-muted">+{formatPrice(opt.priceAdjust)}</span>}
                </label>
              ))}
            </div>
          </div>
        ))}

        {/* Addons */}
        {item.addons.length > 0 && (
          <div>
            <p className="text-sm font-semibold text-stone-900 mb-2">Add-ons (optional)</p>
            <div className="space-y-2">
              {item.addons.map((addon: MenuItemAddon) => (
                <label key={addon.id} className="flex items-center justify-between p-3 border border-border rounded-xl cursor-pointer hover:border-primary/40 transition-colors">
                  <div className="flex items-center gap-3">
                    <input
                      type="checkbox"
                      checked={selectedAddons[addon.id] || false}
                      onChange={(e) => setSelectedAddons(prev => ({ ...prev, [addon.id]: e.target.checked }))}
                      className="accent-primary rounded"
                    />
                    <span className="text-sm text-stone-800">{addon.name}</span>
                  </div>
                  {addon.price > 0 && <span className="text-sm text-muted">+{formatPrice(addon.price)}</span>}
                </label>
              ))}
            </div>
          </div>
        )}

        {/* Special instructions */}
        <div>
          <label className="label">Special instructions (optional)</label>
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Any special requests? Allergies? Spice level?"
            rows={2}
            className="input resize-none text-sm"
          />
        </div>

        {/* Quantity + Add */}
        <div className="flex items-center gap-4 pt-2">
          <div className="flex items-center border border-border rounded-xl overflow-hidden">
            <button onClick={() => setQuantity(Math.max(1, quantity - 1))} className="px-4 py-2.5 text-stone-600 hover:bg-stone-50 transition-colors" aria-label="Decrease">
              <Minus className="w-4 h-4" />
            </button>
            <span className="px-4 py-2.5 font-semibold text-stone-900 min-w-[40px] text-center">{quantity}</span>
            <button onClick={() => setQuantity(quantity + 1)} className="px-4 py-2.5 text-stone-600 hover:bg-stone-50 transition-colors" aria-label="Increase">
              <Plus className="w-4 h-4" />
            </button>
          </div>
          <button
            onClick={handleAdd}
            disabled={!canAdd}
            className="flex-1 btn btn-primary btn-lg"
          >
            Add {quantity > 1 ? `${quantity}× ` : ''}— {formatPrice(total)}
          </button>
        </div>
        {!canAdd && <p className="text-xs text-red-500 text-center">Please select all required options</p>}
      </div>
    </Modal>
  );
}
