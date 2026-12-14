import Link from "next/link";
import { AutoRefresh } from "@/components/admin/AutoRefresh";
import { StatusBadge } from "@/components/StatusBadge";
import { formatDate, slotLabel } from "@/lib/dates";
import { formatGBP } from "@/lib/money";
import { getDashboardStats, listOrders } from "@/lib/queries";

export default async function Dashboard() {
  const s = await getDashboardStats();
  const recent = (await listOrders({ limit: 8 })).rows;
  const cards = [
    { label: "Awaiting payment", value: s.awaitingPayment, href: "/admin/orders?status=pending_payment", accent: "bg-amber-50 text-amber-800" },
    { label: "In progress", value: s.active, href: "/admin/orders?status=active", accent: "bg-sky-50 text-sky-800" },
    { label: "New today", value: s.today, href: "/admin/orders", accent: "bg-brand-50 text-brand-800" },
    { label: "Confirmed sales (30 days)", value: formatGBP(s.revenue30), href: "/admin/orders?status=completed", accent: "bg-sun-100 text-brand-900" },
  ];
  return (
    <>
      <AutoRefresh />
      <h1 className="text-2xl font-semibold text-brand-900">Dashboard</h1>
      <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {cards.map((c) => (
          <Link key={c.label} href={c.href} className={`rounded-2xl p-5 ${c.accent} transition hover:shadow-md`}>
            <p className="text-xs font-semibold tracking-wide uppercase opacity-80">{c.label}</p>
            <p className="mt-2 text-3xl font-semibold">{c.value}</p>
          </Link>
        ))}
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <section className="card p-5">
          <h2 className="font-semibold text-brand-900">Upcoming deliveries &amp; pick-ups</h2>
          {s.upcoming.length === 0 ? <p className="mt-4 text-sm text-neutral-500">Nothing scheduled.</p> : (
            <ul className="mt-4 divide-y divide-neutral-100">
              {s.upcoming.map((o) => (
                <li key={o.id}>
                  <Link href={`/admin/orders/${o.id}`} className="flex items-center justify-between gap-3 py-3 hover:bg-neutral-50">
                    <div className="min-w-0">
                      <p className="font-semibold text-brand-900">{formatDate(o.required_date)} <span className="font-normal text-neutral-500">· {slotLabel(o.time_slot).split(" (")[0]}</span></p>
                      <p className="truncate text-sm text-neutral-600">{o.customer_name} · {o.fulfilment === "delivery" ? `Delivery ${o.postcode}` : "Pick-up"}</p>
                    </div>
                    <StatusBadge status={o.status} />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
        <section className="card p-5">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold text-brand-900">Latest orders</h2>
            <Link href="/admin/orders" className="text-sm font-semibold text-brand-700 hover:underline">All orders</Link>
          </div>
          {recent.length === 0 ? <p className="mt-4 text-sm text-neutral-500">No orders yet.</p> : (
            <ul className="mt-4 divide-y divide-neutral-100">
              {recent.map((o) => (
                <li key={o.id}>
                  <Link href={`/admin/orders/${o.id}`} className="flex items-center justify-between gap-3 py-3 hover:bg-neutral-50">
                    <div className="min-w-0">
                      <p className="font-mono text-sm font-semibold text-brand-900">{o.ref}</p>
                      <p className="truncate text-sm text-neutral-600">{o.customer_name} · {formatGBP(o.subtotal_pence)}</p>
                    </div>
                    <StatusBadge status={o.status} />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
      <p className="mt-6 text-xs text-neutral-500">{s.dishes} dishes on the menu. This page refreshes every 30 seconds.</p>
    </>
  );
}
