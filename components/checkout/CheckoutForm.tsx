"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { useCart } from "../cart/CartProvider";
import { hasEnoughNotice } from "@/lib/dates";
import { formatGBP } from "@/lib/money";
import { isValidUkPostcode, normalisePostcode, normaliseUkMobile } from "@/lib/validation";
import { rewardKey, rewardRemaining, type RewardOffer } from "@/lib/rewards";
import { RewardProgress } from "../cart/RewardProgress";
import { CHECKOUT_KEY_PATTERN, ORDER_REF_PATTERN, ORDER_TOKEN_PATTERN } from "@/lib/order-view";

type Extra = { id: number; name: string; price_pence: number | null };
type Errors = Partial<Record<string, string>>;

const FIELDS = ["name", "phone", "email", "addressLine1", "addressLine2", "city", "postcode"] as const;
const CHECKOUT_KEY = "amahkel-checkout-attempt";

function clientValidate(v: Record<string, string>, agree: boolean, date: string, slot: string, minDate: string): Errors {
  const e: Errors = {};
  if (v.name.trim().length < 2) e.name = "Please enter your full name";
  if (!normaliseUkMobile(v.phone)) e.phone = "Enter a valid UK mobile number, e.g. 07123 456789";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.email.trim())) e.email = "Enter a valid email address";
  if (v.addressLine1.trim().length < 3) e.addressLine1 = "Enter the first line of your address";
  if (v.city.trim().length < 2) e.city = "Enter your town or city";
  if (!isValidUkPostcode(v.postcode)) e.postcode = "Enter a valid UK postcode, e.g. LE1 6WB";
  if (!date) e.requiredDate = "Choose a date";
  else if (date < minDate) e.requiredDate = "We need at least 48 hours' notice. Please choose a later date.";
  else if (!hasEnoughNotice(date, slot)) e.timeSlot = "That time is less than 48 hours away. Please choose a later time or date.";
  if (!agree) e.agreePayment = "Please confirm you understand the payment terms";
  return e;
}

export function CheckoutForm({ extras, reward, minDate, maxDate, slots }: { extras: Extra[]; reward: RewardOffer | null; minDate: string; maxDate: string; slots: { value: string; label: string }[] }) {
  const router = useRouter();
  const { lines, subtotal, ready, clear } = useCart();
  const [values, setValues] = useState<Record<string, string>>(Object.fromEntries(FIELDS.map((f) => [f, ""])));
  const [fulfilment, setFulfilment] = useState<"delivery" | "pickup">("delivery");
  const [date, setDate] = useState("");
  const [slot, setSlot] = useState(slots[1]?.value ?? slots[0].value);
  const [notes, setNotes] = useState("");
  const [agree, setAgree] = useState(false);
  const [extraQty, setExtraQty] = useState<Record<number, number>>({});
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [honeypot, setHoneypot] = useState("");
  const submittingRef = useRef(false);

  const extrasTotal = extras.reduce((s, e) => s + (e.price_pence ?? 0) * (extraQty[e.id] ?? 0), 0);
  const hasUnpriced = extras.some((e) => e.price_pence === null && (extraQty[e.id] ?? 0) > 0);
  const total = subtotal + extrasTotal;
  const isLeicester = /^LE\d/i.test(values.postcode.replace(/\s/g, ""));

  const set = (k: string) => (ev: React.ChangeEvent<HTMLInputElement>) => {
    setValues((v) => ({ ...v, [k]: ev.target.value }));
    if (errors[k]) setErrors((e) => ({ ...e, [k]: undefined }));
  };

  async function onSubmit(ev: React.FormEvent) {
    ev.preventDefault();
    if (submittingRef.current) return;
    setFormError("");
    const errs = clientValidate(values, agree, date, slot, minDate);
    setErrors(errs);
    if (Object.keys(errs).length) {
      const first = Object.keys(errs)[0];
      document.getElementById(`f-${first}`)?.focus();
      return;
    }
    submittingRef.current = true;
    setSubmitting(true);
    try {
      let checkoutKey = sessionStorage.getItem(CHECKOUT_KEY);
      if (!checkoutKey || !CHECKOUT_KEY_PATTERN.test(checkoutKey)) {
        checkoutKey = crypto.randomUUID();
        sessionStorage.setItem(CHECKOUT_KEY, checkoutKey);
      }
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json", "Idempotency-Key": checkoutKey },
        body: JSON.stringify({
          ...values,
          postcode: normalisePostcode(values.postcode),
          fulfilment,
          requiredDate: date,
          timeSlot: slot,
          notes,
          agreePayment: agree,
          company: honeypot,
          rewardKey: rewardKey(reward),
          expectedSubtotal: total,
          items: lines.map((l) => ({ variantId: l.variantId, quantity: l.quantity })),
          extras: Object.entries(extraQty).filter(([, q]) => q > 0).map(([id, q]) => ({ extraId: Number(id), quantity: q })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data.fieldErrors) setErrors(data.fieldErrors);
        setFormError(data.error || "Something went wrong. Please try again.");
        submittingRef.current = false;
        setSubmitting(false);
        return;
      }
      if (typeof data.ref !== "string" || !ORDER_REF_PATTERN.test(data.ref) || typeof data.token !== "string" || !ORDER_TOKEN_PATTERN.test(data.token)) {
        throw new Error("Invalid order response");
      }
      sessionStorage.removeItem(CHECKOUT_KEY);
      clear();
      router.push(`/order/${data.ref}/access?t=${data.token}&new=1`);
    } catch {
      setFormError("We couldn't confirm whether your order was placed. Retry with the same details or contact us before placing another order.");
      submittingRef.current = false;
      setSubmitting(false);
    }
  }

  if (!ready) return <div className="mt-8 h-64 animate-pulse rounded-2xl bg-neutral-100" />;
  if (lines.length === 0 && !submitting)
    return (
      <div className="order-card mt-8 p-10 text-center">
        <p className="text-xl font-semibold text-brand-900">Your cart is empty</p>
        <Link href="/menu" className="btn-primary mt-6">Browse the menu</Link>
      </div>
    );

  const field = (k: string, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <div>
      <label htmlFor={`f-${k}`} className="label">{label}</label>
      <input
        id={`f-${k}`}
        value={values[k]}
        onChange={set(k)}
        aria-invalid={!!errors[k]}
        aria-describedby={errors[k] ? `e-${k}` : undefined}
        className={`input ${errors[k] ? "input-error" : ""}`}
        {...props}
      />
      {errors[k] && <p id={`e-${k}`} className="mt-1 text-xs font-medium text-chili-600">{errors[k]}</p>}
    </div>
  );

  return (
    <form onSubmit={onSubmit} noValidate className="mt-8 grid gap-8 lg:grid-cols-[1fr_380px]">
      <div className="space-y-6">
        <section className="order-card p-6">
          <h2 className="text-lg font-semibold text-neutral-900">Your details</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">{field("name", "Full name", { autoComplete: "name" })}</div>
            {field("phone", "UK mobile number", { type: "tel", autoComplete: "tel", inputMode: "tel", placeholder: "07123 456789" })}
            {field("email", "Email", { type: "email", autoComplete: "email", placeholder: "you@example.com" })}
          </div>
          <p className="mt-3 text-xs text-neutral-500">We'll contact you on WhatsApp at this number to confirm your order and payment.</p>
        </section>

        <section className="order-card p-6">
          <h2 className="text-lg font-semibold text-neutral-900">Delivery or pick-up</h2>
          <div className="mt-4 grid grid-cols-2 gap-3">
            {(["delivery", "pickup"] as const).map((f) => (
              <label key={f} className={`cursor-pointer rounded-2xl border p-4 transition duration-200 ${fulfilment === f ? "border-brand-700 bg-brand-50 shadow-[0_0_0_1px_var(--color-brand-700)]" : "border-neutral-200 hover:border-neutral-900"}`}>
                <input type="radio" name="fulfilment" className="sr-only" checked={fulfilment === f} onChange={() => setFulfilment(f)} />
                <span className="block font-semibold text-brand-900">{f === "delivery" ? "Delivery" : "Pick-up"}</span>
                <span className="mt-0.5 block text-xs text-neutral-600">{f === "delivery" ? "Leicester & across the UK" : "Collect in Leicester"}</span>
              </label>
            ))}
          </div>

          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">{field("addressLine1", "Address line 1", { autoComplete: "address-line1" })}</div>
            <div className="sm:col-span-2">{field("addressLine2", "Address line 2 (optional)", { autoComplete: "address-line2" })}</div>
            {field("city", "Town / city", { autoComplete: "address-level2" })}
            {field("postcode", "Postcode", { autoComplete: "postal-code", placeholder: "LE1 6WB", className: `input uppercase ${errors.postcode ? "input-error" : ""}` })}
          </div>
          {fulfilment === "delivery" && values.postcode && isValidUkPostcode(values.postcode) && (
            <p className="mt-3 rounded-lg bg-brand-50 px-3 py-2 text-xs text-brand-900">
              {isLeicester ? "Leicester delivery." : "UK-wide delivery."} Any delivery charge will be confirmed with you on WhatsApp before payment.
            </p>
          )}
          {fulfilment === "pickup" && <p className="mt-3 text-xs text-neutral-500">We still need your address for our records. The pick-up location is shared when we confirm your order.</p>}

          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="f-requiredDate" className="label">{fulfilment === "delivery" ? "Delivery date" : "Pick-up date"}</label>
              <input
                id="f-requiredDate"
                type="date"
                min={minDate}
                max={maxDate}
                value={date}
                onChange={(e) => { setDate(e.target.value); setErrors((x) => ({ ...x, requiredDate: undefined, timeSlot: undefined })); }}
                className={`input ${errors.requiredDate ? "input-error" : ""}`}
              />
              {errors.requiredDate ? (
                <p className="mt-1 text-xs font-medium text-chili-600">{errors.requiredDate}</p>
              ) : (
                <p className="mt-1 text-xs text-neutral-500">48 hours' notice needed. Earliest: {new Date(minDate + "T12:00:00Z").toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" })}</p>
              )}
            </div>
            <div>
              <label htmlFor="f-timeSlot" className="label">Preferred time</label>
              <select
                id="f-timeSlot"
                value={slot}
                onChange={(e) => { setSlot(e.target.value); setErrors((x) => ({ ...x, timeSlot: undefined })); }}
                aria-invalid={!!errors.timeSlot}
                aria-describedby={errors.timeSlot ? "e-timeSlot" : undefined}
                className={`input ${errors.timeSlot ? "input-error" : ""}`}
              >
                {slots.map((s) => <option key={s.value} value={s.value} disabled={!!date && !hasEnoughNotice(date, s.value)}>{s.label}</option>)}
              </select>
              {errors.timeSlot && <p id="e-timeSlot" className="mt-1 text-xs font-medium text-chili-600">{errors.timeSlot}</p>}
            </div>
          </div>
        </section>

        {extras.length > 0 && (
          <section className="order-card p-6">
            <h2 className="text-lg font-semibold text-neutral-900">Extras <span className="text-sm font-normal text-neutral-500">(optional, additional cost)</span></h2>
            <ul className="mt-4 grid gap-3 sm:grid-cols-2">
              {extras.map((e) => {
                const q = extraQty[e.id] ?? 0;
                return (
                  <li key={e.id} className={`flex items-center justify-between gap-3 rounded-2xl border p-4 shadow-xs ${q ? "border-brand-500 bg-brand-50" : "border-neutral-200 bg-white"}`}>
                    <div>
                      <p className="font-semibold text-brand-900">{e.name}</p>
                      <p className="text-xs text-neutral-500">{e.price_pence === null ? "Price confirmed on WhatsApp" : `${formatGBP(e.price_pence)} each`}</p>
                    </div>
                    <div className="flex items-center rounded-lg border border-neutral-200 bg-white">
                      <button type="button" className="h-10 w-10 rounded-l-lg text-lg text-neutral-900 hover:bg-neutral-100" onClick={() => setExtraQty((x) => ({ ...x, [e.id]: Math.max(0, q - 1) }))} aria-label={`Fewer ${e.name}`}>−</button>
                      <span className="w-6 text-center text-sm font-semibold">{q}</span>
                      <button type="button" className="h-10 w-10 rounded-r-lg text-lg text-neutral-900 hover:bg-neutral-100" onClick={() => setExtraQty((x) => ({ ...x, [e.id]: Math.min(20, q + 1) }))} aria-label={`More ${e.name}`}>+</button>
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
        )}

        <section className="order-card p-6">
          <label htmlFor="f-notes" className="text-lg font-semibold text-neutral-900">Notes <span className="text-sm font-normal text-neutral-500">(optional)</span></label>
          <textarea id="f-notes" value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={1000} rows={3} className="input mt-3" placeholder="Allergies, spice level, choice of meat for pepper soup, event details…" />
          {/* Honeypot for bots */}
          <input tabIndex={-1} autoComplete="off" value={honeypot} onChange={(e) => setHoneypot(e.target.value)} className="hidden" aria-hidden name="company" />
        </section>
      </div>

      <aside className="h-fit lg:sticky lg:top-32">
        <div className="order-card p-6">
          <h2 className="text-lg font-semibold text-neutral-900">Your order</h2>
          <ul className="mt-4 max-h-72 space-y-2 overflow-y-auto pr-1 text-sm">
            {lines.map((l) => (
              <li key={l.variantId} className="flex justify-between gap-3">
                <span className="min-w-0"><span className="font-semibold">{l.quantity}×</span> {l.dishName} <span className="text-neutral-500">({l.label})</span></span>
                <span className="shrink-0 font-medium">{formatGBP(l.lineTotal)}</span>
              </li>
            ))}
            {extras.filter((e) => (extraQty[e.id] ?? 0) > 0).map((e) => (
              <li key={`x${e.id}`} className="flex justify-between gap-3 text-neutral-700">
                <span><span className="font-semibold">{extraQty[e.id]}×</span> {e.name}</span>
                <span className="shrink-0">{e.price_pence === null ? "TBC" : formatGBP(e.price_pence * extraQty[e.id])}</span>
              </li>
            ))}
            {reward && rewardRemaining(reward, total) === 0 && (
              <li className="flex justify-between gap-3 font-semibold text-brand-700">
                <span>1× {reward.dishName} ({reward.variantLabel}) · gift</span>
                <span>Free</span>
              </li>
            )}
          </ul>
          {reward && <RewardProgress reward={reward} subtotal={total} />}
          <div className="mt-4 flex items-baseline justify-between border-t border-neutral-200 pt-4">
            <span className="font-semibold">Total</span>
            <span className="text-[26px] font-semibold text-neutral-900">{formatGBP(total)}</span>
          </div>
          {hasUnpriced && <p className="mt-1 text-right text-xs text-neutral-500">+ extras priced on WhatsApp</p>}
          <p className="mt-1 text-right text-xs text-neutral-500">Delivery charge, if any, confirmed on WhatsApp</p>

          <label className={`mt-5 flex gap-3 rounded-2xl p-4 text-sm ${errors.agreePayment ? "bg-red-50 ring-1 ring-chili-600" : "bg-sun-100"}`}>
            <input id="f-agreePayment" type="checkbox" checked={agree} onChange={(e) => { setAgree(e.target.checked); setErrors((x) => ({ ...x, agreePayment: undefined })); }} className="mt-0.5 h-4 w-4 shrink-0 accent-brand-700" />
            <span className="text-brand-950">I understand that payment must be confirmed before my order is placed, and that orders need at least 48 hours' notice.</span>
          </label>
          {errors.agreePayment && <p className="mt-1 text-xs font-medium text-chili-600">{errors.agreePayment}</p>}

          {formError && <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-chili-600">{formError}</p>}

          <button type="submit" disabled={submitting} className="btn-primary mt-5 w-full py-3 text-base">
            {submitting ? "Placing order…" : "Submit order"}
          </button>
          <Link href="/cart" className="btn-ghost mt-2 w-full">Back to cart</Link>
        </div>
      </aside>
    </form>
  );
}
