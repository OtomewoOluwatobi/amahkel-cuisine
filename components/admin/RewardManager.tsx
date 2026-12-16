"use client";

import { useActionState, useEffect, useState } from "react";
import { manageRewardAction, saveRewardSettingsAction } from "@/app/admin/actions";
import { formatGBP } from "@/lib/money";
import type { RewardConfig } from "@/lib/rewards-config";
import { RewardGiftSelect, type GiftOption } from "./RewardGiftSelect";

function RewardActions({ reward, onEdit }: { reward: RewardConfig; onEdit: () => void }) {
  const [state, action, pending] = useActionState(manageRewardAction, undefined);
  return (
    <div>
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={onEdit} className="text-sm font-semibold text-brand-700 hover:underline">Edit</button>
        <form action={action}>
          <input type="hidden" name="id" value={reward.id} />
          <input type="hidden" name="operation" value={reward.enabled ? "deactivate" : "activate"} />
          <button disabled={pending} className="text-sm font-semibold text-brand-700 hover:underline disabled:opacity-50">
            {reward.enabled ? "Deactivate" : "Activate"}
          </button>
        </form>
        <form action={action} onSubmit={(event) => { if (!window.confirm("Delete this gift offer? Existing orders will not change.")) event.preventDefault(); }}>
          <input type="hidden" name="id" value={reward.id} />
          <input type="hidden" name="operation" value="delete" />
          <button disabled={pending} className="text-sm font-semibold text-chili-600 hover:underline disabled:opacity-50">Delete</button>
        </form>
      </div>
      {state?.error && <p role="alert" className="mt-2 text-xs text-chili-600">{state.error}</p>}
      {state?.ok && <p role="status" className="mt-2 text-xs text-brand-700">{state.ok}</p>}
    </div>
  );
}

export function RewardManager({ rewards, options }: { rewards: RewardConfig[]; options: GiftOption[] }) {
  const [editing, setEditing] = useState<RewardConfig | null>(null);
  const [threshold, setThreshold] = useState("");
  const [variantId, setVariantId] = useState("");
  const [variantError, setVariantError] = useState("");
  const [enabled, setEnabled] = useState(false);
  const [state, action, pending] = useActionState(saveRewardSettingsAction, undefined);

  function resetForm(reward: RewardConfig | null) {
    setEditing(reward);
    setThreshold(reward ? (reward.thresholdPence / 100).toFixed(2) : "");
    setVariantId(reward ? String(reward.variantId) : "");
    setVariantError("");
    setEnabled(reward?.enabled ?? false);
  }

  useEffect(() => {
    if (state?.ok) resetForm(null);
  }, [state]);

  const optionById = new Map(options.map((option) => [option.id, option]));

  return (
    <div className="space-y-6">
      {rewards.length ? (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[600px] text-left text-sm">
            <thead className="border-b border-neutral-200 text-neutral-500">
              <tr><th className="p-3">Gift and size</th><th className="p-3">Minimum spend</th><th className="p-3">Status</th><th className="p-3">Actions</th></tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {rewards.map((reward) => {
                const option = optionById.get(reward.variantId);
                return (
                  <tr key={reward.id}>
                    <td className="p-3 font-semibold">{option?.label ?? `Deleted menu size (#${reward.variantId})`}{option && !option.available ? " (unavailable)" : ""}</td>
                    <td className="p-3">{formatGBP(reward.thresholdPence)}</td>
                    <td className="p-3">{reward.enabled ? option?.available ? "Active" : "Paused: gift unavailable" : "Inactive"}</td>
                    <td className="p-3"><RewardActions reward={reward} onEdit={() => { resetForm(reward); document.getElementById("reward-form")?.scrollIntoView({ block: "nearest" }); }} /></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : <p className="text-sm text-neutral-500">No gift offers yet. Create one below.</p>}

      <form id="reward-form" action={action} onSubmit={(event) => {
        if (!variantId) {
          event.preventDefault();
          setVariantError("Choose a gift from the menu.");
          document.getElementById("reward-variant")?.focus();
        }
      }} className="space-y-4 border-t border-neutral-200 pt-5">
        <h3 className="font-semibold text-neutral-900">{editing ? "Edit gift offer" : "Create gift offer"}</h3>
        <input type="hidden" name="id" value={editing?.id ?? ""} />
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="reward-threshold" className="label">Minimum spend (£)</label>
            <input id="reward-threshold" name="threshold" type="number" min="0.01" step="0.01" required value={threshold} onChange={(event) => setThreshold(event.target.value)} className="input" placeholder="e.g. 50.00" />
          </div>
          <RewardGiftSelect options={options} value={variantId} onChange={(value) => { setVariantId(value); setVariantError(""); }} error={variantError} />
        </div>
        <label className="flex items-center gap-3 text-sm font-semibold text-neutral-900">
          <input type="checkbox" name="enabled" checked={enabled} onChange={(event) => setEnabled(event.target.checked)} className="h-4 w-4 accent-brand-700" />
          Activate this offer
        </label>
        <p className="text-xs text-neutral-500">Activating an offer deactivates the previous one. If the selected gift is hidden or deleted, its offer is paused until the gift is available.</p>
        {state?.error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-chili-600">{state.error}</p>}
        {state?.ok && <p role="status" className="rounded-lg bg-brand-50 p-3 text-sm text-brand-800">{state.ok}</p>}
        <div className="flex flex-wrap gap-3">
          <button disabled={pending} className="btn-primary">{pending ? "Saving…" : editing ? "Save changes" : "Create offer"}</button>
          {editing && <button type="button" onClick={() => resetForm(null)} className="btn-outline">Cancel editing</button>}
        </div>
      </form>
    </div>
  );
}
