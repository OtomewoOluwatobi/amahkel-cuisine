import type { Metadata } from "next";
import Link from "next/link";
import { AutoRefresh } from "@/components/admin/AutoRefresh";
import { IconSearch } from "@/components/admin/AdminIcons";
import { StatusBadge } from "@/components/StatusBadge";
import { formatDate, formatDateTime } from "@/lib/dates";
import { formatGBP } from "@/lib/money";
import { ORDER_STATUSES } from "@/lib/orders-meta";
import { listOrders } from "@/lib/queries";
import { formatUkMobile } from "@/lib/validation";

export const metadata: Metadata = { title: "Orders" };
const PAGE = 25;

export default async function OrdersPage({ searchParams }: { searchParams: Promise<{ status?: string; q?: string; page?: string }> }) {
  const sp = await searchParams;
  const status = sp.status ?? "all";
  const q = sp.q?.trim() ?? "";
  const page = Math.max(1, Number(sp.page) || 1);
  const { rows, total } = await listOrders({ status, q, limit: PAGE, offset: (page - 1) * PAGE });
  const pages = Math.max(1, Math.ceil(total / PAGE));
  const qs = (p: Record<string, string | number>) => {
    const u = new URLSearchParams({ status, ...(q ? { q } : {}), ...Object.fromEntries(Object.entries(p).map(([k, v]) => [k, String(v)])) });
    return `/admin/orders?${u}`;
  };
  const tabs = [{ value: "all", label: "All" }, { value: "active", label: "Open" }, ...ORDER_STATUSES];

  return (
    <>
      <AutoRefresh />
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[28px] leading-tight font-semibold text-neutral-900">Orders</h1>
          <p className="mt-1 text-sm text-neutral-500">{total} {total === 1 ? "order" : "orders"}{q ? ` matching “${q}”` : ""}</p>
        </div>
        <form className="flex w-full gap-2 sm:w-auto">
          <input type="hidden" name="status" value={status} />
          <div className="relative flex-1 sm:w-80">
            <IconSearch className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-neutral-500" />
            <input name="q" defaultValue={q} placeholder="Search ref, name, phone, postcode" className="input pl-10" />
          </div>
          <button className="btn-primary">Search</button>
        </form>
      </div>
      <nav className="-mx-1 mt-5 flex gap-1.5 overflow-x-auto px-1 pb-1" aria-label="Filter by status">
        {tabs.map((t) => (
          <Link key={t.value} href={qs({ status: t.value, page: 1 })} aria-current={status === t.value} className="admin-pill">
            {t.label}
          </Link>
        ))}
      </nav>

      {rows.length === 0 ? (
        <div className="card mt-6 p-10 text-center text-neutral-500">No orders found.</div>
      ) : (
        <>
          {/* Mobile cards */}
          <ul className="mt-6 space-y-3 md:hidden">
            {rows.map((o) => (
              <li key={o.id}>
                <Link href={`/admin/orders/${o.id}`} className="card block p-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono font-semibold text-brand-900">{o.ref}</span>
                    <StatusBadge status={o.status} />
                  </div>
                  <p className="mt-1 font-semibold">{o.customer_name}</p>
                  <p className="text-sm text-neutral-600">{o.item_count} items · {formatGBP(o.subtotal_pence)} · {o.fulfilment === "delivery" ? "Delivery" : "Pick-up"} {formatDate(o.required_date)}</p>
                </Link>
              </li>
            ))}
          </ul>
          {/* Desktop table */}
          <div className="card mt-6 hidden overflow-hidden md:block">
            <table className="w-full text-sm">
              <thead className="border-b border-neutral-200 bg-neutral-50 text-left text-xs font-medium text-neutral-500">
                <tr>
                  <th className="px-4 py-3">Order</th><th className="px-4 py-3">Customer</th><th className="px-4 py-3">For</th>
                  <th className="px-4 py-3 text-right">Total</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">WhatsApp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {rows.map((o) => (
                  <tr key={o.id} className="hover:bg-brand-50/40">
                    <td className="px-4 py-3">
                      <Link href={`/admin/orders/${o.id}`} className="font-mono font-semibold text-brand-800 hover:underline">{o.ref}</Link>
                      <p className="text-xs text-neutral-500">{formatDateTime(o.created_at)}</p>
                    </td>
                    <td className="px-4 py-3"><p className="font-semibold">{o.customer_name}</p><p className="text-xs text-neutral-500">{formatUkMobile(o.phone)} · {o.postcode}</p></td>
                    <td className="px-4 py-3"><p>{formatDate(o.required_date)}</p><p className="text-xs text-neutral-500">{o.fulfilment === "delivery" ? (o.delivery_zone === "leicester" ? "Delivery · Leicester" : "Delivery · UK") : "Pick-up"}</p></td>
                    <td className="px-4 py-3 text-right font-semibold">{formatGBP(o.subtotal_pence)}{o.has_unpriced_extras ? "+" : ""}<p className="text-xs font-normal text-neutral-500">{o.item_count} items</p></td>
                    <td className="px-4 py-3"><StatusBadge status={o.status} /></td>
                    <td className="px-4 py-3 text-xs">{o.notify_status === "sent" ? <span className="text-brand-700">✓ Sent</span> : o.notify_status === "failed" ? <span className="text-chili-600">Failed</span> : <span className="text-neutral-400">Off</span>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {pages > 1 && (
            <div className="mt-4 flex items-center justify-between text-sm">
              <span className="text-neutral-500">Page {page} of {pages} · {total} orders</span>
              <div className="flex gap-2">
                {page > 1 && <Link className="btn-outline py-1.5" href={qs({ page: page - 1 })}>Previous</Link>}
                {page < pages && <Link className="btn-outline py-1.5" href={qs({ page: page + 1 })}>Next</Link>}
              </div>
            </div>
          )}
        </>
      )}
    </>
  );
}
