"use client";

import { paginationItems } from "@/lib/menu-pagination";

type Props = {
  label: string;
  total: number;
  page: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  onPageSizeChange: (pageSize: number) => void;
};

export function Pagination({ label, total, page, pageSize, onPageChange, onPageSizeChange }: Props) {
  if (total === 0) return null;
  const pageCount = Math.ceil(total / pageSize);

  return (
    <nav aria-label={label} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-4 py-8">
      <div aria-live="polite" className="text-sm text-neutral-700">
        <p>Showing {page * pageSize + 1}–{Math.min((page + 1) * pageSize, total)} of {total} {total === 1 ? "dish" : "dishes"}</p>
        <p className="mt-1 text-neutral-500">Page {page + 1} of {pageCount}</p>
      </div>
      {pageCount > 1 && (
        <div className="flex flex-wrap items-center gap-1">
          <button type="button" className="btn-outline px-3" disabled={page === 0} onClick={() => onPageChange(page - 1)}>Previous</button>
          {paginationItems(page, pageCount).map((item, index) => item === "ellipsis" ? (
            <span key={`ellipsis-${index}`} aria-hidden="true" className="grid h-11 min-w-8 place-items-center text-neutral-500">…</span>
          ) : (
            <button
              key={item}
              type="button"
              aria-label={`Page ${item + 1}`}
              aria-current={page === item ? "page" : undefined}
              className={`grid h-11 min-w-11 place-items-center rounded-lg border text-sm font-semibold ${
                page === item ? "border-brand-700 bg-brand-700 text-white" : "border-neutral-200 text-neutral-900 hover:border-brand-700"
              }`}
              onClick={() => onPageChange(item)}
            >
              {item + 1}
            </button>
          ))}
          <button type="button" className="btn-outline px-3" disabled={page === pageCount - 1} onClick={() => onPageChange(page + 1)}>Next</button>
        </div>
      )}
      <label className="flex items-center gap-2 text-sm text-neutral-700">
        Dishes per page
        <select
          value={pageSize}
          onChange={(event) => onPageSizeChange(Number(event.target.value))}
          className="min-h-11 rounded-lg border border-neutral-200 bg-white px-3 text-neutral-900"
        >
          {[8, 16, 24, 32].map((size) => <option key={size} value={size}>{size}</option>)}
        </select>
      </label>
    </nav>
  );
}
