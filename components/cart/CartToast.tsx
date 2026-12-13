"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useCart } from "./CartProvider";
import { CheckIcon } from "../icons";

export function CartToast() {
  const { lastAdded, count } = useCart();
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    if (!lastAdded) return;
    setVisible(true);
    const t = setTimeout(() => setVisible(false), 3200);
    return () => clearTimeout(t);
  }, [lastAdded]);
  if (!visible || !lastAdded) return null;
  return (
    <div role="status" className="fixed inset-x-3 bottom-3 z-50 mx-auto flex max-w-md items-center gap-3 rounded-2xl bg-brand-900 p-3 pl-4 text-white shadow-2xl sm:right-6 sm:left-auto sm:bottom-6">
      <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-sun-500 text-brand-950"><CheckIcon width={18} height={18} /></span>
      <div className="min-w-0 flex-1 text-sm">
        <p className="font-semibold">Added to cart</p>
        <p className="truncate text-brand-100/80">{lastAdded.name}</p>
      </div>
      <Link href="/cart" className="btn-sun shrink-0 px-4 py-2">View cart ({count})</Link>
    </div>
  );
}
