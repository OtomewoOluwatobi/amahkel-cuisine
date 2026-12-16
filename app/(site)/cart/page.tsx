import type { Metadata } from "next";
import { CartView } from "@/components/cart/CartView";
import { getRewardOffer } from "@/lib/rewards-server";

export const metadata: Metadata = { title: "Your cart" };

export default async function CartPage() {
  const reward = await getRewardOffer();
  return (
    <div className="mx-auto max-w-[1120px] px-6 py-10 md:py-12">
      <h1 className="text-[28px] font-semibold text-neutral-900 md:text-[32px]">Your cart</h1>
      <CartView reward={reward} />
    </div>
  );
}
