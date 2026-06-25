'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { X, Plus, Minus, Trash2, ShoppingBag, ArrowRight, Store } from 'lucide-react';
import { useCartStore } from '@/store/cartStore';
import { useUIStore } from '@/store/uiStore';
import { formatPrice, cn } from '@/lib/utils';

export function CartDrawer() {
  const { isCartOpen, closeCart } = useUIStore();
  const { items, restaurantName, restaurantSlug, updateQuantity, removeItem, getSubtotal, getTotalItems, isEmpty } = useCartStore();

  // Close on Escape
  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') closeCart(); };
    if (isCartOpen) document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, [isCartOpen, closeCart]);

  // Lock body scroll
  useEffect(() => {
    if (isCartOpen) document.body.style.overflow = 'hidden';
    else document.body.style.overflow = '';
    return () => { document.body.style.overflow = ''; };
  }, [isCartOpen]);

  const subtotal = getSubtotal();
  const totalItems = getTotalItems();

  return (
    <>
      {/* Backdrop */}
      {isCartOpen && (
        <div
          className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 animate-fade-in"
          onClick={closeCart}
          aria-hidden="true"
        />
      )}

      {/* Drawer */}
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Shopping cart"
        className={cn(
          'fixed top-0 right-0 h-full w-full sm:w-[420px] bg-white z-50 flex flex-col shadow-drawer transition-transform duration-300 ease-out',
          isCartOpen ? 'translate-x-0' : 'translate-x-full'
        )}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-border flex-shrink-0">
          <div className="flex items-center gap-2">
            <ShoppingBag className="w-5 h-5 text-primary" />
            <h2 className="font-display font-bold text-stone-900">
              Your Cart {totalItems > 0 && <span className="text-muted font-normal text-sm">({totalItems} {totalItems === 1 ? 'item' : 'items'})</span>}
            </h2>
          </div>
          <button
            onClick={closeCart}
            className="p-2 rounded-lg text-stone-400 hover:text-stone-700 hover:bg-stone-100 transition-colors"
            aria-label="Close cart"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Restaurant header */}
        {restaurantName && (
          <div className="px-5 py-3 bg-stone-50 border-b border-border flex-shrink-0">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm text-stone-600">
                <Store className="w-4 h-4 text-muted" />
                <span>Order from <span className="font-semibold text-stone-900">{restaurantName}</span></span>
              </div>
              {restaurantSlug && (
                <Link href={`/restaurants/${restaurantSlug}`} onClick={closeCart} className="text-xs text-primary hover:underline">
                  View menu
                </Link>
              )}
            </div>
          </div>
        )}

        {/* Cart items */}
        <div className="flex-1 overflow-y-auto">
          {isEmpty() ? (
            <div className="flex flex-col items-center justify-center h-full px-6 text-center">
              <div className="w-20 h-20 bg-stone-100 rounded-full flex items-center justify-center mb-4">
                <ShoppingBag className="w-10 h-10 text-stone-300" />
              </div>
              <h3 className="font-display font-semibold text-stone-700 mb-2">Your cart is empty</h3>
              <p className="text-sm text-muted mb-6">Browse restaurants and add items to get started</p>
              <button
                onClick={closeCart}
                className="btn btn-primary btn-md"
              >
                Browse Restaurants
              </button>
            </div>
          ) : (
            <ul className="divide-y divide-stone-100">
              {items.map((item) => (
                <li key={item.id} className="px-5 py-4">
                  <div className="flex gap-3">
                    {/* Item image */}
                    {item.image && (
                      <div className="relative w-14 h-14 rounded-xl overflow-hidden bg-stone-100 flex-shrink-0">
                        <Image src={item.image} alt={item.name} fill className="object-cover" sizes="56px" />
                      </div>
                    )}

                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="text-sm font-semibold text-stone-900 line-clamp-1">{item.name}</h3>
                        <button
                          onClick={() => removeItem(item.id)}
                          className="p-1 text-stone-300 hover:text-red-500 transition-colors flex-shrink-0"
                          aria-label={`Remove ${item.name}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      {/* Variants */}
                      {item.variants.length > 0 && (
                        <p className="text-[11px] text-muted mt-0.5">
                          {item.variants.map(v => `${v.name}: ${v.selectedOption}`).join(' · ')}
                        </p>
                      )}

                      {/* Addons */}
                      {item.addons.length > 0 && (
                        <p className="text-[11px] text-muted">
                          + {item.addons.map(a => a.name).join(', ')}
                        </p>
                      )}

                      {/* Notes */}
                      {item.notes && (
                        <p className="text-[11px] text-stone-400 italic mt-0.5 line-clamp-1">"{item.notes}"</p>
                      )}

                      <div className="flex items-center justify-between mt-2">
                        {/* Quantity controls */}
                        <div className="flex items-center border border-border rounded-lg overflow-hidden">
                          <button
                            onClick={() => updateQuantity(item.id, item.quantity - 1)}
                            className="px-2.5 py-1.5 text-stone-500 hover:bg-stone-50 transition-colors"
                            aria-label="Decrease quantity"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="px-2.5 py-1.5 text-sm font-semibold text-stone-900 min-w-[32px] text-center">
                            {item.quantity}
                          </span>
                          <button
                            onClick={() => updateQuantity(item.id, item.quantity + 1)}
                            className="px-2.5 py-1.5 text-stone-500 hover:bg-stone-50 transition-colors"
                            aria-label="Increase quantity"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>

                        {/* Line total */}
                        <span className="text-sm font-bold text-stone-900">{formatPrice(item.lineTotal)}</span>
                      </div>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Footer */}
        {!isEmpty() && (
          <div className="flex-shrink-0 border-t border-border p-5 space-y-4">
            {/* Order summary */}
            <div className="space-y-2 text-sm">
              <div className="flex justify-between text-stone-600">
                <span>Subtotal ({totalItems} {totalItems === 1 ? 'item' : 'items'})</span>
                <span>{formatPrice(subtotal)}</span>
              </div>
              <div className="flex justify-between text-stone-400 text-xs">
                <span>Delivery fee</span>
                <span>Calculated at checkout</span>
              </div>
              <div className="flex justify-between font-bold text-stone-900 text-base border-t border-border pt-2">
                <span>Estimated total</span>
                <span className="text-primary">{formatPrice(subtotal)}</span>
              </div>
            </div>

            {/* CTA buttons */}
            <div className="space-y-2">
              <Link
                href="/checkout"
                onClick={closeCart}
                className="btn btn-primary btn-lg w-full group"
              >
                Proceed to Checkout
                <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
              </Link>
              <button
                onClick={closeCart}
                className="btn btn-ghost btn-md w-full text-muted"
              >
                Continue Shopping
              </button>
            </div>

            {/* Min order notice */}
            <p className="text-xs text-center text-muted">
              Minimum order and delivery fees will be confirmed at checkout.
            </p>
          </div>
        )}
      </div>
    </>
  );
}
