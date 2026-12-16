"use client";

import { useActionState, useEffect, useRef } from "react";
import { changePasswordAction, saveBusinessSettingsAction, saveRewardSettingsAction } from "@/app/admin/actions";
import type { DishWithVariants } from "@/lib/queries";
import type { RewardConfig } from "@/lib/rewards-server";

function Feedback({ state }: { state: { error?: string; ok?: string } | undefined }) {
  if (state?.error) return <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-chili-600">{state.error}</p>;
  if (state?.ok) return <p role="status" className="rounded-lg bg-brand-50 p-3 text-sm text-brand-800">{state.ok}</p>;
  return null;
}

export function PasswordForm() {
  const [state, action, pending] = useActionState(changePasswordAction, undefined);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state?.ok) ref.current?.reset();
  }, [state]);
  return (
    <form ref={ref} action={action} className="space-y-4">
      <div>
        <label htmlFor="current" className="label">Current password</label>
        <input id="current" name="current" type="password" autoComplete="current-password" required className="input" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="next" className="label">New password</label>
          <input id="next" name="next" type="password" autoComplete="new-password" minLength={10} required className="input" />
          <p className="mt-1 text-xs text-neutral-500">At least 10 characters.</p>
        </div>
        <div>
          <label htmlFor="confirm" className="label">Confirm new password</label>
          <input id="confirm" name="confirm" type="password" autoComplete="new-password" required className="input" />
        </div>
      </div>
      <Feedback state={state} />
      <button disabled={pending} className="btn-primary">{pending ? "Changing…" : "Change password"}</button>
    </form>
  );
}

type Business = { whatsapp: string; bankName: string; sortCode: string; account: string };

export function BusinessForm({ initial }: { initial: Business }) {
  const [state, action, pending] = useActionState(saveBusinessSettingsAction, undefined);
  return (
    <form action={action} className="space-y-5">
      <div>
        <label htmlFor="whatsapp" className="label">WhatsApp number for orders</label>
        <input id="whatsapp" name="whatsapp" defaultValue={initial.whatsapp} inputMode="tel" placeholder="447312159269" className="input max-w-xs" />
        <p className="mt-1 text-xs text-neutral-500">Include the country code, no + or spaces. Order alerts and the “Message us” buttons use this number.</p>
      </div>
      <fieldset className="space-y-3">
        <legend className="label">Bank details shown to customers after checkout</legend>
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="sm:col-span-3">
            <label htmlFor="bank_name" className="sr-only">Account name</label>
            <input id="bank_name" name="bank_name" defaultValue={initial.bankName} placeholder="Account name" className="input" />
          </div>
          <div>
            <label htmlFor="bank_sort_code" className="sr-only">Sort code</label>
            <input id="bank_sort_code" name="bank_sort_code" defaultValue={initial.sortCode} placeholder="Sort code (12-34-56)" inputMode="numeric" className="input" />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="bank_account" className="sr-only">Account number</label>
            <input id="bank_account" name="bank_account" defaultValue={initial.account} placeholder="Account number" inputMode="numeric" className="input" />
          </div>
        </div>
        <p className="text-xs text-neutral-500">Clear all three to fall back to the server defaults.</p>
      </fieldset>
      <Feedback state={state} />
      <button disabled={pending} className="btn-primary">{pending ? "Saving…" : "Save settings"}</button>
    </form>
  );
}

export function RewardForm({ initial, dishes }: { initial: RewardConfig | null; dishes: DishWithVariants[] }) {
  const [state, action, pending] = useActionState(saveRewardSettingsAction, undefined);
  return (
    <form action={action} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="reward-threshold" className="label">Minimum spend (£)</label>
          <input id="reward-threshold" name="threshold" type="number" min="0.01" step="0.01" required defaultValue={initial ? (initial.thresholdPence / 100).toFixed(2) : ""} className="input" placeholder="e.g. 50.00" />
        </div>
        <div>
          <label htmlFor="reward-variant" className="label">Free gift and size</label>
          <select id="reward-variant" name="variantId" required defaultValue={initial?.variantId ?? ""} className="input">
            <option value="">Choose a menu size</option>
            {initial && !dishes.some((dish) => dish.variants.some((variant) => variant.id === initial.variantId)) && (
              <option value={initial.variantId}>Previously selected gift (removed)</option>
            )}
            {dishes.flatMap((dish) => dish.variants.map((variant) => (
              <option key={variant.id} value={variant.id}>
                {dish.name} — {variant.label}{!dish.is_available || !variant.is_active ? " (unavailable)" : ""}
              </option>
            )))}
          </select>
        </div>
      </div>
      <label className="flex items-center gap-3 text-sm font-semibold text-neutral-900">
        <input type="checkbox" name="enabled" defaultChecked={initial?.enabled ?? false} className="h-4 w-4 accent-brand-700" />
        Enable this gift offer
      </label>
      <p className="text-xs text-neutral-500">The gift is added automatically at checkout. If its dish or size is hidden or deleted, the offer is paused until an available gift is selected.</p>
      <Feedback state={state} />
      <button disabled={pending} className="btn-primary">{pending ? "Saving…" : "Save gift offer"}</button>
    </form>
  );
}
