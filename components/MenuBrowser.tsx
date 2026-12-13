"use client";

import { useEffect, useMemo, useState } from "react";
import { DishCard, type PublicDish } from "./DishCard";
import { SearchIcon } from "./icons";

type Cat = { id: number; name: string; slug: string; description: string; dishes: PublicDish[] };

export function MenuBrowser({ categories }: { categories: Cat[] }) {
  const [q, setQ] = useState("");
  const [active, setActive] = useState(categories[0]?.slug);

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    if (!term) return categories;
    return categories
      .map((c) => ({ ...c, dishes: c.dishes.filter((d) => `${d.name} ${d.description}`.toLowerCase().includes(term)) }))
      .filter((c) => c.dishes.length);
  }, [categories, q]);

  // Highlight the category in view
  useEffect(() => {
    const els = categories.map((c) => document.getElementById(c.slug)).filter(Boolean) as HTMLElement[];
    const obs = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]) setActive(visible[0].target.id);
      },
      { rootMargin: "-200px 0px -60% 0px" },
    );
    els.forEach((el) => obs.observe(el));
    return () => obs.disconnect();
  }, [categories, filtered]);

  return (
    <div className="container-page">
      <div className="sticky top-[72px] z-30 pt-3 md:top-[112px]">
        <div className="rounded-2xl border border-neutral-200/80 bg-white/95 p-3 shadow-md backdrop-blur-xl md:p-4">
          <div className="flex flex-col gap-3">
            <label className="search-bar h-11 gap-3 px-4 shadow-none">
            <SearchIcon className="shrink-0 text-brand-700" width={18} height={18} />
            <span className="sr-only">Search the menu</span>
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search dishes" className="w-full bg-transparent text-[15px] text-neutral-900 outline-none placeholder:text-neutral-500" />
            </label>
            <nav className="menu-category-nav -mx-1 flex gap-2 overflow-x-auto px-1 pb-1" aria-label="Menu categories">
              {filtered.map((c) => (
                <a
                  key={c.slug}
                  href={`#${c.slug}`}
                  aria-current={active === c.slug ? "true" : undefined}
                  className={`shrink-0 rounded-full px-4 py-2 text-sm whitespace-nowrap transition-colors duration-200 ${
                    active === c.slug
                      ? "bg-brand-900 font-medium text-white"
                      : "bg-neutral-100 text-neutral-700 hover:bg-brand-50 hover:text-brand-900"
                  }`}
                >
                  {c.name}
                </a>
              ))}
            </nav>
          </div>
        </div>
      </div>

      {filtered.length === 0 && (
        <div className="py-20 text-center">
          <p className="text-lg font-semibold text-neutral-900">No dishes match “{q}”.</p>
          <button type="button" className="mt-3 text-sm font-semibold text-brand-700 underline underline-offset-4" onClick={() => setQ("")}>
            Clear search
          </button>
        </div>
      )}

      {filtered.map((c) => (
        <section key={c.slug} id={c.slug} className="scroll-mt-52 pt-12 md:scroll-mt-56 md:pt-16">
          <div className="flex items-end justify-between gap-4 border-b border-neutral-200 pb-4">
            <div>
              <h2 className="section-title">{c.name}</h2>
              {c.description && <p className="section-sub">{c.description}</p>}
            </div>
            <span className="shrink-0 rounded-full bg-brand-50 px-3 py-1 text-xs font-medium text-brand-800">
              {c.dishes.length} {c.dishes.length === 1 ? "dish" : "dishes"}
            </span>
          </div>
          <div className="mt-6 grid gap-x-6 gap-y-8 md:grid-cols-2 lg:grid-cols-3 2xl:gap-x-8">
            {c.dishes.map((d) => <DishCard key={d.id} dish={d} />)}
          </div>
        </section>
      ))}
    </div>
  );
}
