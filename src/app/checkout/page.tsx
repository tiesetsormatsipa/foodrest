'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { MapPin, ShoppingBag, Clock, CreditCard, ChevronRight, Loader2 } from 'lucide-react';
import { useCartStore } from '@/store/cartStore';
import { useUIStore, toast } from '@/store/uiStore';
import { Input, Textarea, Select, Toggle } from '@/components/ui/index';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { checkoutSchema, type CheckoutInput } from '@/lib/validations';
import { formatPrice, cn } from '@/lib/utils';
import Image from 'next/image';
import Link from 'next/link';

export default function CheckoutPage() {
  const router = useRouter();
  const { data: session, status } = useSession();
  const { items, restaurantName, restaurantSlug, getSubtotal, getTotalItems, discountAmount, couponCode, clearCart } = useCartStore();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [serviceType, setServiceType] = useState<'DELIVERY' | 'PICKUP'>('DELIVERY');

  const subtotal = getSubtotal();
  const estimatedDeliveryFee = serviceType === 'DELIVERY' ? 25 : 0;
  const serviceFee = Math.round(subtotal * 0.05 * 100) / 100; // 5%
  const discount = discountAmount || 0;
  const total = subtotal + estimatedDeliveryFee + serviceFee - discount;

  const { register, handleSubmit, formState: { errors }, watch } = useForm<CheckoutInput>({
    resolver: zodResolver(checkoutSchema),
    defaultValues: { serviceType: 'DELIVERY', paymentProvider: 'test' },
  });

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.replace('/login?callbackUrl=/checkout');
    }
  }, [router, status]);

  if (status === 'loading' || status === 'unauthenticated') {
    return null;
  }

  if (items.length === 0) {
    return (
      <>
        <Navbar />
        <main className="min-h-screen flex items-center justify-center">
          <div className="text-center px-4">
            <div className="text-5xl mb-4">🛍️</div>
            <h1 className="font-display font-bold text-xl text-stone-900 mb-2">Your cart is empty</h1>
            <p className="text-muted mb-6">Add some items before checking out.</p>
            <Link href="/restaurants" className="btn btn-primary btn-lg">Browse Restaurants</Link>
          </div>
        </main>
        <Footer />
      </>
    );
  }

  const onSubmit = async (data: CheckoutInput) => {
    setIsSubmitting(true);
    try {
      const payload = {
        ...data,
        serviceType,
        items: items.map((i) => ({
          menuItemId: i.menuItemId,
          name: i.name,
          price: i.price,
          quantity: i.quantity,
          variants: i.variants,
          addons: i.addons,
          notes: i.notes,
          subtotal: i.lineTotal,
        })),
        subtotal,
        deliveryFee: serviceType === 'DELIVERY' ? estimatedDeliveryFee : 0,
        serviceFee,
        discountAmount: discount,
        total,
        restaurantId: items[0]?.restaurantId,
        couponCode: couponCode || undefined,
      };

      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to place order');

      clearCart();
      toast.success('Order placed!', 'Your order has been confirmed.');
      router.push(`/orders/${json.data.id}?payment=success`);
    } catch (err: any) {
      toast.error('Order failed', err.message || 'Please try again.');
      setIsSubmitting(false);
    }
  };

  return (
    <>
      <Navbar />
      <main className="min-h-screen bg-stone-50 py-8 pb-20 md:pb-8">
        <div className="section-container max-w-5xl">
          <div className="mb-6">
            <h1 className="font-display font-bold text-2xl md:text-3xl text-stone-900">Checkout</h1>
            <p className="text-sm text-muted mt-1">
              {getTotalItems()} items from <Link href={`/restaurants/${restaurantSlug}`} className="text-primary hover:underline">{restaurantName}</Link>
            </p>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="grid grid-cols-1 lg:grid-cols-5 gap-6">
            {/* Left — form */}
            <div className="lg:col-span-3 space-y-5">
              {/* Service type */}
              <section className="card p-5">
                <h2 className="font-semibold text-stone-900 mb-4">How would you like to receive your order?</h2>
                <div className="grid grid-cols-2 gap-3">
                  {(['DELIVERY', 'PICKUP'] as const).map((type) => (
                    <button
                      key={type}
                      type="button"
                      onClick={() => setServiceType(type)}
                      className={cn(
                        'flex flex-col items-center gap-2 p-4 rounded-2xl border-2 transition-all duration-150',
                        serviceType === type ? 'border-primary bg-primary-50' : 'border-border hover:border-stone-300'
                      )}
                    >
                      <span className="text-2xl">{type === 'DELIVERY' ? '🚚' : '🛍️'}</span>
                      <span className={cn('text-sm font-semibold', serviceType === type ? 'text-primary' : 'text-stone-700')}>
                        {type === 'DELIVERY' ? 'Delivery' : 'Pickup'}
                      </span>
                      <span className="text-xs text-muted text-center">
                        {type === 'DELIVERY' ? `Delivered to your address` : 'Collect from the restaurant'}
                      </span>
                    </button>
                  ))}
                </div>
              </section>

              {/* Delivery address */}
              {serviceType === 'DELIVERY' && (
                <section className="card p-5">
                  <h2 className="font-semibold text-stone-900 mb-4 flex items-center gap-2">
                    <MapPin className="w-4 h-4 text-primary" /> Delivery Address
                  </h2>
                  <div className="space-y-4">
                    <Input label="Street address" placeholder="e.g. 12 Main Street, Flat 3" {...register('deliveryAddress')} error={errors.deliveryAddress?.message} required />
                    <div className="grid grid-cols-2 gap-3">
                      <Input label="Suburb" placeholder="e.g. Sandton" {...register('deliverySuburb')} />
                      <Input label="City" placeholder="e.g. Johannesburg" {...register('deliveryCity')} />
                    </div>
                    <Input label="Delivery instructions" placeholder="Gate code, floor number, landmarks…" {...register('deliveryNotes')} />
                  </div>
                </section>
              )}

              {/* Scheduled time */}
              <section className="card p-5">
                <h2 className="font-semibold text-stone-900 mb-4 flex items-center gap-2">
                  <Clock className="w-4 h-4 text-primary" /> When do you need this?
                </h2>
                <div className="space-y-3">
                  <div className="grid grid-cols-2 gap-3">
                    <button type="button" className="p-3 rounded-xl border-2 border-primary bg-primary-50 text-sm font-medium text-primary">
                      ASAP
                    </button>
                    <button type="button" className="p-3 rounded-xl border-2 border-border text-sm font-medium text-stone-600 hover:border-stone-300">
                      Schedule for later
                    </button>
                  </div>
                </div>
              </section>

              {/* Special instructions */}
              <section className="card p-5">
                <h2 className="font-semibold text-stone-900 mb-4">Special Instructions</h2>
                <Input label="Notes for the restaurant" placeholder="Allergies, special requests, no onions…" {...register('notes')} />
              </section>

              {/* Payment */}
              <section className="card p-5">
                <h2 className="font-semibold text-stone-900 mb-4 flex items-center gap-2">
                  <CreditCard className="w-4 h-4 text-primary" /> Payment Method
                </h2>
                <div className="space-y-2">
                  {[
                    { value: 'test', label: '🧪 Test Payment (Demo)', desc: 'For testing only — no real charge' },
                    { value: 'payfast', label: '💳 PayFast', desc: 'Card, EFT, SnapScan · Coming soon', disabled: true },
                    { value: 'yoco', label: '💳 Yoco', desc: 'Card payments · Coming soon', disabled: true },
                  ].map((method) => (
                    <label
                      key={method.value}
                      className={cn(
                        'flex items-center gap-3 p-4 rounded-xl border-2 cursor-pointer transition-all',
                        method.disabled ? 'opacity-40 cursor-not-allowed border-border' : 'border-border hover:border-primary/40'
                      )}
                    >
                      <input type="radio" value={method.value} disabled={method.disabled} defaultChecked={method.value === 'test'} {...register('paymentProvider')} className="accent-primary" />
                      <div>
                        <p className="text-sm font-medium text-stone-900">{method.label}</p>
                        <p className="text-xs text-muted">{method.desc}</p>
                      </div>
                    </label>
                  ))}
                </div>
              </section>
            </div>

            {/* Right — order summary */}
            <div className="lg:col-span-2">
              <div className="card p-5 sticky top-24">
                <h2 className="font-semibold text-stone-900 mb-4">Order Summary</h2>

                {/* Items */}
                <ul className="space-y-3 mb-4 max-h-64 overflow-y-auto">
                  {items.map((item) => (
                    <li key={item.id} className="flex gap-3">
                      {item.image && (
                        <div className="relative w-12 h-12 rounded-lg overflow-hidden bg-stone-100 flex-shrink-0">
                          <Image src={item.image} alt={item.name} fill className="object-cover" sizes="48px" />
                        </div>
                      )}
                      <div className="flex-1 min-w-0">
                        <div className="flex justify-between gap-1">
                          <p className="text-xs font-medium text-stone-900 line-clamp-1">{item.quantity}× {item.name}</p>
                          <p className="text-xs font-semibold text-stone-900 flex-shrink-0">{formatPrice(item.lineTotal)}</p>
                        </div>
                        {item.variants.length > 0 && (
                          <p className="text-[10px] text-muted">{item.variants.map(v => v.selectedOption).join(', ')}</p>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>

                {/* Coupon */}
                <div className="flex gap-2 mb-4">
                  <input placeholder="Coupon code" className="input text-sm flex-1 py-2" />
                  <button type="button" className="btn btn-secondary btn-sm px-4">Apply</button>
                </div>

                {/* Totals */}
                <div className="space-y-2 text-sm border-t border-border pt-4">
                  <div className="flex justify-between text-stone-600"><span>Subtotal</span><span>{formatPrice(subtotal)}</span></div>
                  {serviceType === 'DELIVERY' && (
                    <div className="flex justify-between text-stone-600"><span>Delivery fee</span><span>{formatPrice(estimatedDeliveryFee)}</span></div>
                  )}
                  <div className="flex justify-between text-stone-600"><span>Service fee (5%)</span><span>{formatPrice(serviceFee)}</span></div>
                  {discount > 0 && (
                    <div className="flex justify-between text-green-600"><span>Discount</span><span>−{formatPrice(discount)}</span></div>
                  )}
                  <div className="flex justify-between font-bold text-stone-900 text-base border-t border-border pt-2">
                    <span>Total</span>
                    <span className="text-primary">{formatPrice(total)}</span>
                  </div>
                </div>

                {/* Place order */}
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="btn btn-primary btn-lg w-full mt-5 group"
                >
                  {isSubmitting ? (
                    <><Loader2 className="w-4 h-4 animate-spin" /> Placing order…</>
                  ) : (
                    <>Place Order · {formatPrice(total)} <ChevronRight className="w-4 h-4 transition-transform group-hover:translate-x-1" /></>
                  )}
                </button>

                <p className="text-xs text-center text-muted mt-3">
                  By placing your order, you agree to our <a href="/about#terms" className="underline">Terms of Service</a>.
                </p>
              </div>
            </div>
          </form>
        </div>
      </main>
      <Footer />
    </>
  );
}
