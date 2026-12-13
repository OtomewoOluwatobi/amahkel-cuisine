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

const short = (label: string) => label.replace(" portion", "").replace(" tray", "");

export function DishCard({ dish, featured = false }: { dish: PublicDish; featured?: boolean }) {
  const { add } = useCart();
  const [variantId, setVariantId] = useState(dish.variants[0]?.id);
  const [qty, setQty] = useState(1);
  const selected = dish.variants.find((v) => v.id === variantId) ?? dish.variants[0];
  const hasTrays = dish.variants.some((v) => v.label.includes("tray"));

  return (
    <article className={`group flex flex-col ${featured ? "" : "menu-dish-card"}`}>
      <div className={`menu-dish-image relative overflow-hidden rounded-2xl ${featured ? "aspect-[1/0.95]" : "aspect-[1/0.82]"}`}>
        <DishImage
          src={dish.image_url}
          name={dish.image_url ? dish.name : ""}
          className={`transition duration-300 ease-out ${featured ? "group-hover:scale-[1.03]" : ""}`}
        />
        {(featured || hasTrays) && (
          <span className="badge-float absolute top-3 left-3">{featured ? "Customer favourite" : "Party trays"}</span>
        )}
      </div>

      <div className={`flex flex-1 flex-col pt-3 ${featured ? "" : "px-1 pb-1 pt-4"}`}>
        <div className="flex items-start justify-between gap-3">
          <h3 className="text-[15px] leading-snug font-semibold text-neutral-900">{dish.name}</h3>
          <p className="shrink-0 text-[15px] text-neutral-900">
            <span className="font-semibold">{formatGBP(selected.price_pence)}</span>
          </p>
        </div>
        {dish.description && <p className="mt-0.5 line-clamp-2 text-sm text-neutral-500">{dish.description}</p>}

        <div className="mt-auto pt-3">
          {dish.variants.length > 1 ? (
            <fieldset>
              <legend className="sr-only">Choose a size for {dish.name}</legend>
              <div className="flex flex-wrap gap-2">
                {dish.variants.map((v) => (
                  <label
                    key={v.id}
                    className={`inline-flex min-h-9 cursor-pointer items-center rounded-full border px-3 text-[13px] transition duration-200 ${
                      v.id === selected.id ? "border-neutral-900 bg-neutral-900 font-medium text-white" : "border-neutral-200 text-neutral-900 hover:border-neutral-900"
                    }`}
                  >
                    <input type="radio" className="sr-only" name={`size-${dish.id}`} checked={v.id === selected.id} onChange={() => setVariantId(v.id)} />
                    {short(v.label)}
                  </label>
                ))}
              </div>
            </fieldset>
          ) : (
            <p className="text-[13px] text-neutral-500">{selected.label}</p>
          )}

          <div className="mt-3 flex items-center gap-2">
            <div className="flex h-11 items-center rounded-full border border-neutral-400">
              <button type="button" className="grid h-11 w-10 place-items-center rounded-l-full text-lg text-neutral-900 hover:bg-neutral-100 disabled:text-neutral-400" disabled={qty <= 1} onClick={() => setQty((q) => Math.max(1, q - 1))} aria-label="Decrease quantity">−</button>
              <span className="w-6 text-center text-sm font-medium" aria-live="polite">{qty}</span>
              <button type="button" className="grid h-11 w-10 place-items-center rounded-r-full text-lg text-neutral-900 hover:bg-neutral-100" onClick={() => setQty((q) => Math.min(50, q + 1))} aria-label="Increase quantity">+</button>
            </div>
            <button
              type="button"
              className="btn-primary flex-1 px-3"
              onClick={() => {
                add(selected.id, qty);
                setQty(1);
              }}
            >
              Add · {formatGBP(selected.price_pence * qty)}
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
