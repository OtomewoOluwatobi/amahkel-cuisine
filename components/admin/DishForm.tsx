"use client";
/* eslint-disable @next/next/no-img-element */

import { useActionState, useState } from "react";
import { saveDish } from "@/app/admin/actions";
import { TrashIcon } from "../icons";

type Category = { id: number; name: string };
type VariantRow = { key: string; id?: number; label: string; price: string; is_active: boolean };
type Dish = {
  id: number; name: string; description: string; category_id: number; sort_order: number;
  is_available: number; is_featured: number; image_url: string | null;
  variants: { id: number; label: string; price_pence: number; is_active: number }[];
};

const PRESETS = ["Single portion", "1L tray", "2L tray", "4L tray", "6L tray", "12L tray", "24L tray"];

export function DishForm({ categories, dish }: { categories: Category[]; dish?: Dish }) {
  const [state, action, pending] = useActionState(saveDish, undefined);
  const [rows, setRows] = useState<VariantRow[]>(
    dish?.variants.length
      ? dish.variants.map((v) => ({ key: String(v.id), id: v.id, label: v.label, price: (v.price_pence / 100).toFixed(2).replace(/\.00$/, ""), is_active: !!v.is_active }))
      : [{ key: "n0", label: "Single portion", price: "", is_active: true }],
  );
  const [preview, setPreview] = useState<string | null>(dish?.image_url ?? null);

  const update = (key: string, patch: Partial<VariantRow>) => setRows((r) => r.map((x) => (x.key === key ? { ...x, ...patch } : x)));
  const addRow = (label = "") => setRows((r) => [...r, { key: `n${Date.now()}${r.length}`, label, price: "", is_active: true }]);
  const missingPresets = PRESETS.filter((p) => !rows.some((r) => r.label === p));

  return (
    <form action={action} className="mt-6 grid gap-6 lg:grid-cols-[1fr_320px]">
      {dish && <input type="hidden" name="id" value={dish.id} />}
      <input type="hidden" name="variants" value={JSON.stringify(rows.map(({ id, label, price, is_active }) => ({ id, label, price, is_active })))} />

      <div className="space-y-6">
        <section className="card space-y-4 p-5">
          <div>
            <label htmlFor="name" className="label">Dish name</label>
            <input id="name" name="name" defaultValue={dish?.name} required maxLength={80} className="input" />
          </div>
          <div>
            <label htmlFor="description" className="label">Description</label>
            <textarea id="description" name="description" defaultValue={dish?.description} rows={3} maxLength={400} className="input" />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="category_id" className="label">Category</label>
              <select id="category_id" name="category_id" defaultValue={dish?.category_id ?? categories[0]?.id} className="input">
                {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="sort_order" className="label">Position in category</label>
              <input id="sort_order" name="sort_order" type="number" min={0} defaultValue={dish?.sort_order ?? 0} className="input" />
            </div>
          </div>
        </section>

        <section className="card p-5">
          <h2 className="font-semibold text-brand-900">Sizes &amp; prices</h2>
          <p className="mt-1 text-xs text-neutral-500">A dish can have a single portion and/or tray sizes. Untick “On sale” to hide one size.</p>
          <div className="mt-4 space-y-2">
            {rows.map((r) => (
              <div key={r.key} className="flex flex-wrap items-center gap-2 rounded-xl bg-neutral-50 p-2 sm:flex-nowrap">
                <input value={r.label} onChange={(e) => update(r.key, { label: e.target.value })} placeholder="Size, e.g. 3L tray" className="input min-w-0 flex-1" aria-label="Size label" />
                <div className="relative w-28">
                  <span className="absolute top-1/2 left-3 -translate-y-1/2 text-neutral-400">£</span>
                  <input value={r.price} onChange={(e) => update(r.key, { price: e.target.value })} inputMode="decimal" placeholder="0.00" className="input pl-7" aria-label="Price" />
                </div>
                <label className="flex items-center gap-1.5 px-1 text-xs whitespace-nowrap">
                  <input type="checkbox" checked={r.is_active} onChange={(e) => update(r.key, { is_active: e.target.checked })} className="accent-brand-700" /> On sale
                </label>
                <button type="button" onClick={() => setRows((x) => x.filter((y) => y.key !== r.key))} disabled={rows.length === 1} className="rounded-lg p-2 text-neutral-400 hover:bg-red-50 hover:text-chili-600 disabled:opacity-30" aria-label="Remove size">
                  <TrashIcon width={16} height={16} />
                </button>
              </div>
            ))}
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            {missingPresets.map((p) => <button key={p} type="button" onClick={() => addRow(p)} className="btn-outline px-3 py-1 text-xs">+ {p}</button>)}
            <button type="button" onClick={() => addRow()} className="btn-ghost px-3 py-1 text-xs">+ Custom size</button>
          </div>
        </section>
      </div>

      <aside className="space-y-6">
        <section className="card p-5">
          <h2 className="font-semibold text-brand-900">Photo <span className="font-normal text-neutral-500">(optional)</span></h2>
          <div className="mt-3 aspect-[4/3] overflow-hidden rounded-xl bg-neutral-100">
            {preview ? <img src={preview} alt="" className="h-full w-full object-cover" /> : <div className="grid h-full place-items-center text-sm text-neutral-400">No photo</div>}
          </div>
          <input name="image" type="file" accept="image/jpeg,image/png,image/webp" className="mt-3 block w-full text-xs file:mr-3 file:rounded-full file:border-0 file:bg-brand-50 file:px-3 file:py-1.5 file:font-semibold file:text-brand-800"
            onChange={(e) => { const f = e.target.files?.[0]; if (f) setPreview(URL.createObjectURL(f)); }} />
          <p className="mt-1 text-xs text-neutral-500">JPG, PNG or WebP, up to 4 MB.</p>
          {dish?.image_url && (
            <label className="mt-2 flex items-center gap-2 text-xs"><input type="checkbox" name="remove_image" className="accent-chili-600" /> Remove current photo</label>
          )}
        </section>
        <section className="card space-y-3 p-5">
          <label className="flex items-center gap-2 text-sm font-medium"><input type="checkbox" name="is_available" defaultChecked={dish ? !!dish.is_available : true} className="h-4 w-4 accent-brand-700" /> Available on the menu</label>
          <label className="flex items-center gap-2 text-sm font-medium"><input type="checkbox" name="is_featured" defaultChecked={!!dish?.is_featured} className="h-4 w-4 accent-brand-700" /> Featured on home page</label>
        </section>
        {state?.error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-chili-600">{state.error}</p>}
        {state?.ok && <p className="rounded-lg bg-brand-50 p-3 text-sm text-brand-800">✓ {state.ok}</p>}
        <button disabled={pending} className="btn-primary w-full py-3">{pending ? "Saving…" : dish ? "Save changes" : "Create dish"}</button>
      </aside>
    </form>
  );
}
