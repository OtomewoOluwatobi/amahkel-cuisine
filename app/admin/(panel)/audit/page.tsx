import type { Metadata } from "next";
import Link from "next/link";
import { IconSearch } from "@/components/admin/AdminIcons";
import { listAudit } from "@/lib/audit";
import { formatDateTime } from "@/lib/dates";

export const metadata: Metadata = { title: "Audit trail" };
const PAGE = 30;

const METHOD_BADGE: Record<string, { label: string; style: string }> = {
  POST: { label: "Added", style: "bg-brand-50 text-brand-800" },
  PUT: { label: "Changed", style: "bg-sun-100 text-amber-800" },
  DELETE: { label: "Deleted", style: "bg-red-50 text-chili-600" },
};

function prettyDetails(raw: string) {
  try {
    return JSON.stringify(JSON.parse(raw), null, 2);
  } catch {
    return raw;
  }
}

export default async function AuditPage({ searchParams }: { searchParams: Promise<{ actor?: string; q?: string; page?: string }> }) {
  const sp = await searchParams;
  const actor = ["admin", "customer", "anonymous"].includes(sp.actor ?? "") ? sp.actor! : "";
  const q = sp.q?.trim() ?? "";
  const page = Math.max(1, Number(sp.page) || 1);
  const { rows, total } = await listAudit({ actor, q, limit: PAGE, offset: (page - 1) * PAGE });
  const pages = Math.max(1, Math.ceil(total / PAGE));
  const href = (p: Record<string, string | number>) => {
    const u = new URLSearchParams();
    const all = { actor, q, ...p };
    for (const [k, v] of Object.entries(all)) if (v !== "" && v != null) u.set(k, String(v));
    return `/admin/audit?${u}`;
  };
  const actorTabs = [{ v: "", l: "Anyone" }, { v: "admin", l: "Admin" }, { v: "customer", l: "Customers" }, { v: "anonymous", l: "Unknown" }];

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[28px] leading-tight font-semibold text-neutral-900">Audit trail</h1>
          <p className="mt-1 text-sm text-neutral-500">{total} {total === 1 ? "entry" : "entries"}. Everything added, changed or deleted, with who, when and from where.</p>
        </div>
        <form className="flex w-full gap-2 sm:w-auto">
          <input type="hidden" name="actor" value={actor} />
          <div className="relative flex-1 sm:w-80">
            <IconSearch className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-neutral-500" />
            <input name="q" defaultValue={q} placeholder="Search action, IP, city, details" className="input pl-10" />
          </div>
          <button className="btn-outline">Search</button>
        </form>
      </div>

      <div className="mt-5">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by actor">
          {actorTabs.map((t) => (
            <Link key={t.v} href={href({ actor: t.v, page: 1 })} className={`admin-pill ${actor === t.v ? "admin-pill-active" : ""}`} aria-current={actor === t.v ? "true" : undefined}>{t.l}</Link>
          ))}
        </div>
      </div>

      {rows.length === 0 ? (
        <div className="card mt-6 p-10 text-center text-sm text-neutral-500">No entries match. New activity shows up here as soon as it happens.</div>
      ) : (
        <div className="card mt-6 overflow-x-auto">
          <table className="w-full min-w-[820px] text-left text-sm">
            <thead className="border-b border-neutral-200 bg-neutral-50 text-xs text-neutral-500">
              <tr>
                <th className="py-3 pl-4 font-medium">When</th>
                <th className="px-3 font-medium">Event</th>
                <th className="px-3 font-medium">Who</th>
                <th className="px-3 font-medium">Where</th>
                <th className="px-3 pr-4 font-medium">Device</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {rows.map((r) => {
                const place = [r.city, r.region, r.country].filter(Boolean).join(", ");
                return (
                  <tr key={r.id} className="align-top">
                    <td className="py-3 pr-3 pl-4 whitespace-nowrap text-neutral-600">{formatDateTime(r.created_at)}</td>
                    <td className="max-w-md px-3 py-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className={`rounded-md px-1.5 py-0.5 text-[11px] font-semibold ${METHOD_BADGE[r.method]?.style ?? ""}`}>{METHOD_BADGE[r.method]?.label ?? r.method}</span>
                        <span className="font-medium text-neutral-900">{r.summary || r.action}</span>
                      </div>
                      {r.details && r.details !== "{}" && (
                        <details className="mt-1.5">
                          <summary className="cursor-pointer text-xs text-brand-700">Details</summary>
                          <pre className="mt-1 max-h-48 overflow-auto rounded-lg bg-neutral-50 p-2 text-[11px] leading-snug whitespace-pre-wrap">{prettyDetails(r.details)}</pre>
                        </details>
                      )}
                    </td>
                    <td className="px-3 py-3 whitespace-nowrap capitalize">{r.actor}</td>
                    <td className="px-3 py-3">
                      <p className="font-mono text-xs">{r.ip}</p>
                      <p className="text-xs text-neutral-500">{place || "Location unavailable"}</p>
                    </td>
                    <td className="px-3 py-3 pr-4 whitespace-nowrap">
                      <p>{r.os}</p>
                      <p className="text-xs text-neutral-500">{r.browser} · {r.device}</p>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {pages > 1 && (
        <nav className="mt-5 flex items-center justify-between text-sm" aria-label="Pagination">
          {page > 1 ? <Link href={href({ page: page - 1 })} className="btn-outline py-2">Newer</Link> : <span />}
          <span className="text-neutral-500">Page {page} of {pages}</span>
          {page < pages ? <Link href={href({ page: page + 1 })} className="btn-outline py-2">Older</Link> : <span />}
        </nav>
      )}
    </>
  );
}
