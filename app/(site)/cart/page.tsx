import type { Metadata } from "next";
import { CartView } from "@/components/cart/CartView";

export const metadata: Metadata = { title: "Your cart" };

export default function CartPage() {
  return (
    <div className="mx-auto max-w-[1120px] px-6 py-10 md:py-12">
      <h1 className="text-[28px] font-semibold text-neutral-900 md:text-[32px]">Your cart</h1>
      <CartView />
    </div>
  );
}
