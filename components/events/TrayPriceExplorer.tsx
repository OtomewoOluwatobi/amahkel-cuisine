"use client";

import { useMemo, useRef, useState } from "react";
import { useCart } from "@/components/cart/CartProvider";
import { DishImage } from "@/components/DishImage";
import { Pagination } from "@/components/Pagination";
import { CheckIcon, PlusCircleIcon, SearchIcon } from "@/components/icons";
import { paginateList } from "@/lib/menu-pagination";
import { formatGBP } from "@/lib/money";
import { TRAY_SIZES, type TrayCategory, type TrayDish, type TraySize } from "@/lib/trays";

type Size = TraySize;

type Sort = "menu" | "low" | "high" | "az";

export function TrayPriceExplorer({ categories }: { categories: TrayCategory[] }) {
  const { add } = useCart();
  const [cat, setCat] = useState<number | "all">("all");
  const [size, setSize] = useState<Size>("3L");
  const [q, setQ] = useState("");
  const [sort, setSort] = useState<Sort>("menu");
  const [requestedPage, setRequestedPage] = useState(0);
  const [pageSize, setPageSize] = useState(8);
  const [justAdded, setJustAdded] = useState<number | null>(null);
  const resultsRef = useRef<HTMLDivElement>(null);

  const all = useMemo(() => categories.flatMap((c) => c.dishes.map((d) => ({ ...d, category: c.name, catId: c.id }))), [categories]);

  const rows = useMemo(() => {
    const term = q.trim().toLowerCase();
    const list = all.filter(
      (d) => (cat === "all" || d.catId === cat) && (!term || d.name.toLowerCase().includes(term) || d.description.toLowerCase().includes(term)),
    );
    const p = (d: TrayDish) => d.prices[size]?.pence ?? Infinity;
    if (sort === "low") list.sort((a, b) => p(a) - p(b));
    if (sort === "high") list.sort((a, b) => (b.prices[size]?.pence ?? -1) - (a.prices[size]?.pence ?? -1));
    if (sort === "az") list.sort((a, b) => a.name.localeCompare(b.name));
    return list;
  }, [all, cat, q, sort, size]);

  const { visible, total, page } = useMemo(
    () => paginateList(rows, requestedPage, pageSize),
    [rows, requestedPage, pageSize],
  );
  const maxPrice = Math.max(1, ...all.map((d) => d.prices[size]?.pence ?? 0));

  const changePage = (nextPage: number) => {
    setRequestedPage(nextPage);
    resultsRef.current?.focus({ preventScroll: true });
    resultsRef.current?.scrollIntoView();
  };

  const onAdd = (d: TrayDish) => {
    const v = d.prices[size];
    if (!v) return;
    add(v.variantId, 1);
    setJustAdded(d.id);
    window.setTimeout(() => setJustAdded((x) => (x === d.id ? null : x)), 1600);
  };

  return (
    <div>
      {/* Controls */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <label className="search-bar w-full px-5 lg:max-w-sm">
          <SearchIcon className="shrink-0 text-neutral-500" />
          <span className="sr-only">Search trays</span>
          <input
            type="search"
            value={q}
            onChange={(e) => { setQ(e.target.value); setRequestedPage(0); }}
            placeholder="Search jollof, egusi, asun…"
            className="min-h-12 w-full bg-transparent px-3 text-[15px] placeholder:text-neutral-500 focus:outline-none"
          />
        </label>
        <div className="flex flex-wrap items-center gap-3">
          <div role="radiogroup" aria-label="Tray size" className="relative grid grid-cols-3 rounded-full bg-neutral-100 p-1">
            <span
              aria-hidden
              className="absolute inset-y-1 left-1 w-[calc((100%-0.5rem)/3)] rounded-full bg-brand-700 shadow-sm transition-transform duration-300 ease-out"
              style={{ transform: `translateX(${TRAY_SIZES.indexOf(size) * 100}%)` }}
            />
            {TRAY_SIZES.map((s) => (
              <button
                key={s}
                type="button"
                role="radio"
                aria-checked={size === s}
                onClick={() => setSize(s)}
                className={`relative z-10 min-h-10 min-w-16 rounded-full px-4 text-sm font-semibold transition-colors ${size === s ? "text-white" : "text-neutral-900"}`}
              >
                {s}
              </button>
            ))}
          </div>
          <label className="sr-only" htmlFor="tray-sort">Sort</label>
          <select id="tray-sort" value={sort} onChange={(e) => { setSort(e.target.value as Sort); setRequestedPage(0); }} className="min-h-11 rounded-full border border-neutral-200 bg-white px-4 text-sm font-medium text-neutral-900">
            <option value="menu">Menu order</option>
            <option value="low">Price: low to high</option>
            <option value="high">Price: high to low</option>
            <option value="az">A–Z</option>
          </select>
        </div>
      </div>

      <div className="-mx-6 mt-4 flex gap-2 overflow-x-auto px-6 pb-1 lg:mx-0 lg:flex-wrap lg:px-0" role="group" aria-label="Filter by category">
        {[{ id: "all" as const, name: "All", n: all.length }, ...categories.map((c) => ({ id: c.id, name: c.name, n: c.dishes.length }))].map((c) => (
          <button
            key={c.id}
            type="button"
            aria-pressed={cat === c.id}
            onClick={() => { setCat(c.id); setRequestedPage(0); }}
            className={`inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full border px-4 text-sm font-semibold transition ${
              cat === c.id ? "border-neutral-900 bg-neutral-900 text-white" : "border-neutral-200 bg-white text-neutral-900 hover:border-neutral-900"
            }`}
          >
            {c.name}
            <span className={`rounded-full px-1.5 text-xs ${cat === c.id ? "bg-white/20" : "bg-neutral-100 text-neutral-500"}`}>{c.n}</span>
          </button>
        ))}
      </div>

      <p className="mt-6 text-sm text-neutral-500" aria-live="polite">
        {total} {total === 1 ? "dish" : "dishes"} · {size} tray prices
      </p>

      <div ref={resultsRef} tabIndex={-1} role="region" aria-label="Tray results" className="scroll-mt-32 outline-none">
      {rows.length === 0 ? (
        <div className="mt-4 rounded-2xl bg-neutral-50 p-10 text-center">
          <p className="font-semibold text-neutral-900">No trays match &ldquo;{q}&rdquo;</p>
          <button type="button" className="btn-ghost mt-2" onClick={() => { setQ(""); setCat("all"); setRequestedPage(0); }}>Clear filters</button>
        </div>
      ) : (
        <ul className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
          {visible.map((d) => {
            const v = d.prices[size];
            const added = justAdded === d.id;
            return (
              <li key={d.id} className="order-card flex min-w-0 flex-col p-5">
                <div className="flex items-start gap-4">
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-medium text-neutral-500">{d.category}</p>
                    <h3 className="text-lg leading-snug font-semibold text-neutral-900">{d.name}</h3>
                    {d.description && <p className="mt-1 text-sm leading-relaxed text-neutral-600">{d.description}</p>}
                  </div>
                  {d.imageUrl && <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl"><DishImage src={d.imageUrl} name={d.name} /></div>}
                </div>
                <div className="mt-4 border-t border-neutral-200 pt-4">
                  <div className="flex items-baseline justify-between gap-3">
                    <p className="text-sm text-neutral-700">{size} tray</p>
                    <p className="text-right text-lg font-semibold whitespace-nowrap text-brand-700">
                      {v ? formatGBP(v.pence) : <span className="text-sm font-medium text-neutral-500">Not in {size}</span>}
                    </p>
                  </div>
                  <div className="mt-2 h-1.5 rounded-full bg-neutral-100" aria-hidden>
                    <div className="h-full rounded-full bg-sun-500 transition-[width] duration-500 ease-out" style={{ width: `${v ? (v.pence / maxPrice) * 100 : 0}%` }} />
                  </div>
                </div>
                <div className="mt-auto pt-4">
                  <div className="flex flex-wrap items-center justify-end gap-2 border-t border-neutral-200 pt-4 sm:justify-between">
                    <div className="hidden flex-wrap gap-1.5 sm:flex">
                      {TRAY_SIZES.map((s) => (
                        <button
                          key={s}
                          type="button"
                          onClick={() => setSize(s)}
                          disabled={!d.prices[s]}
                          aria-label={d.prices[s] ? `${s}: ${formatGBP(d.prices[s]!.pence)}` : `${s}: not available`}
                          className={`chip min-h-8 transition ${s === size ? "bg-brand-100 text-brand-800" : "bg-neutral-100 text-neutral-500 hover:text-neutral-900"} disabled:opacity-40`}
                        >
                          {s} {d.prices[s] ? formatGBP(d.prices[s]!.pence) : "–"}
                        </button>
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={() => onAdd(d)}
                      disabled={!v}
                      className={`inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full px-4 text-sm font-semibold transition ${
                        added ? "bg-brand-100 text-brand-800" : "bg-brand-700 text-white hover:bg-brand-800"
                      } disabled:bg-neutral-200 disabled:text-neutral-400`}
                      aria-label={`Add ${size} tray of ${d.name} to cart`}
                    >
                      {added ? <CheckIcon width={18} height={18} /> : <PlusCircleIcon width={18} height={18} />}
                      <span>{added ? "Added" : "Add tray"}</span>
                    </button>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
      </div>
      <Pagination
        label="Tray pages"
        total={total}
        page={page}
        pageSize={pageSize}
        onPageChange={changePage}
        onPageSizeChange={(nextSize) => { setPageSize(nextSize); changePage(0); }}
      />
    </div>
  );
}
