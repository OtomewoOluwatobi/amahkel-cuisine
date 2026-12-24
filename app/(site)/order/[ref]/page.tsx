import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { CheckIcon, WhatsAppIcon } from "@/components/icons";
import { StatusBadge } from "@/components/StatusBadge";
import { formatDate, slotLabel } from "@/lib/dates";
import { formatGBP } from "@/lib/money";
import { getOrderByRefAndToken } from "@/lib/queries";
import { bankDetails, whatsappNumber } from "@/lib/site";
import { formatUkMobile } from "@/lib/validation";
import { waMeLink } from "@/lib/whatsapp-link";
import { ORDER_REF_PATTERN, orderViewCookieName } from "@/lib/order-view";

export const metadata: Metadata = { title: "Your order", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function OrderPage({ params, searchParams }: { params: Promise<{ ref: string }>; searchParams: Promise<{ t?: string; new?: string }> }) {
  const { ref } = await params;
  const { t, new: isNew } = await searchParams;
  if (!ORDER_REF_PATTERN.test(ref)) notFound();
  if (t) redirect(`/order/${ref}/access?t=${encodeURIComponent(t)}${isNew ? "&new=1" : ""}`);
  const token = (await cookies()).get(orderViewCookieName(ref))?.value ?? "";
  const order = await getOrderByRefAndToken(ref, token);
  if (!order) notFound();

  const bank = await bankDetails();
  const waNumber = await whatsappNumber();
  const waText = [
    `Hello Amahkel Cuisine, I've just placed order ${order.ref} on your website.`,
    ``,
    ...order.items.map((i) => `• ${i.quantity} × ${i.dish_name} (${i.variant_label})${i.is_reward ? " — free gift" : ""}`),
    ...order.extras.map((e) => `• ${e.quantity} × ${e.name} (extra)`),
    ``,
    `Total: ${formatGBP(order.subtotal_pence)}${order.has_unpriced_extras ? " + extras" : ""}`,
    `${order.fulfilment === "delivery" ? "Delivery" : "Pick-up"}: ${formatDate(order.required_date)}, ${slotLabel(order.time_slot)}`,
    `Name: ${order.customer_name}`,
    ``,
    `Please confirm my order and payment details. Thank you!`,
  ].join("\n");

  return (
    <div className="mx-auto max-w-[960px] px-6 py-10 md:py-12">
      <div className="order-card overflow-hidden">
        <div className="bg-brand-900 p-6 text-white sm:p-8">
          {isNew && (
            <span className="mb-4 inline-grid h-12 w-12 place-items-center rounded-full bg-sun-500 text-brand-950"><CheckIcon width={26} height={26} /></span>
          )}
          <h1 className="text-[26px] leading-tight font-semibold md:text-[30px]">{isNew ? "Thank you! Your order request is in." : "Your order"}</h1>
          <p className="mt-1 text-brand-50/85">
            Order reference <span className="rounded bg-white/15 px-2 py-0.5 font-mono font-semibold text-sun-400">{order.ref}</span>
          </p>
          <div className="mt-3"><StatusBadge status={order.status} /></div>
        </div>

        {order.status === "pending_payment" && (
          <div className="border-b border-neutral-200 bg-sun-100/70 p-6 sm:p-8">
            <h2 className="text-lg font-semibold text-brand-900">Next step: confirm payment</h2>
            <p className="mt-1 text-sm text-neutral-700">
              Payment must be confirmed before your order is placed. We'll message you on WhatsApp at {formatUkMobile(order.phone)} to confirm
              the total (including any extras or delivery charge).
            </p>
            {bank ? (
              <dl className="mt-4 grid gap-3 rounded-xl bg-white p-4 text-sm sm:grid-cols-4">
                <div><dt className="text-neutral-500">Account name</dt><dd className="font-semibold">{bank.name}</dd></div>
                <div><dt className="text-neutral-500">Sort code</dt><dd className="font-mono font-semibold">{bank.sortCode}</dd></div>
                <div><dt className="text-neutral-500">Account number</dt><dd className="font-mono font-semibold">{bank.account}</dd></div>
                <div><dt className="text-neutral-500">Reference</dt><dd className="font-mono font-semibold">{order.ref}</dd></div>
              </dl>
            ) : (
              <p className="mt-3 text-sm text-neutral-700">We'll send our payment details on WhatsApp. Please use <strong>{order.ref}</strong> as your payment reference.</p>
            )}
            {waNumber && (
              <>
                <a href={waMeLink(waNumber, waText)} target="_blank" rel="noopener" className="btn-wa mt-5 w-full py-3 sm:w-auto">
                  <WhatsAppIcon /> Send my order on WhatsApp
                </a>
                <p className="mt-2 text-xs text-neutral-500">Speeds things up: sends your order summary straight to us.</p>
              </>
            )}
          </div>
        )}

        <div className="grid gap-4 bg-neutral-50 p-4 sm:grid-cols-2 sm:p-6">
          <div className="order-card p-5">
            <h2 className="font-semibold text-brand-900">Items</h2>
            <ul className="mt-3 space-y-2 text-sm">
              {order.items.map((i) => (
                <li key={i.id} className="flex justify-between gap-3">
                  <span>{i.quantity} × {i.dish_name} <span className="text-neutral-500">({i.variant_label})</span>{i.is_reward ? " · gift" : ""}</span>
                  <span className="font-medium">{i.is_reward ? "Free" : formatGBP(i.line_total_pence)}</span>
                </li>
              ))}
              {order.extras.map((e) => (
                <li key={`x${e.id}`} className="flex justify-between gap-3 text-neutral-700">
                  <span>{e.quantity} × {e.name}</span>
                  <span>{e.unit_price_pence === null ? "TBC" : formatGBP(e.unit_price_pence * e.quantity)}</span>
                </li>
              ))}
            </ul>
            <div className="mt-4 flex justify-between border-t border-neutral-200 pt-3 font-semibold">
              <span>Total</span>
              <span>{formatGBP(order.subtotal_pence)}{order.has_unpriced_extras ? " + extras" : ""}</span>
            </div>
          </div>
          <div className="order-card space-y-4 p-5 text-sm">
            <div>
              <h2 className="font-semibold text-brand-900">{order.fulfilment === "delivery" ? "Delivery" : "Pick-up"}</h2>
              <p className="mt-1">{formatDate(order.required_date)} · {slotLabel(order.time_slot)}</p>
            </div>
            <div>
              <h3 className="font-semibold text-brand-900">Address</h3>
              <p className="mt-1 text-neutral-700">
                {order.customer_name}<br />{order.address_line1}<br />{order.address_line2 && <>{order.address_line2}<br /></>}{order.city}<br />{order.postcode}
              </p>
            </div>
            {order.notes && (<div><h3 className="font-semibold text-brand-900">Notes</h3><p className="mt-1 whitespace-pre-line text-neutral-700">{order.notes}</p></div>)}
          </div>
        </div>
      </div>
      <p className="mt-6 text-center text-sm text-neutral-500">
        Bookmark this page to check your order status. <Link href="/menu" className="font-semibold text-brand-700 hover:underline">Back to menu</Link>
      </p>
    </div>
  );
}
