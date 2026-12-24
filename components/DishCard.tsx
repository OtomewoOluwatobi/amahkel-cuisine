"use client";

import { useState } from "react";
import { DishImage } from "./DishImage";
import { useCart } from "./cart/CartProvider";
import { formatGBP } from "@/lib/money";

export type PublicDish = {
  id: number;
  name: string;
  description: string;
  image_url: string | null;
  variants: { id: number; label: string; price_pence: number }[];
};

export function DishCard({ dish, featured = false }: { dish: PublicDish; featured?: boolean }) {
  const { add } = useCart();
  const [variantId, setVariantId] = useState(dish.variants[0]?.id);
  const [qty, setQty] = useState(1);
  const selected = dish.variants.find((v) => v.id === variantId) ?? dish.variants[0];

  return (
    <article className="order-card flex h-full min-w-0 flex-col p-5">
        <div className="flex items-start gap-4">
          <div className="min-w-0 flex-1">
            {featured && <span className="mb-2 inline-flex rounded-full bg-brand-50 px-2.5 py-1 text-xs font-semibold text-brand-800">Customer favourite</span>}
            <h3 className="text-lg leading-snug font-semibold text-neutral-900">{dish.name}</h3>
            {dish.description && <p className="mt-1 text-sm leading-relaxed text-neutral-600">{dish.description}</p>}
          </div>
          {dish.image_url && (
            <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl">
              <DishImage src={dish.image_url} name={dish.name} />
            </div>
          )}
        </div>

        <div className="mt-4 border-t border-neutral-200 pt-4">
          {dish.variants.length > 1 ? (
            <fieldset>
              <legend className="mb-2 text-sm font-medium text-neutral-700">Choose a size <span className="sr-only">for {dish.name}</span></legend>
              <div className="flex flex-wrap gap-2">
                {dish.variants.map((v) => (
                  <label
                    key={v.id}
                    className={`inline-flex min-h-11 cursor-pointer items-center rounded-lg border px-3 text-sm transition-colors focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-brand-500 ${
                      v.id === selected.id ? "border-brand-700 bg-brand-50 font-semibold text-brand-900" : "border-neutral-200 text-neutral-900 hover:border-brand-700"
                    }`}
                  >
                    <input type="radio" className="sr-only" name={`size-${dish.id}`} checked={v.id === selected.id} onChange={() => setVariantId(v.id)} />
                    {v.label} <span className="ml-2">{formatGBP(v.price_pence)}</span>
                  </label>
                ))}
              </div>
            </fieldset>
          ) : (
            <p className="text-sm text-neutral-700">{selected.label} <span className="ml-1 font-semibold text-neutral-900">{formatGBP(selected.price_pence)}</span></p>
          )}
        </div>

        <div className="mt-auto pt-4">
          <div className="flex flex-wrap items-center gap-3 border-t border-neutral-200 pt-4">
            <div className="flex h-11 items-center rounded-lg border border-neutral-200">
              <button type="button" className="grid h-11 w-10 place-items-center rounded-l-lg text-lg hover:bg-neutral-100 disabled:text-neutral-400" disabled={qty <= 1} onClick={() => setQty((q) => Math.max(1, q - 1))} aria-label={`Decrease quantity of ${dish.name}`}>−</button>
              <span className="w-6 text-center text-sm font-medium" aria-live="polite">{qty}</span>
              <button type="button" className="grid h-11 w-10 place-items-center rounded-r-lg text-lg hover:bg-neutral-100 disabled:text-neutral-400" disabled={qty >= 50} onClick={() => setQty((q) => Math.min(50, q + 1))} aria-label={`Increase quantity of ${dish.name}`}>+</button>
            </div>
            <button type="button" className="btn-primary flex-1 px-4" aria-label={`Add ${qty} ${dish.name}, ${selected.label}, to cart for ${formatGBP(selected.price_pence * qty)}`} onClick={() => { add(selected.id, qty); setQty(1); }}>
              Add to cart · {formatGBP(selected.price_pence * qty)}
            </button>
          </div>
        </div>
    </article>
  );
}
