import "server-only";
import crypto from "node:crypto";
import { getDb } from "./db";
import { parseUserAgent } from "./audit";

const BOT = /bot|crawl|spider|slurp|headless|lighthouse|preview|facebookexternalhit|vercel|monitor|curl|wget|python|node-fetch/i;

export function isBot(ua: string) {
  return !ua || BOT.test(ua);
}

/** Collapse dynamic routes so one page is one row (e.g. /order/AB123 → /order). */
export function normalisePath(raw: string) {
  const path = raw.split("?")[0].split("#")[0].slice(0, 200);
  if (!path.startsWith("/") || path.startsWith("/admin") || path.startsWith("/api")) return null;
  if (path.startsWith("/order/")) return "/order";
  return path.length > 1 ? path.replace(/\/$/, "") : path;
}

export type ViewInput = { path: string; referrer: string; ip: string; ua: string; country: string; city: string; ownHost: string };

export async function recordView(v: ViewInput) {
  const path = normalisePath(v.path);
  if (!path || isBot(v.ua)) return;
  let referrer = "";
  try {
    const host = v.referrer ? new URL(v.referrer).hostname.replace(/^www\./, "") : "";
    if (host && host !== v.ownHost.replace(/^www\./, "")) referrer = host;
  } catch {}
  // Anonymous visitor id: rotates daily and can't be reversed to an IP, so no cookies are needed.
  const day = new Date().toISOString().slice(0, 10);
  const visitor = crypto.createHash("sha256").update(`${v.ip}|${v.ua}|${day}|${process.env.ADMIN_SESSION_SECRET ?? "amahkel"}`).digest("hex").slice(0, 16);
  const { os, browser, device } = parseUserAgent(v.ua);
  const sql = await getDb();
  await sql`INSERT INTO page_views (path, visitor, referrer, country, city, os, browser, device) VALUES (${path}, ${visitor}, ${referrer}, ${v.country}, ${v.city}, ${os}, ${browser}, ${device})`;
}

export type Count = { label: string; value: number };
export type Analytics = {
  days: number;
  totals: { views: number; visitors: number; pagesPerVisit: number; orders: number; conversion: number; live: number };
  daily: { date: string; views: number; visitors: number }[];
  heat: number[][];
  pages: Count[];
  devices: Count[];
  browsers: Count[];
  systems: Count[];
  sources: Count[];
  countries: Count[];
  cities: Count[];
  funnel: Count[];
  best: { visitors: number; date: string } | null;
};

const LONDON = `(created_at::timestamp AT TIME ZONE 'UTC') AT TIME ZONE 'Europe/London'`;
const stamp = (d: Date) => d.toISOString().slice(0, 19).replace("T", " ");

export async function getAnalytics(days: number): Promise<Analytics> {
  const sql = await getDb();
  const since = stamp(new Date(Date.now() - days * 86400_000));
  const liveSince = stamp(new Date(Date.now() - 30 * 60_000));
  const group = async (col: "device" | "browser" | "os" | "country" | "city" | "referrer", limit = 6, where = ""): Promise<Count[]> => {
    const rows = await sql.unsafe<{ label: string; value: number }[]>(
      `SELECT ${col} AS label, COUNT(DISTINCT visitor)::int AS value FROM page_views WHERE created_at >= $1 AND ${col} <> '' ${where} GROUP BY ${col} ORDER BY value DESC LIMIT ${limit}`, [since]);
    return rows;
  };

  const [dailyRows, heatRows, pageRows, funnelRows, orderRows, liveRows, devices, browsers, systems, sources, countries, cities, [total]] = await Promise.all([
    sql.unsafe<{ d: string; views: number; visitors: number }[]>(
      `SELECT to_char(${LONDON}, 'YYYY-MM-DD') AS d, COUNT(*)::int AS views, COUNT(DISTINCT visitor)::int AS visitors FROM page_views WHERE created_at >= $1 GROUP BY d ORDER BY d`, [since]),
    sql.unsafe<{ dow: number; hr: number; n: number }[]>(
      `SELECT EXTRACT(DOW FROM ${LONDON})::int AS dow, EXTRACT(HOUR FROM ${LONDON})::int AS hr, COUNT(*)::int AS n FROM page_views WHERE created_at >= $1 GROUP BY dow, hr`, [since]),
    sql.unsafe<{ label: string; value: number }[]>(
      `SELECT path AS label, COUNT(*)::int AS value FROM page_views WHERE created_at >= $1 GROUP BY path ORDER BY value DESC LIMIT 7`, [since]),
    sql.unsafe<{ label: string; value: number }[]>(
      `SELECT path AS label, COUNT(DISTINCT visitor)::int AS value FROM page_views WHERE created_at >= $1 AND path IN ('/', '/menu', '/cart', '/checkout') GROUP BY path`, [since]),
    sql.unsafe<{ n: number }[]>(`SELECT COUNT(*)::int AS n FROM orders WHERE created_at >= $1`, [since]),
    sql.unsafe<{ n: number }[]>(`SELECT COUNT(DISTINCT visitor)::int AS n FROM page_views WHERE created_at >= $1`, [liveSince]),
    group("device"), group("browser"), group("os"), group("referrer", 6), group("country", 8), group("city", 6),
    sql.unsafe<{ views: number }[]>(`SELECT COUNT(*)::int AS views FROM page_views WHERE created_at >= $1`, [since]),
  ]);

  // Fill gaps so the chart has one point per day.
  const byDate = new Map(dailyRows.map((r) => [r.d, r]));
  const daily: Analytics["daily"] = [];
  for (let i = days - 1; i >= 0; i--) {
    const date = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/London" }).format(new Date(Date.now() - i * 86400_000));
    const r = byDate.get(date);
    daily.push({ date, views: r?.views ?? 0, visitors: r?.visitors ?? 0 });
  }
  const heat = Array.from({ length: 7 }, () => Array<number>(24).fill(0));
  for (const r of heatRows) heat[r.dow][r.hr] = r.n;

  const visitors = daily.reduce((a, d) => a + d.visitors, 0);
  const views = total?.views ?? 0;
  const orders = orderRows[0]?.n ?? 0;
  const f = new Map(funnelRows.map((r) => [r.label, r.value]));
  const best = daily.reduce<Analytics["best"]>((b, d) => (d.visitors > (b?.visitors ?? 0) ? { visitors: d.visitors, date: d.date } : b), null);

  return {
    days,
    totals: { views, visitors, pagesPerVisit: visitors ? views / visitors : 0, orders, conversion: visitors ? (orders / visitors) * 100 : 0, live: liveRows[0]?.n ?? 0 },
    daily, heat, pages: pageRows, devices, browsers, systems, sources, countries, cities,
    funnel: [
      { label: "Opened the site", value: f.get("/") ?? 0 },
      { label: "Browsed the menu", value: f.get("/menu") ?? 0 },
      { label: "Opened the cart", value: f.get("/cart") ?? 0 },
      { label: "Reached checkout", value: f.get("/checkout") ?? 0 },
      { label: "Placed an order", value: orders },
    ],
    best,
  };
}
