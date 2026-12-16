"use client";

import { useEffect, useRef, useState } from "react";
import { CheckIcon, SearchIcon } from "@/components/icons";

export type GiftOption = { id: number; label: string; available: boolean };

export function RewardGiftSelect({ options, value, onChange, error }: {
  options: GiftOption[];
  value: string;
  onChange: (value: string) => void;
  error: string;
}) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const selected = options.find((option) => String(option.id) === value);
  const matches = options.filter((option) => option.label.toLowerCase().includes(search.trim().toLowerCase()));
  const active = matches[activeIndex];

  useEffect(() => {
    if (!open) return;
    searchRef.current?.focus();
    const closeOutside = (event: PointerEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", closeOutside);
    return () => document.removeEventListener("pointerdown", closeOutside);
  }, [open]);

  useEffect(() => {
    if (open && active) document.getElementById(`reward-option-${active.id}`)?.scrollIntoView({ block: "nearest" });
  }, [open, active]);

  function show() {
    setSearch("");
    setActiveIndex(Math.max(0, options.findIndex((option) => String(option.id) === value)));
    setOpen(true);
  }

  function choose(option: GiftOption) {
    onChange(String(option.id));
    setOpen(false);
    triggerRef.current?.focus();
  }

  return (
    <div ref={containerRef} className="relative" onBlur={(event) => {
      if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
    }}>
      <label id="reward-variant-label" htmlFor="reward-variant" className="label">Free gift and size (required)</label>
      <input type="hidden" name="variantId" value={value} />
      <button
        ref={triggerRef}
        id="reward-variant"
        type="button"
        aria-labelledby="reward-variant-label reward-variant-value"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-invalid={!!error}
        aria-describedby={error ? "reward-variant-error" : undefined}
        onClick={() => open ? setOpen(false) : show()}
        onKeyDown={(event) => {
          if (!open && (event.key === "ArrowDown" || event.key === "ArrowUp")) {
            event.preventDefault();
            show();
          }
        }}
        className={`input flex items-center justify-between gap-3 text-left ${error ? "input-error" : open ? "border-brand-700 shadow-[0_0_0_1px_var(--color-brand-700)]" : ""}`}
      >
        <span id="reward-variant-value" className={value ? "" : "text-neutral-500"}>
          {selected ? `${selected.label}${selected.available ? "" : " (unavailable)"}` : value ? "Previously selected gift (removed)" : "Choose a menu size"}
        </span>
        <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={`shrink-0 ${open ? "rotate-180" : ""}`}><path d="m6 9 6 6 6-6" /></svg>
      </button>
      {error && <p id="reward-variant-error" role="alert" className="mt-1 text-xs font-medium text-chili-600">{error}</p>}
      {open && (
        <div className="absolute z-20 mt-2 w-full overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-lg">
          <div className="flex items-center gap-2 border-b border-neutral-200 px-4">
            <SearchIcon width={18} height={18} className="shrink-0 text-neutral-500" />
            <input
              ref={searchRef}
              type="search"
              role="combobox"
              aria-label="Search menu items and sizes"
              aria-autocomplete="list"
              aria-expanded="true"
              aria-controls="reward-options"
              aria-activedescendant={active ? `reward-option-${active.id}` : undefined}
              value={search}
              onChange={(event) => { setSearch(event.target.value); setActiveIndex(0); }}
              onKeyDown={(event) => {
                if (event.key === "ArrowDown" || event.key === "ArrowUp") {
                  event.preventDefault();
                  setActiveIndex((index) => matches.length ? (index + (event.key === "ArrowDown" ? 1 : -1) + matches.length) % matches.length : 0);
                } else if (event.key === "Enter") {
                  event.preventDefault();
                  if (active) choose(active);
                } else if (event.key === "Escape") {
                  event.preventDefault();
                  setOpen(false);
                  triggerRef.current?.focus();
                }
              }}
              placeholder="Search menu items and sizes"
              className="min-h-12 w-full bg-transparent text-sm outline-none placeholder:text-neutral-500"
            />
          </div>
          <ul id="reward-options" role="listbox" aria-label="Menu items and sizes" className="max-h-60 overflow-y-auto p-2">
            {matches.map((option, index) => (
              <li
                key={option.id}
                id={`reward-option-${option.id}`}
                role="option"
                aria-selected={String(option.id) === value}
                onPointerMove={() => setActiveIndex(index)}
                onPointerDown={(event) => event.preventDefault()}
                onClick={() => choose(option)}
                className={`flex cursor-pointer items-center gap-2 rounded-lg px-3 py-2.5 text-sm ${index === activeIndex ? "bg-brand-50 text-brand-900" : "text-neutral-900"}`}
              >
                <span className="w-5 shrink-0 text-brand-700">{String(option.id) === value && <CheckIcon width={18} height={18} />}</span>
                <span>{option.label}{!option.available ? " (unavailable)" : ""}</span>
              </li>
            ))}
          </ul>
          {matches.length === 0 && <p role="status" className="px-4 pb-4 text-sm text-neutral-500">No menu sizes match your search.</p>}
        </div>
      )}
    </div>
  );
}
