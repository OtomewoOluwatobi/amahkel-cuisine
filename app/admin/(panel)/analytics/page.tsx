import type { Metadata } from "next";
import Link from "next/link";
import { AutoRefresh } from "@/components/admin/AutoRefresh";
import { AreaChart, Bars, countryName, Donut, flag, Funnel, Heatmap, Sparkline } from "@/components/admin/charts";
import { getAnalytics } from "@/lib/analytics";

export const metadata: Metadata = { title: "Visitors" };

const RANGES = [7, 30, 90];
const PAGE_NAMES: Record<string, string> = { "/": "Home", "/menu": "Menu", "/cart": "Cart", "/checkout": "Checkout", "/events": "Events & parties", "/order": "Order confirmation" };
const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

function Card({ title, hint, children, className = "" }: { title: string; hint?: string; children: React.ReactNode; className?: string }) {
  return (
    <section className={`card p-5 sm:p-6 ${className}`}>
      <h2 className="font-semibold text-neutral-900">{title}</h2>
      {hint && <p className="mt-0.5 text-xs text-neutral-500">{hint}</p>}
      <div className="mt-5">{children}</div>
    </section>
  );
}

const Empty = ({ children = "Nothing recorded yet." }: { children?: React.ReactNode }) => <p className="text-sm text-neutral-500">{children}</p>;

export default async function AnalyticsPage({ searchParams }: { searchParams: Promise<{ days?: string }> }) {
  const sp = await searchParams;
  const days = RANGES.includes(Number(sp.days)) ? Number(sp.days) : 30;
  const a = await getAnalytics(days);
  const t = a.totals;

  // Busiest weekday and hour, turned into a sentence.
  const dayTotals = a.heat.map((row) => row.reduce((x, y) => x + y, 0));
  const busyDay = dayTotals.indexOf(Math.max(...dayTotals));
  const busyHour = a.heat[busyDay].indexOf(Math.max(...a.heat[busyDay]));
  const hasData = t.views > 0;
  const mobile = a.devices.find((d) => d.label === "Mobile")?.value ?? 0;
  const deviceTotal = a.devices.reduce((s, d) => s + d.value, 0);
  const mobileShare = deviceTotal ? Math.round((mobile / deviceTotal) * 100) : 0;

  const kpis = [
    { label: "Visitors", value: t.visitors.toLocaleString("en-GB"), spark: a.daily.map((d) => d.visitors) },
    { label: "Page views", value: t.views.toLocaleString("en-GB"), spark: a.daily.map((d) => d.views) },
    { label: "Pages per visit", value: t.pagesPerVisit.toFixed(1), spark: null },
    { label: "Visitors who ordered", value: `${t.conversion.toFixed(1)}%`, spark: null },
  ];

  return (
    <>
      <AutoRefresh />
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[28px] leading-tight font-semibold text-neutral-900">Visitors</h1>
          <p className="mt-1 text-sm text-neutral-500">Who visits the website, when, and what they do. No cookies, no personal details.</p>
        </div>
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-2 rounded-full bg-brand-50 px-3 py-1.5 text-sm font-medium text-brand-800">
            <span className="relative flex h-2.5 w-2.5"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-brand-500 opacity-60" /><span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-brand-600" /></span>
            {t.live} browsing now
          </span>
          <div className="flex gap-2" role="group" aria-label="Time range">
            {RANGES.map((r) => (
              <Link key={r} href={`/admin/analytics?days=${r}`} className="admin-pill" aria-current={r === days ? "true" : undefined}>{r} days</Link>
            ))}
          </div>
        </div>
      </div>

      <section className="mt-6 overflow-hidden rounded-2xl bg-brand-950 p-6 text-white sm:p-8">
        <p className="max-w-2xl text-[22px] leading-snug font-semibold sm:text-[28px]">
          {hasData
            ? `Your busiest time is ${DAY_NAMES[busyDay]} around ${String(busyHour).padStart(2, "0")}:00. ${mobileShare >= 50 ? `${mobileShare}% of visitors are on a phone.` : `${100 - mobileShare}% of visitors are on a computer or tablet.`}`
            : "No visits recorded yet. Once people open the website, this page fills in on its own."}
        </p>
        <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
          {kpis.map((k) => (
            <div key={k.label} className="rounded-xl bg-white/[0.07] p-4">
              <p className="text-[13px] text-white/65">{k.label}</p>
              <p className="mt-1 text-[30px] leading-none font-semibold tabular-nums">{k.value}</p>
              <div className="mt-2 h-9">{k.spark && <Sparkline values={k.spark} />}</div>
            </div>
          ))}
        </div>
      </section>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <Card title="Visits day by day" hint="Green is people, yellow is pages they opened." className="lg:col-span-2">
          <AreaChart data={a.daily} />
          {a.best && a.best.visitors > 0 && <p className="mt-3 text-sm text-neutral-600">Best day: <strong>{new Date(`${a.best.date}T12:00:00Z`).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" })}</strong> with {a.best.visitors} visitors.</p>}
        </Card>
        <Card title="From hello to order" hint="How far visitors get through the ordering journey.">
          {hasData ? <Funnel steps={a.funnel} /> : <Empty />}
        </Card>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-5">
        <Card title="When people visit" hint="Every hour of every day of the week." className="lg:col-span-3">
          {hasData ? <Heatmap grid={a.heat} /> : <Empty />}
        </Card>
        <Card title="Most visited pages" className="lg:col-span-2">
          {a.pages.length ? <Bars items={a.pages} color="#d4a40a" format={(p) => PAGE_NAMES[p] ?? p} /> : <Empty />}
        </Card>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <Card title="Devices">{a.devices.length ? <Donut items={a.devices} centre="Devices" /> : <Empty />}</Card>
        <Card title="Browsers">{a.browsers.length ? <Donut items={a.browsers} centre="Browsers" /> : <Empty />}</Card>
        <Card title="Systems">{a.systems.length ? <Donut items={a.systems} centre="Systems" /> : <Empty />}</Card>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <Card title="Where visitors are" hint="Country comes from the visitor's connection and appears once the site is live.">
          {a.countries.length ? <Bars items={a.countries} format={(c) => <span><span className="mr-2">{flag(c)}</span>{countryName(c)}</span>} /> : <Empty>Location shows up once the site is live online.</Empty>}
        </Card>
        <Card title="Top cities">
          {a.cities.length ? <Bars items={a.cities} color="#0ea5e9" /> : <Empty>Location shows up once the site is live online.</Empty>}
        </Card>
        <Card title="How they found you" hint="Websites that sent visitors. Anything else was typed in, shared in chat or bookmarked.">
          {a.sources.length ? <Bars items={a.sources} color="#e0482f" /> : <Empty>No referring websites yet.</Empty>}
        </Card>
      </div>
      <p className="mt-6 text-xs text-neutral-500">Visitors are counted once per day. Bots and the admin area are left out. This page refreshes every 30 seconds.</p>
    </>
  );
}
