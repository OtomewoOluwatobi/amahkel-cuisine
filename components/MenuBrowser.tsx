"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { DishCard, type PublicDish } from "./DishCard";
import { Pagination } from "./Pagination";
import { SearchIcon } from "./icons";
import { categoryPage, paginateMenu, type MenuCategory } from "@/lib/menu-pagination";

export function MenuBrowser({ categories }: { categories: MenuCategory<PublicDish>[] }) {
  const [q, setQ] = useState("");
  const [active, setActive] = useState<string | undefined>(categories[0]?.slug);
  const [requestedPage, setRequestedPage] = useState(0);
  const [pageSize, setPageSize] = useState(8);
  const resultsRef = useRef<HTMLDivElement>(null);
  const pendingCategory = useRef<string | null>(null);
  const handledInitialHash = useRef(false);

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    if (!term) return categories;
    return categories
      .map((c) => ({ ...c, dishes: c.dishes.filter((d) => `${d.name} ${d.description}`.toLowerCase().includes(term)) }))
      .filter((c) => c.dishes.length);
  }, [categories, q]);

  const { visible, total, page } = useMemo(
    () => paginateMenu(filtered, requestedPage, pageSize),
    [filtered, requestedPage, pageSize],
  );

  const showCategory = useCallback((slug: string) => {
    const targetPage = categoryPage(filtered, slug, pageSize);
    if (targetPage === null) return;
    setActive(slug);
    if (targetPage === page) {
      pendingCategory.current = null;
      document.getElementById(slug)?.scrollIntoView();
    } else {
      pendingCategory.current = slug;
      setRequestedPage(targetPage);
    }
  }, [filtered, page, pageSize]);

  useEffect(() => {
    const followHash = () => {
      const category = filtered.find((c) => `#${encodeURIComponent(c.slug)}` === window.location.hash);
      if (category) showCategory(category.slug);
    };
    if (!handledInitialHash.current) {
      handledInitialHash.current = true;
      followHash();
    }
    window.addEventListener("hashchange", followHash);
    return () => window.removeEventListener("hashchange", followHash);
  }, [filtered, showCategory]);

  useEffect(() => {
    if (!pendingCategory.current) return;
    const section = document.getElementById(pendingCategory.current);
    if (section) {
      section.scrollIntoView();
      pendingCategory.current = null;
    }
  }, [page]);

  // Highlight the category in view
  useEffect(() => {
    const els = visible.map((c) => document.getElementById(c.slug)).filter((el): el is HTMLElement => el !== null);
    const obs = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]) setActive(visible[0].target.id);
      },
      { rootMargin: "-200px 0px -60% 0px" },
    );
    els.forEach((el) => obs.observe(el));
    return () => obs.disconnect();
  }, [visible]);

  const clearCategoryHash = () => {
    if (window.location.hash) {
      window.history.replaceState(window.history.state, "", window.location.pathname + window.location.search);
    }
  };

  const updateSearch = (value: string) => {
    clearCategoryHash();
    pendingCategory.current = null;
    setQ(value);
    setRequestedPage(0);
    setActive(undefined);
  };

  const changePage = (nextPage: number) => {
    clearCategoryHash();
    pendingCategory.current = null;
    setRequestedPage(nextPage);
    setActive(undefined);
    resultsRef.current?.focus({ preventScroll: true });
    resultsRef.current?.scrollIntoView();
  };

  return (
    <div className="container-page">
      <div className="sticky top-[72px] z-30 pt-3 md:top-[112px]">
        <div className="rounded-2xl border border-neutral-200/80 bg-white/95 p-3 shadow-md backdrop-blur-xl md:p-4">
          <div className="flex flex-col gap-3">
            <label className="search-bar h-11 gap-3 px-4 shadow-none">
            <SearchIcon className="shrink-0 text-brand-700" width={18} height={18} />
            <span className="sr-only">Search the menu</span>
            <input value={q} onChange={(e) => updateSearch(e.target.value)} placeholder="Search dishes" className="w-full bg-transparent text-[15px] text-neutral-900 outline-none placeholder:text-neutral-500" />
            </label>
            <nav className="menu-category-nav -mx-1 flex gap-2 overflow-x-auto px-1 pb-1" aria-label="Menu categories">
              {filtered.map((c) => (
                <a
                  key={c.slug}
                  href={`#${c.slug}`}
                  onClick={(event) => {
                    if (!event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) showCategory(c.slug);
                  }}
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

      <div ref={resultsRef} tabIndex={-1} role="region" aria-label="Menu results" className="scroll-mt-52 outline-none md:scroll-mt-56">
        {filtered.length === 0 && (
          <div className="py-20 text-center">
            <p className="text-lg font-semibold text-neutral-900">No dishes match “{q}”.</p>
            <button type="button" className="mt-3 text-sm font-semibold text-brand-700 underline underline-offset-4" onClick={() => updateSearch("")}>
              Clear search
            </button>
          </div>
        )}

        {visible.map((c) => (
          <section key={c.slug} id={c.slug} className="scroll-mt-52 pt-12 md:scroll-mt-56 md:pt-16">
            <div className="flex items-end justify-between gap-4 border-b border-neutral-200 pb-4">
              <div>
                <h2 className="section-title">{c.name}</h2>
                {c.description && <p className="section-sub">{c.description}</p>}
              </div>
              <span className="shrink-0 rounded-full bg-brand-50 px-3 py-1 text-xs font-medium text-brand-800">
                {c.totalDishes} {c.totalDishes === 1 ? "dish" : "dishes"}
              </span>
            </div>
            <div className="mt-5 grid gap-4 rounded-2xl bg-neutral-50 p-3 sm:p-4 md:grid-cols-2 xl:grid-cols-3">
              {c.dishes.map((d) => <DishCard key={d.id} dish={d} />)}
            </div>
          </section>
        ))}
      </div>
      <Pagination
        label="Menu pages"
        total={total}
        page={page}
        pageSize={pageSize}
        onPageChange={changePage}
        onPageSizeChange={(size) => { setPageSize(size); changePage(0); }}
      />
    </div>
  );
}
