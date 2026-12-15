import "server-only";
import { headers } from "next/headers";
import { getDb } from "./db";

export type AuditMethod = "POST" | "PUT" | "DELETE";
export type AuditEntry = {
  method: AuditMethod;
  action: string;
  entity?: string;
  entityId?: string | number | null;
  summary?: string;
  /** Non-sensitive facts worth keeping (never passwords or full personal details). */
  data?: Record<string, unknown>;
  actor?: "admin" | "customer" | "anonymous";
};

export function parseUserAgent(ua: string) {
  const os = /Windows/i.test(ua) ? "Windows"
    : /iPhone|iPad|iPod/i.test(ua) ? "iOS"
    : /Android/i.test(ua) ? "Android"
    : /Mac OS X|Macintosh/i.test(ua) ? "macOS"
    : /CrOS/i.test(ua) ? "ChromeOS"
    : /Linux/i.test(ua) ? "Linux" : "Unknown";
  const browser = /Edg\//.test(ua) ? "Edge"
    : /OPR\/|Opera/.test(ua) ? "Opera"
    : /Firefox\//.test(ua) ? "Firefox"
    : /Chrome\/|CriOS/.test(ua) ? "Chrome"
    : /Safari\//.test(ua) ? "Safari" : "Unknown";
  const device = /iPad|Tablet/i.test(ua) ? "Tablet" : /Mobi|iPhone|Android/i.test(ua) ? "Mobile" : "Desktop";
  return { os, browser, device };
}

const decode = (v: string | null) => {
  if (!v) return "";
  try { return decodeURIComponent(v); } catch { return v; }
};

/** Records who did what, from where. Never throws, so a logging problem can't break the action. */
export async function audit(entry: AuditEntry) {
  try {
    const h = await headers();
    const ua = h.get("user-agent") ?? "";
    const { os, browser, device } = parseUserAgent(ua);
    const ip = h.get("x-forwarded-for")?.split(",")[0].trim() || h.get("x-real-ip") || "local";
    const sql = await getDb();
    await sql`
      INSERT INTO audit_log (method, action, actor, entity, entity_id, summary, details, ip, country, region, city, os, browser, device, user_agent, path)
      VALUES (${entry.method}, ${entry.action}, ${entry.actor ?? "admin"}, ${entry.entity ?? ""}, ${entry.entityId == null ? "" : String(entry.entityId)},
        ${(entry.summary ?? "").slice(0, 300)}, ${JSON.stringify(entry.data ?? {}).slice(0, 4000)}, ${ip},
        ${decode(h.get("x-vercel-ip-country"))}, ${decode(h.get("x-vercel-ip-country-region"))}, ${decode(h.get("x-vercel-ip-city"))},
        ${os}, ${browser}, ${device}, ${ua.slice(0, 300)}, ${h.get("next-url") ?? h.get("referer") ?? ""})`;
  } catch (err) {
    console.error("[audit] failed to record entry", err);
  }
}

export type AuditRow = {
  id: number; created_at: string; method: string; action: string; actor: string; entity: string; entity_id: string; summary: string;
  details: string; ip: string; country: string; region: string; city: string; os: string; browser: string; device: string; path: string;
};

export async function listAudit(opts: { method?: string; actor?: string; q?: string; limit: number; offset: number }) {
  const sql = await getDb();
  const q = opts.q ? `%${opts.q.replace(/[%_\\]/g, "\\$&")}%` : null;
  const where = sql`WHERE TRUE
    ${opts.method ? sql`AND method = ${opts.method}` : sql``}
    ${opts.actor ? sql`AND actor = ${opts.actor}` : sql``}
    ${q ? sql`AND (action ILIKE ${q} OR summary ILIKE ${q} OR entity ILIKE ${q} OR ip ILIKE ${q} OR city ILIKE ${q} OR details ILIKE ${q})` : sql``}`;
  const [{ n }] = await sql<{ n: number }[]>`SELECT COUNT(*)::int AS n FROM audit_log ${where}`;
  const rows = await sql<AuditRow[]>`SELECT * FROM audit_log ${where} ORDER BY id DESC LIMIT ${opts.limit} OFFSET ${opts.offset}`;
  return { rows, total: n };
}
