import Link from "next/link";
import { AutoRefresh } from "@/components/admin/AutoRefresh";
import { IconClock, IconFlame, IconPound, IconSpark } from "@/components/admin/AdminIcons";
import { Sparkline } from "@/components/admin/charts";
import { getAnalytics } from "@/lib/analytics";
import { StatusBadge } from "@/components/StatusBadge";
import { listAudit } from "@/lib/audit";
import { formatDate, formatDateTime, slotLabel } from "@/lib/dates";
import { formatGBP } from "@/lib/money";
import { getDashboardStats, listOrders } from "@/lib/queries";

export default async function Dashboard() {
  const s = await getDashboardStats();
  const recent = (await listOrders({ limit: 8 })).rows;
  const activity = (await listAudit({ limit: 6, offset: 0 })).rows;
  const visits = await getAnalytics(7);
  const cards = [
    { label: "Awaiting payment", value: s.awaitingPayment, href: "/admin/orders?status=pending_payment", Icon: IconClock, icon: "bg-amber-100 text-amber-700", urgent: s.awaitingPayment > 0 },
    { label: "In progress", value: s.active, href: "/admin/orders?status=active", Icon: IconFlame, icon: "bg-sky-100 text-sky-700", urgent: false },
    { label: "New today", value: s.today, href: "/admin/orders", Icon: IconSpark, icon: "bg-brand-100 text-brand-700", urgent: false },
    { label: "Confirmed sales, last 30 days", value: formatGBP(s.revenue30), href: "/admin/orders?status=completed", Icon: IconPound, icon: "bg-sun-100 text-brand-900", urgent: false },
  ];
  return (
    <>
      <AutoRefresh />
      <header>
        <h1 className="text-[28px] leading-tight font-semibold text-neutral-900">Dashboard</h1>
        <p className="mt-1 text-sm text-neutral-500">
          {s.awaitingPayment > 0
            ? `${s.awaitingPayment} ${s.awaitingPayment === 1 ? "order is" : "orders are"} waiting for payment.`
            : "No orders are waiting for payment."}
        </p>
      </header>
      <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {cards.map((c) => (
          <Link key={c.label} href={c.href} className="admin-stat">
            <span className={`grid h-10 w-10 place-items-center rounded-xl ${c.icon}`}><c.Icon /></span>
            <div>
              <p className="text-[28px] leading-none font-semibold text-neutral-900 tabular-nums">{c.value}</p>
              <p className="mt-1.5 text-[13px] text-neutral-500">{c.label}</p>
            </div>
            {c.urgent && <span className="absolute top-4 right-4 h-2.5 w-2.5 rounded-full bg-amber-500" aria-hidden />}
          </Link>
        ))}
      </div>

      <section className="card mt-8 p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-semibold text-neutral-900">Website visitors, last 7 days</h2>
            <p className="mt-0.5 text-sm text-neutral-500">
              <span className="font-medium text-brand-700">{visits.totals.live}</span> browsing now
            </p>
          </div>
          <Link href="/admin/analytics" className="text-sm font-semibold text-brand-700 hover:underline">Full visitor report</Link>
        </div>
        <div className="mt-4 grid gap-4 lg:grid-cols-5">
          <div className="grid grid-cols-3 gap-3 lg:col-span-3">
            {[
              { label: "Visitors", value: visits.totals.visitors.toLocaleString("en-GB"), spark: visits.daily.map((d) => d.visitors) },
              { label: "Page views", value: visits.totals.views.toLocaleString("en-GB"), spark: visits.daily.map((d) => d.views) },
              { label: "Pages per visit", value: visits.totals.pagesPerVisit.toFixed(1), spark: null },
            ].map((k) => (
              <div key={k.label} className="rounded-xl bg-brand-950 p-4 text-white">
                <p className="text-xs text-white/65">{k.label}</p>
                <p className="mt-1 text-2xl leading-none font-semibold tabular-nums">{k.value}</p>
                <div className="mt-2 h-8">{k.spark && <Sparkline values={k.spark} />}</div>
              </div>
            ))}
          </div>
          <div className="lg:col-span-2">
            <p className="text-sm font-medium text-neutral-700">Most visited pages</p>
            {visits.pages.length ? (
              <ul className="mt-2 space-y-1.5 text-sm">
                {visits.pages.slice(0, 4).map((p) => (
                  <li key={p.label} className="flex justify-between gap-3">
                    <span className="truncate text-neutral-700">{p.label === "/" ? "Home" : p.label}</span>
                    <span className="font-semibold text-neutral-900 tabular-nums">{p.value}</span>
                  </li>
                ))}
              </ul>
            ) : <p className="mt-2 text-sm text-neutral-500">No visits yet. They show up here once people open the website.</p>}
          </div>
        </div>
      </section>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <section className="order-card p-5">
          <h2 className="font-semibold text-neutral-900">Upcoming deliveries &amp; pick-ups</h2>
          {s.upcoming.length === 0 ? <p className="mt-4 text-sm text-neutral-500">Nothing scheduled. New orders with a delivery or pick-up date appear here.</p> : (
            <ul className="mt-4 space-y-3">
              {s.upcoming.map((o) => (
                <li key={o.id}>
                  <Link href={`/admin/orders/${o.id}`} className="order-card flex items-center justify-between gap-3 p-4 hover:border-brand-500">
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
        <section className="order-card p-5">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold text-neutral-900">Latest orders</h2>
            <Link href="/admin/orders" className="text-sm font-semibold text-brand-700 hover:underline">All orders</Link>
          </div>
          {recent.length === 0 ? <p className="mt-4 text-sm text-neutral-500">No orders yet.</p> : (
            <ul className="mt-4 space-y-3">
              {recent.map((o) => (
                <li key={o.id}>
                  <Link href={`/admin/orders/${o.id}`} className="order-card flex items-center justify-between gap-3 p-4 hover:border-brand-500">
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
      <section className="card mt-6 p-5">
        <div className="flex items-center justify-between">
          <h2 className="font-semibold text-neutral-900">Recent activity</h2>
          <Link href="/admin/audit" className="text-sm font-semibold text-brand-700 hover:underline">Full audit trail</Link>
        </div>
        {activity.length === 0 ? <p className="mt-4 text-sm text-neutral-500">No activity yet. Changes to orders, menu and settings are recorded here.</p> : (
          <ul className="mt-4 divide-y divide-neutral-100">
            {activity.map((a) => {
              const place = [a.city, a.country].filter(Boolean).join(", ");
              const dot = a.method === "DELETE" ? "bg-chili-600" : a.method === "PUT" ? "bg-sun-500" : "bg-brand-600";
              return (
                <li key={a.id} className="flex items-start gap-3 py-3">
                  <span className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${dot}`} aria-hidden />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-neutral-900">{a.summary || a.action}</p>
                    <p className="truncate text-xs text-neutral-500 capitalize">{a.actor} · {a.os} {a.browser} · {place || a.ip}</p>
                  </div>
                  <time className="shrink-0 text-xs text-neutral-500">{formatDateTime(a.created_at)}</time>
                </li>
              );
            })}
          </ul>
        )}
      </section>
      <p className="mt-6 text-xs text-neutral-500">{s.dishes} dishes on the menu. This page refreshes every 30 seconds.</p>
    </>
  );
}
