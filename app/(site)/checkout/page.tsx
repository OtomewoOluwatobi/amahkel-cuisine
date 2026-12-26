import type { Metadata } from "next";
import { CheckoutForm } from "@/components/checkout/CheckoutForm";
import { getExtras } from "@/lib/queries";
import { earliestOrderDate, latestOrderDate, TIME_SLOTS } from "@/lib/dates";
import { getRewardOffer } from "@/lib/rewards-server";

export const metadata: Metadata = { title: "Checkout" };

export default async function CheckoutPage() {
  const [availableExtras, reward] = await Promise.all([getExtras(true), getRewardOffer()]);
  const extras = availableExtras.map((e) => ({ id: e.id, name: e.name, price_pence: e.price_pence }));
  return (
    <div className="container-page py-10 md:py-12">
      <h1 className="text-[28px] font-semibold text-neutral-900 md:text-[32px]">Checkout</h1>
      <p className="mt-1 text-neutral-600">No account needed. We'll confirm your order on WhatsApp.</p>
      <CheckoutForm extras={extras} reward={reward} minDate={earliestOrderDate()} maxDate={latestOrderDate()} slots={TIME_SLOTS.map(({ value, label }) => ({ value, label }))} />
    </div>
  );
}
