"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { useCart } from "./cart/CartProvider";
import { CartIcon, CloseIcon, MenuIcon, WhatsAppIcon } from "./icons";
import { waMeLink } from "@/lib/whatsapp-link";

const NAV = [
  { href: "/", label: "Home" },
  { href: "/menu", label: "Menu" },
  { href: "/events", label: "Events & bulk" },
  { href: "/#how-it-works", label: "How it works" },
];

export function SiteHeader({ whatsappNumber }: { whatsappNumber: string }) {
  const { count, ready } = useCart();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [pathname]);

  return (
    <header className="sticky top-0 z-40 border-b border-neutral-200 bg-white">
      <div className="hidden bg-brand-900 text-xs text-brand-50 md:block">
        <div className="container-page flex items-center justify-between py-2">
          <span>Order at least 48 hours ahead · Delivery in Leicester &amp; across the UK</span>
          {whatsappNumber && (
            <a href={waMeLink(whatsappNumber)} target="_blank" rel="noopener" className="flex items-center gap-1.5 font-semibold hover:text-sun-400">
              <WhatsAppIcon width={14} height={14} /> +{whatsappNumber}
            </a>
          )}
        </div>
      </div>
      <div className="container-page flex h-[72px] items-center justify-between gap-4 md:h-20">
        <Link href="/" className="flex items-center" aria-label="Amahkel Cuisine home">
          <Image src="/images/logo.png" alt="Amahkel Cuisine" width={900} height={300} priority className="h-10 w-auto md:h-12" />
        </Link>
        <nav className="hidden items-center gap-8 md:flex" aria-label="Main">
          {NAV.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              aria-current={pathname === n.href ? "page" : undefined}
              className={`relative py-2.5 text-[15px] transition-colors duration-200 ease-out after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:rounded-full after:bg-neutral-900 after:transition-opacity ${
                pathname === n.href ? "font-medium text-neutral-900 after:opacity-100" : "text-neutral-500 after:opacity-0 hover:text-neutral-900"
              }`}
            >
              {n.label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          <Link href="/menu" className="btn-primary hidden md:inline-flex">Order now</Link>
          <Link href="/cart" className="icon-btn relative" aria-label={`Cart, ${count} items`}>
            <CartIcon width={22} height={22} />
            {ready && count > 0 && (
              <span className="absolute top-0.5 right-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-chili-600 px-1 text-[11px] font-semibold text-white">
                {count}
              </span>
            )}
          </Link>
          <button className="icon-btn md:hidden" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-label="Toggle menu">
            {open ? <CloseIcon width={24} height={24} /> : <MenuIcon width={24} height={24} />}
          </button>
        </div>
      </div>
      {open && (
        <nav className="border-t border-neutral-200 bg-white px-6 pt-2 pb-6 shadow-lg md:hidden" aria-label="Mobile">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} className="block border-b border-neutral-100 py-4 text-base text-neutral-900">
              {n.label}
            </Link>
          ))}
          <Link href="/menu" className="btn-primary mt-6 w-full">Order now</Link>
        </nav>
      )}
    </header>
  );
}
