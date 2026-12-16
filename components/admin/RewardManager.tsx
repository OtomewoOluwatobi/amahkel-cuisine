"use client";

import { useActionState, useEffect, useState } from "react";
import { manageRewardAction, saveRewardSettingsAction } from "@/app/admin/actions";
import { formatGBP } from "@/lib/money";
import type { RewardConfig } from "@/lib/rewards-config";

type Option = { id: number; label: string; available: boolean };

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

export function RewardManager({ rewards, options }: { rewards: RewardConfig[]; options: Option[] }) {
  const [editing, setEditing] = useState<RewardConfig | null>(null);
  const [threshold, setThreshold] = useState("");
  const [variantId, setVariantId] = useState("");
  const [search, setSearch] = useState("");
  const [enabled, setEnabled] = useState(false);
  const [state, action, pending] = useActionState(saveRewardSettingsAction, undefined);

  function resetForm(reward: RewardConfig | null) {
    setEditing(reward);
    setThreshold(reward ? (reward.thresholdPence / 100).toFixed(2) : "");
    setVariantId(reward ? String(reward.variantId) : "");
    setSearch("");
    setEnabled(reward?.enabled ?? false);
  }

  useEffect(() => {
    if (state?.ok) resetForm(null);
  }, [state]);

  const optionById = new Map(options.map((option) => [option.id, option]));
  const matches = options.filter((option) => option.label.toLowerCase().includes(search.trim().toLowerCase()));
  const selected = options.find((option) => String(option.id) === variantId);
  const visible = selected && !matches.includes(selected) ? [selected, ...matches] : matches;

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

      <form id="reward-form" action={action} className="space-y-4 border-t border-neutral-200 pt-5">
        <h3 className="font-semibold text-neutral-900">{editing ? "Edit gift offer" : "Create gift offer"}</h3>
        <input type="hidden" name="id" value={editing?.id ?? ""} />
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="reward-threshold" className="label">Minimum spend (£)</label>
            <input id="reward-threshold" name="threshold" type="number" min="0.01" step="0.01" required value={threshold} onChange={(event) => setThreshold(event.target.value)} className="input" placeholder="e.g. 50.00" />
          </div>
          <div className="space-y-3">
            <div>
              <label htmlFor="reward-search" className="label">Search menu items and sizes</label>
              <input id="reward-search" type="search" value={search} onChange={(event) => setSearch(event.target.value)} className="input" placeholder="Search by dish or size" />
            </div>
            <div>
              <label htmlFor="reward-variant" className="label">Free gift and size</label>
              <select id="reward-variant" name="variantId" required value={variantId} onChange={(event) => setVariantId(event.target.value)} className="input" aria-describedby="reward-results">
                <option value="">Choose a menu size</option>
                {variantId && !selected && <option value={variantId}>Previously selected gift (removed)</option>}
                {visible.map((option) => <option key={option.id} value={option.id}>{option.label}{!option.available ? " (unavailable)" : ""}</option>)}
              </select>
              <p id="reward-results" className="mt-1 text-xs text-neutral-500">{matches.length} matching menu sizes{selected && !matches.includes(selected) ? "; current selection also shown" : ""}.</p>
            </div>
          </div>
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
