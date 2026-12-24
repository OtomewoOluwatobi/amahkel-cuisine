import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { deleteOrder, resendNotification, saveAdminNote, updateOrderStatus } from "@/app/admin/actions";
import { WhatsAppIcon } from "@/components/icons";
import { StatusBadge } from "@/components/StatusBadge";
import { ConfirmButton } from "@/components/admin/ConfirmButton";
import { SubmitButton } from "@/components/admin/SubmitButton";
import { formatDate, formatDateTime, slotLabel } from "@/lib/dates";
import { formatGBP } from "@/lib/money";
import { ORDER_STATUSES, statusMeta } from "@/lib/orders-meta";
import { getOrderById } from "@/lib/queries";
import { formatUkMobile } from "@/lib/validation";
import { buildOrderMessage } from "@/lib/whatsapp";
import { waMeLink } from "@/lib/whatsapp-link";
import { adminWhatsAppNumber } from "@/lib/site";

export const metadata: Metadata = { title: "Order" };

const NEXT_STEP: Record<string, string> = {
  pending_payment: "confirmed",
  confirmed: "preparing",
  preparing: "ready",
  ready: "out_for_delivery",
  out_for_delivery: "completed",
};

export default async function OrderDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const order = await getOrderById(Number(id));
  if (!order) notFound();
  const adminNumber = await adminWhatsAppNumber();

  const next = NEXT_STEP[order.status];
  const nextStatus = next === "out_for_delivery" && order.fulfilment === "pickup" ? "completed" : next;
  const customerMsg = `Hello ${order.customer_name.split(" ")[0]}, thank you for your order ${order.ref} with Amahkel Cuisine. `;
  const address = [order.address_line1, order.address_line2, order.city, order.postcode].filter(Boolean).join(", ");

  return (
    <>
      <Link href="/admin/orders" className="text-sm font-semibold text-brand-700 hover:underline">← All orders</Link>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <h1 className="font-mono text-2xl font-semibold text-brand-900">{order.ref}</h1>
        <StatusBadge status={order.status} />
      </div>
      <p className="mt-1 text-sm text-neutral-500">Placed {formatDateTime(order.created_at)}</p>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="space-y-6">
          <section className="order-card p-5">
            <h2 className="font-semibold text-brand-900">Items</h2>
            <table className="mt-3 w-full text-sm">
              <tbody className="divide-y divide-neutral-100">
                {order.items.map((i) => (
                  <tr key={i.id}>
                    <td className="py-2 pr-2 font-semibold">{i.quantity}×</td>
                    <td className="py-2">{i.dish_name} <span className="text-neutral-500">· {i.variant_label}</span>{i.is_reward ? <span className="ml-1 font-semibold text-brand-700">· Free gift</span> : null}</td>
                    <td className="py-2 text-right text-neutral-500">{formatGBP(i.unit_price_pence)}</td>
                    <td className="py-2 text-right font-semibold">{formatGBP(i.line_total_pence)}</td>
                  </tr>
                ))}
                {order.extras.map((e) => (
                  <tr key={`x${e.id}`} className="text-neutral-700">
                    <td className="py-2 pr-2 font-semibold">{e.quantity}×</td>
                    <td className="py-2">{e.name} <span className="text-neutral-500">· extra</span></td>
                    <td className="py-2 text-right text-neutral-500">{e.unit_price_pence === null ? "—" : formatGBP(e.unit_price_pence)}</td>
                    <td className="py-2 text-right font-semibold">{e.unit_price_pence === null ? <span className="text-amber-700">Price TBC</span> : formatGBP(e.unit_price_pence * e.quantity)}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t-2 border-neutral-200">
                  <td colSpan={3} className="pt-3 font-semibold">Total</td>
                  <td className="pt-3 text-right text-lg font-semibold">{formatGBP(order.subtotal_pence)}</td>
                </tr>
              </tfoot>
            </table>
            {order.has_unpriced_extras ? <p className="mt-2 rounded-lg bg-amber-50 p-2 text-xs text-amber-800">This order has extras without a set price. Agree the extra cost with the customer before taking payment.</p> : null}
            {order.notes && (
              <div className="mt-4 rounded-xl bg-sun-100 p-3 text-sm"><p className="font-semibold text-brand-900">Customer notes</p><p className="mt-1 whitespace-pre-line">{order.notes}</p></div>
            )}
          </section>

          <section className="order-card grid gap-6 p-5 sm:grid-cols-2">
            <div>
              <h2 className="font-semibold text-brand-900">Customer</h2>
              <p className="mt-2 font-semibold">{order.customer_name}</p>
              <p className="text-sm"><a href={`tel:${order.phone}`} className="text-brand-700 hover:underline">{formatUkMobile(order.phone)}</a></p>
              <p className="text-sm"><a href={`mailto:${order.email}`} className="break-all text-brand-700 hover:underline">{order.email}</a></p>
              <a href={waMeLink(order.phone, customerMsg)} target="_blank" rel="noopener" className="btn-wa mt-3 py-2 text-xs"><WhatsAppIcon width={16} height={16} /> Message customer</a>
            </div>
            <div>
              <h2 className="font-semibold text-brand-900">{order.fulfilment === "delivery" ? "Delivery" : "Pick-up"}</h2>
              <p className="mt-2 font-semibold">{formatDate(order.required_date)}</p>
              <p className="text-sm text-neutral-600">{slotLabel(order.time_slot)}</p>
              <p className="mt-2 text-sm">{address}</p>
              <p className="mt-1 text-xs text-neutral-500">{order.delivery_zone === "leicester" ? "Leicester postcode" : "Outside Leicester (UK-wide)"}</p>
              <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`} target="_blank" rel="noopener" className="mt-2 inline-block text-xs font-semibold text-brand-700 hover:underline">Open in Maps ↗</a>
            </div>
          </section>

          <section className="order-card p-5">
            <h2 className="font-semibold text-brand-900">History</h2>
            <ol className="mt-3 space-y-3">
              {order.events.map((e) => (
                <li key={e.id} className="flex gap-3 text-sm">
                  <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-brand-500" />
                  <div>
                    <p><span className="font-semibold">{statusMeta(e.status).label}</span> <span className="text-neutral-500">· {formatDateTime(e.created_at)}</span></p>
                    {e.note && <p className="text-neutral-600">{e.note}</p>}
                  </div>
                </li>
              ))}
            </ol>
          </section>
        </div>

        <aside className="space-y-6">
          <section className="order-card p-5">
            <h2 className="font-semibold text-brand-900">Update status</h2>
            {nextStatus && (
              <form action={updateOrderStatus} className="mt-3">
                <input type="hidden" name="orderId" value={order.id} />
                <input type="hidden" name="status" value={nextStatus} />
                <SubmitButton className="btn-primary w-full">Mark as “{statusMeta(nextStatus).label}”</SubmitButton>
              </form>
            )}
            <form action={updateOrderStatus} className="mt-4 space-y-3 border-t border-neutral-100 pt-4">
              <input type="hidden" name="orderId" value={order.id} />
              <label className="label" htmlFor="status">Set any status</label>
              <select id="status" name="status" defaultValue={order.status} className="input">
                {ORDER_STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
              </select>
              <input name="note" placeholder="Note (optional), e.g. Paid £45 by transfer" className="input" maxLength={500} />
              <SubmitButton className="btn-outline w-full">Save status</SubmitButton>
            </form>
          </section>

          <section className="order-card p-5">
            <h2 className="font-semibold text-brand-900">WhatsApp alert</h2>
            <p className="mt-2 text-sm">
              {order.notify_status === "sent" && <span className="font-semibold text-brand-700">✓ Sent to admin</span>}
              {order.notify_status === "failed" && <span className="font-semibold text-chili-600">Failed to send</span>}
              {order.notify_status === "disabled" && <span className="font-semibold text-neutral-600">API not configured</span>}
              {order.notify_status === "pending" && <span className="text-neutral-600">Pending</span>}
            </p>
            {order.notify_detail && <p className="mt-1 text-xs break-words text-neutral-500">{order.notify_detail}</p>}
            <div className="mt-3 flex flex-col gap-2">
              <form action={resendNotification}>
                <input type="hidden" name="orderId" value={order.id} />
                <SubmitButton className="btn-outline w-full py-2 text-xs">Resend via API</SubmitButton>
              </form>
              {adminNumber && (
                <a href={waMeLink(adminNumber, buildOrderMessage(order))} target="_blank" rel="noopener" className="btn-wa w-full py-2 text-xs">
                  <WhatsAppIcon width={16} height={16} /> Open in WhatsApp (wa.me)
                </a>
              )}
            </div>
          </section>

          <section className="order-card p-5">
            <h2 className="font-semibold text-brand-900">Internal note</h2>
            <form action={saveAdminNote} className="mt-3 space-y-2">
              <input type="hidden" name="orderId" value={order.id} />
              <textarea name="adminNote" defaultValue={order.admin_note} rows={4} className="input" placeholder="Only visible to admins" />
              <SubmitButton className="btn-outline w-full py-2">Save note</SubmitButton>
            </form>
          </section>

          <form action={deleteOrder}>
            <input type="hidden" name="orderId" value={order.id} />
            <ConfirmButton message={`Delete order ${order.ref} permanently? This can't be undone. (Tip: use "Cancelled" to keep a record.)`} className="w-full text-center text-xs text-neutral-500 hover:text-chili-600">
              Delete order permanently
            </ConfirmButton>
          </form>
        </aside>
      </div>
    </>
  );
}
