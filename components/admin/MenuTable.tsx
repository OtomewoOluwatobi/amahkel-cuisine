"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { toggleDish } from "@/app/admin/actions";
import { BowlIcon } from "../icons";
import type { DishWithVariants } from "@/lib/queries";
import { IconSearch } from "./AdminIcons";

type Cat = { id: number; name: string };
type SortKey = "menu" | "name" | `size:${string}`;
type Visibility = "all" | "visible" | "hidden" | "featured";

const SIZE_ORDER = ["Single portion", "1L tray", "2L tray", "4L tray", "6L tray", "12L tray", "24L tray"];
const shortLabel = (l: string) => l.replace(" portion", "");
const fmt = (pence: number) => (pence / 100).toFixed(2).replace(/\.00$/, "");

export function MenuTable({ dishes, categories }: { dishes: DishWithVariants[]; categories: Cat[] }) {
  const [q, setQ] = useState("");
  const [cat, setCat] = useState<string>("all");
  const [vis, setVis] = useState<Visibility>("all");
  const [sort, setSort] = useState<{ key: SortKey; dir: 1 | -1 }>({ key: "menu", dir: 1 });
  const [edited, setEdited] = useState<Set<number>>(new Set());

  // One column per size label found in the menu, known sizes first.
  const sizes = useMemo(() => {
    const found = new Set(dishes.flatMap((d) => d.variants.map((v) => v.label)));
    return [...SIZE_ORDER.filter((s) => found.has(s)), ...[...found].filter((s) => !SIZE_ORDER.includes(s))];
  }, [dishes]);

  const counts = useMemo(() => {
    const m = new Map<number, number>();
    for (const d of dishes) m.set(d.category_id, (m.get(d.category_id) ?? 0) + 1);
    return m;
  }, [dishes]);

  const catIndex = (id: number) => categories.findIndex((c) => c.id === id);
  const priceOf = (d: DishWithVariants, label: string) => d.variants.find((v) => v.label === label)?.price_pence ?? null;

  // Filtered-out rows stay mounted (just hidden) so unsaved price edits in them are still submitted.
  const { rows, matches } = useMemo(() => {
    const term = q.trim().toLowerCase();
    const matches = new Set(
      dishes
        .filter((d) => {
          if (cat !== "all" && String(d.category_id) !== cat) return false;
          if (vis === "visible" && !d.is_available) return false;
          if (vis === "hidden" && d.is_available) return false;
          if (vis === "featured" && !d.is_featured) return false;
          return !term || d.name.toLowerCase().includes(term) || (d.category_name ?? "").toLowerCase().includes(term);
        })
        .map((d) => d.id),
    );
    const { key, dir } = sort;
    const rows = [...dishes].sort((a, b) => {
      if (key === "name") return a.name.localeCompare(b.name) * dir;
      if (key === "menu") return (catIndex(a.category_id) - catIndex(b.category_id) || a.sort_order - b.sort_order) * dir;
      const label = key.slice(5);
      const pa = priceOf(a, label), pb = priceOf(b, label);
      if (pa === null) return 1; // dishes without this size always sink to the bottom
      if (pb === null) return -1;
      return (pa - pb) * dir;
    });
    return { rows, matches };
  }, [dishes, q, cat, vis, sort]);

  const toggleSort = (key: SortKey) => setSort((s) => (s.key === key ? { key, dir: s.dir === 1 ? -1 : 1 } : { key, dir: 1 }));
  const markEdited = (id: number, changed: boolean) =>
    setEdited((prev) => {
      const next = new Set(prev);
      if (changed) next.add(id); else next.delete(id);
      return next;
    });

  const Th = ({ k, children, className = "" }: { k: SortKey; children: React.ReactNode; className?: string }) => (
    <th scope="col" className={`px-3 py-3 ${className}`} aria-sort={sort.key === k ? (sort.dir === 1 ? "ascending" : "descending") : "none"}>
      <button type="button" onClick={() => toggleSort(k)} className="group inline-flex items-center gap-1 font-medium hover:text-neutral-900">
        {children}
        <span className={`text-[10px] ${sort.key === k ? "text-brand-700" : "text-transparent group-hover:text-neutral-400"}`} aria-hidden>
          {sort.key === k && sort.dir === -1 ? "▼" : "▲"}
        </span>
      </button>
    </th>
  );

  const visTabs: { value: Visibility; label: string }[] = [
    { value: "all", label: "All" }, { value: "visible", label: "On menu" }, { value: "hidden", label: "Hidden" }, { value: "featured", label: "Featured" },
  ];

  return (
    <div className="mt-4">
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative w-full sm:w-72">
          <IconSearch className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-neutral-500" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search dishes" aria-label="Search dishes" className="input pl-10" />
        </div>
        <select value={cat} onChange={(e) => setCat(e.target.value)} aria-label="Filter by category" className="input w-full sm:w-56">
          <option value="all">All categories ({dishes.length})</option>
          {categories.map((c) => <option key={c.id} value={c.id}>{c.name} ({counts.get(c.id) ?? 0})</option>)}
        </select>
        <div className="flex gap-1.5 overflow-x-auto" role="group" aria-label="Filter by visibility">
          {visTabs.map((t) => (
            <button key={t.value} type="button" onClick={() => setVis(t.value)} aria-current={vis === t.value} className="admin-pill">{t.label}</button>
          ))}
        </div>
      </div>

      <p className="mt-3 text-sm text-neutral-500" aria-live="polite">
        Showing {matches.size} of {dishes.length} dishes{edited.size > 0 && <span className="font-medium text-amber-700"> · {edited.size} unsaved price {edited.size === 1 ? "change" : "changes"}</span>}
      </p>

      <div className="card mt-3 overflow-x-auto">
        <table className="w-full min-w-[720px] text-sm">
          <thead className="border-b border-neutral-200 bg-neutral-50 text-left text-xs text-neutral-500">
            <tr>
              <Th k="name" className="pl-4">Dish</Th>
              {sizes.map((s) => <Th key={s} k={`size:${s}`}>{shortLabel(s)} (£)</Th>)}
              <th scope="col" className="px-3 py-3 pr-4 text-right font-medium">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-100">
            {matches.size === 0 && (
              <tr><td colSpan={sizes.length + 2} className="px-4 py-10 text-center text-neutral-500">No dishes match. Clear the search or filters to see everything.</td></tr>
            )}
            {rows.map((d) => (
              <tr key={d.id} hidden={!matches.has(d.id)} className={`hover:bg-brand-50/40 ${d.is_available ? "" : "bg-neutral-50 text-neutral-500"}`}>
                <td className="min-w-48 py-2.5 pr-3 pl-4">
                  <div className="flex items-center gap-3">
                    <div className="grid h-10 w-10 shrink-0 place-items-center overflow-hidden rounded-lg bg-brand-50 text-brand-700">
                      {d.image_url ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={d.image_url} alt="" loading="lazy" className="h-full w-full object-cover" /> : <BowlIcon width={20} height={20} />}
                    </div>
                    <div className="min-w-0">
                      <Link href={`/admin/menu/${d.id}`} className="font-semibold text-neutral-900 hover:underline">{d.name}</Link>
                      <p className="text-xs text-neutral-500">{d.category_name}</p>
                      <div className="mt-0.5 flex gap-1.5 empty:hidden">
                        {!d.is_available && <span className="chip bg-neutral-200 text-neutral-700">Hidden</span>}
                        {d.is_featured ? <span className="chip bg-sun-100 text-brand-900">★ Featured</span> : null}
                      </div>
                    </div>
                  </div>
                </td>
                {sizes.map((s) => {
                  const v = d.variants.find((x) => x.label === s);
                  return (
                    <td key={s} className="px-3 py-2.5">
                      {v ? (
                        <input
                          form="bulk-prices"
                          name={`price_${v.id}`}
                          defaultValue={fmt(v.price_pence)}
                          inputMode="decimal"
                          aria-label={`${d.name} ${v.label} price`}
                          onChange={(e) => markEdited(v.id, e.target.value.trim() !== fmt(v.price_pence))}
                          className={`w-[4.5rem] rounded-md border px-2 py-1.5 text-sm tabular-nums transition-colors focus:border-brand-500 focus:outline-none ${edited.has(v.id) ? "border-amber-400 bg-amber-50" : "border-neutral-200 bg-white"} ${v.is_active ? "" : "border-dashed text-neutral-400"}`}
                        />
                      ) : <span className="text-neutral-300" aria-label="Not offered">–</span>}
                    </td>
                  );
                })}
                <td className="px-3 py-2.5 pr-4">
                  <div className="flex justify-end gap-1">
                    <form action={toggleDish}>
                      <input type="hidden" name="id" value={d.id} /><input type="hidden" name="field" value="is_available" />
                      <button className="btn-outline min-h-9 px-2.5 py-1 text-xs">{d.is_available ? "Hide" : "Show"}</button>
                    </form>
                    <form action={toggleDish}>
                      <input type="hidden" name="id" value={d.id} /><input type="hidden" name="field" value="is_featured" />
                      <button className="btn-ghost min-h-9 px-2.5 py-1 text-xs" title="Show on the home page">{d.is_featured ? "Unfeature" : "Feature"}</button>
                    </form>
                    <Link href={`/admin/menu/${d.id}`} className="btn-ghost min-h-9 px-2.5 py-1 text-xs">Edit</Link>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
