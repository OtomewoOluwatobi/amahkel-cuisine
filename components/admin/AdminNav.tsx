"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { logoutAction } from "@/app/admin/actions";
import { CloseIcon, MenuIcon } from "../icons";
import { IconAudit, IconChart, IconCategories, IconDashboard, IconExternal, IconExtras, IconMenu, IconOrders, IconSettings, IconSignOut } from "./AdminIcons";

const LINKS = [
  { href: "/admin", label: "Dashboard", Icon: IconDashboard },
  { href: "/admin/orders", label: "Orders", Icon: IconOrders },
  { href: "/admin/menu", label: "Menu & prices", Icon: IconMenu },
  { href: "/admin/extras", label: "Extras", Icon: IconExtras },
  { href: "/admin/categories", label: "Categories", Icon: IconCategories },
  { href: "/admin/analytics", label: "Visitors", Icon: IconChart },
  { href: "/admin/audit", label: "Audit trail", Icon: IconAudit },
  { href: "/admin/settings", label: "Settings", Icon: IconSettings },
];

export function AdminNav({ pending, siteHref }: { pending: number; siteHref: string }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [path]);
  const isActive = (href: string) => (href === "/admin" ? path === "/admin" || path === "/" : path.startsWith(href));

  return (
    <aside className="sticky top-0 z-30 bg-brand-950 text-white lg:flex lg:h-dvh lg:w-64 lg:shrink-0 lg:flex-col">
      <div className="flex items-center justify-between px-4 py-3 lg:px-5 lg:py-6">
        <Link href="/admin" className="flex items-center gap-2" aria-label="Amahkel Cuisine admin home">
          <Image src="/images/logo.png" alt="Amahkel Cuisine" width={900} height={300} className="h-9 w-auto rounded-md bg-white px-2 py-1 lg:h-11" />
        </Link>
        <button className="rounded-lg p-2 text-white/80 hover:bg-white/10 lg:hidden" onClick={() => setOpen((o) => !o)} aria-label="Toggle navigation" aria-expanded={open}>
          {open ? <CloseIcon /> : <MenuIcon />}
        </button>
      </div>

      <nav
        className={`${open ? "block" : "hidden"} absolute inset-x-0 top-full border-t border-white/10 bg-brand-950 px-3 pb-4 shadow-lg lg:static lg:flex lg:flex-1 lg:flex-col lg:border-0 lg:shadow-none`}
        aria-label="Admin"
      >
        <ul className="space-y-1 pt-3 lg:pt-0">
          {LINKS.map(({ href, label, Icon }) => {
            const active = isActive(href);
            return (
              <li key={href}>
                <Link href={href} aria-current={active ? "page" : undefined} className={`admin-nav-link ${active ? "admin-nav-link-active" : ""}`}>
                  <Icon className={active ? "text-sun-500" : "text-white/60"} />
                  <span className="flex-1">{label}</span>
                  {href === "/admin/orders" && pending > 0 && (
                    <span className="grid h-5 min-w-5 place-items-center rounded-full bg-sun-500 px-1.5 text-[11px] font-semibold text-brand-950">{pending}</span>
                  )}
                </Link>
              </li>
            );
          })}
        </ul>

        <div className="mt-6 space-y-1 border-t border-white/10 pt-4 lg:mt-auto lg:mb-3">
          <Link href={siteHref} target="_blank" className="admin-nav-link text-white/70">
            <IconExternal /> View site
          </Link>
          <form action={logoutAction}>
            <button className="admin-nav-link w-full text-left text-white/70">
              <IconSignOut /> Sign out
            </button>
          </form>
        </div>
      </nav>
    </aside>
  );
}
