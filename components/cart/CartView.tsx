"use client";

import Link from "next/link";
import { useCart } from "./CartProvider";
import { DishImage } from "../DishImage";
import { TrashIcon } from "../icons";
import { formatGBP } from "@/lib/money";
import type { RewardOffer } from "@/lib/rewards";
import { RewardProgress } from "./RewardProgress";

export function CartView({ reward }: { reward: RewardOffer | null }) {
  const { lines, subtotal, setQuantity, remove, ready, clear } = useCart();

  if (!ready) return <div className="mt-8 h-40 animate-pulse rounded-2xl bg-neutral-100" />;

  if (lines.length === 0)
    return (
      <div className="order-card mt-8 p-10 text-center">
        <p className="text-xl font-semibold text-brand-900">Your cart is empty</p>
        <p className="mt-1 text-neutral-600">Have a look at the menu and add something delicious.</p>
        <Link href="/menu" className="btn-primary mt-6">Browse the menu</Link>
      </div>
    );

  return (
    <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_340px]">
      <ul className="space-y-3 rounded-2xl bg-neutral-50 p-3 sm:p-4">
        {lines.map((l) => (
          <li key={l.variantId} className="order-card flex gap-4 p-5">
            {l.imageUrl && <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl"><DishImage src={l.imageUrl} name={l.dishName} /></div>}
            <div className="flex min-w-0 flex-1 flex-col">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-semibold text-brand-900">{l.dishName}</p>
                  <p className="text-sm text-neutral-500">{l.label} · {formatGBP(l.pricePence)} each</p>
                </div>
                <p className="shrink-0 font-semibold">{formatGBP(l.lineTotal)}</p>
              </div>
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-neutral-200 pt-4">
                <div className="flex items-center rounded-lg border border-neutral-200">
                  <button className="h-10 w-10 rounded-l-lg text-lg text-neutral-900 hover:bg-neutral-100" onClick={() => setQuantity(l.variantId, l.quantity - 1)} aria-label={`Decrease ${l.dishName}`}>−</button>
                  <span className="w-8 text-center text-sm font-semibold">{l.quantity}</span>
                  <button className="h-10 w-10 rounded-r-lg text-lg text-neutral-900 hover:bg-neutral-100" onClick={() => setQuantity(l.variantId, l.quantity + 1)} aria-label={`Increase ${l.dishName}`}>+</button>
                </div>
                <button onClick={() => remove(l.variantId)} className="flex items-center gap-1 text-sm text-neutral-500 hover:text-chili-600">
                  <TrashIcon width={16} height={16} /> Remove
                </button>
              </div>
            </div>
          </li>
        ))}
      </ul>
      <aside className="order-card h-fit p-6 lg:sticky lg:top-32">
        <h2 className="text-lg font-semibold text-neutral-900">Order summary</h2>
        <dl className="mt-4 space-y-2 text-sm">
          <div className="flex justify-between"><dt>Food</dt><dd className="font-semibold">{formatGBP(subtotal)}</dd></div>
          <div className="flex justify-between text-neutral-500"><dt>Extras &amp; delivery</dt><dd>At checkout</dd></div>
        </dl>
        {reward && <RewardProgress reward={reward} subtotal={subtotal} cart />}
        <Link href="/checkout" className="btn-primary mt-6 w-full py-3">Checkout</Link>
        <Link href="/menu" className="btn-ghost mt-2 w-full">Keep shopping</Link>
        <button onClick={clear} className="mt-3 w-full text-xs text-neutral-500 hover:text-chili-600">Empty cart</button>
        <p className="mt-4 rounded-2xl bg-sun-100 p-4 text-xs text-brand-900">Orders need at least 48 hours' notice. Payment must be confirmed before your order is placed.</p>
      </aside>
    </div>
  );
}
