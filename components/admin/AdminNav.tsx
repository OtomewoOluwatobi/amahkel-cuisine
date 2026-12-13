"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { logoutAction } from "@/app/admin/actions";
import { CloseIcon, MenuIcon } from "../icons";

const LINKS = [
  { href: "/admin", label: "Dashboard" },
  { href: "/admin/orders", label: "Orders" },
  { href: "/admin/menu", label: "Menu & prices" },
  { href: "/admin/extras", label: "Extras" },
  { href: "/admin/categories", label: "Categories" },
];

export function AdminNav({ pending }: { pending: number }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [path]);
  const isActive = (href: string) => (href === "/admin" ? path === "/admin" : path.startsWith(href));

  return (
    <aside className="border-b border-neutral-200 bg-white lg:sticky lg:top-0 lg:h-dvh lg:w-64 lg:shrink-0 lg:border-r lg:border-b-0">
      <div className="flex items-center justify-between px-4 py-3 lg:block lg:px-5 lg:py-6">
        <Link href="/admin" className="flex items-center gap-2">
          <Image src="/images/logo.png" alt="Amahkel Cuisine" width={900} height={300} className="h-9 w-auto" />
        </Link>
        <button className="rounded-lg p-2 lg:hidden" onClick={() => setOpen((o) => !o)} aria-label="Toggle navigation" aria-expanded={open}>
          {open ? <CloseIcon /> : <MenuIcon />}
        </button>
      </div>
      <nav className={`${open ? "block" : "hidden"} px-3 pb-4 lg:block`} aria-label="Admin">
        <ul className="space-y-1">
          {LINKS.map((l) => (
            <li key={l.href}>
              <Link
                href={l.href}
                className={`flex items-center justify-between rounded-xl px-3 py-2.5 text-sm font-semibold ${
                  isActive(l.href) ? "bg-brand-700 text-white" : "text-neutral-700 hover:bg-brand-50"
                }`}
              >
                {l.label}
                {l.href === "/admin/orders" && pending > 0 && (
                  <span className={`chip ${isActive(l.href) ? "bg-sun-500 text-brand-950" : "bg-amber-100 text-amber-800"}`}>{pending}</span>
                )}
              </Link>
            </li>
          ))}
        </ul>
        <div className="mt-6 space-y-1 border-t border-neutral-200 pt-4">
          <Link href="/" target="_blank" className="block rounded-xl px-3 py-2 text-sm text-neutral-600 hover:bg-neutral-100">View site ↗</Link>
          <form action={logoutAction}>
            <button className="w-full rounded-xl px-3 py-2 text-left text-sm text-neutral-600 hover:bg-neutral-100">Sign out</button>
          </form>
        </div>
      </nav>
    </aside>
  );
}
