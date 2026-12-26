import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { BowlIcon, CalendarIcon, CardIcon, TruckIcon, WhatsAppIcon } from "@/components/icons";
import { TrayPriceExplorer } from "@/components/events/TrayPriceExplorer";
import { TRAY_SIZES, type TrayCategory } from "@/lib/trays";
import { getPublicMenu } from "@/lib/queries";
import { formatGBP } from "@/lib/money";
import { SITE, whatsappNumber } from "@/lib/site";
import { waMeLink } from "@/lib/whatsapp-link";

export const metadata: Metadata = { title: "Events & bulk cooking" };

/** Illustrated foil tray; `level` 1–3 grows the tray and its fill. */
function TrayArt({ level }: { level: 1 | 2 | 3 }) {
  const w = 120 + level * 40;
  const h = 44 + level * 14;
  const x = (280 - w) / 2;
  const y = 130 - h;
  const dots = 3 + level * 2;
  return (
    <svg viewBox="0 0 280 150" className="h-auto w-full" aria-hidden>
      <ellipse cx="140" cy="138" rx={w / 2 + 14} ry="8" className="fill-neutral-200" />
      <path d={`M${x + 10} ${y + 6} Q140 ${y - 50 - level * 10} ${x + w - 10} ${y + 6} Z`} className="fill-chili-600" />
      {Array.from({ length: dots }).map((_, i) => (
        <circle key={i} cx={x + 24 + (i * (w - 48)) / (dots - 1)} cy={y - 6 - (1 - Math.abs((i / (dots - 1)) * 2 - 1)) * (14 + level * 4) - (i % 2) * 4} r="3.5" className="fill-sun-500" />
      ))}
      <path d={`M${x - 8} ${y} H${x + w + 8} L${x + w - 6} ${y + h} H${x + 6} Z`} className="fill-neutral-100 stroke-neutral-400" strokeWidth="2" strokeLinejoin="round" />
      <rect x={x - 12} y={y - 4} width={w + 24} height="8" rx="4" className="fill-white stroke-neutral-400" strokeWidth="2" />
      {Array.from({ length: 4 }).map((_, i) => (
        <path key={i} d={`M${x + 10} ${y + 14 + (i * (h - 20)) / 4} H${x + w - 10}`} className="stroke-neutral-200" strokeWidth="2" />
      ))}
    </svg>
  );
}

export default async function EventsPage() {
  const categories: TrayCategory[] = (await getPublicMenu())
    .map((c) => ({
      id: c.id,
      name: c.name,
      dishes: c.dishes
        .map((d) => {
          const prices: TrayCategory["dishes"][number]["prices"] = {};
          for (const s of TRAY_SIZES) {
            const v = d.variants.find((x) => x.label === `${s} tray`);
            if (v) prices[s] = { variantId: v.id, pence: v.price_pence };
          }
          return { id: d.id, name: d.name, description: d.description, imageUrl: d.image_url, prices };
        })
        .filter((d) => Object.keys(d.prices).length > 0),
    }))
    .filter((c) => c.dishes.length > 0);

  const fromPrice = TRAY_SIZES.map((s) => {
    const ps = categories.flatMap((c) => c.dishes.map((d) => d.prices[s]?.pence)).filter((p): p is number => p != null);
    return ps.length ? Math.min(...ps) : null;
  });

  const enquiry = "Hello Amahkel Cuisine, I'd like a quote for an event.\n\nEvent date: \nNumber of guests: \nLocation (postcode): \nDishes I'm interested in: ";
  const waNumber = await whatsappNumber();
  const waHref = waNumber ? waMeLink(waNumber, enquiry) : "";

  const stats = [
    { icon: <CalendarIcon />, label: `${SITE.noticeHours}h notice` },
    { icon: <BowlIcon />, label: "1L · 2L · 4L · 6L · 12L · 24L trays" },
    { icon: <TruckIcon />, label: "Leicester & UK-wide" },
    { icon: <CardIcon />, label: "Payment confirmed first" },
  ];
  const occasions = ["Birthdays", "Weddings", "Church events", "Naming ceremonies", "Office events", "Family gatherings"];
  const trays = [
    { size: "2L", level: 1 as const, blurb: "Small gatherings and family dinners" },
    { size: "3L", level: 2 as const, blurb: "Our most popular party size", popular: true },
    { size: "4L", level: 3 as const, blurb: "Bigger events, mix and match" },
  ];
  const steps = [
    ["Message us", "Share your date, guest numbers and postcode on WhatsApp."],
    ["Get a quote", "We suggest the right mix of trays for your guests."],
    ["Confirm", `Pay to confirm, at least ${SITE.noticeHours} hours ahead.`],
    ["Enjoy", "Cooked fresh, delivered in Leicester or across the UK."],
  ];

  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden bg-brand-900 text-white">
        <Image src="/images/hero-food.jpg" alt="" fill className="object-cover opacity-25" sizes="100vw" priority />
        <div className="relative container-page py-14 sm:py-20">
          <h1 className="max-w-2xl text-[34px] leading-tight font-semibold md:text-[48px]">Event &amp; bulk cooking</h1>
          <p className="mt-4 max-w-xl text-lg text-brand-50/85">Trays of Nigerian party food, sized for your guest list.</p>
          <ul className="mt-5 flex flex-wrap gap-2" aria-label="Perfect for">
            {occasions.map((o) => <li key={o} className="rounded-full bg-white/10 px-3 py-1.5 text-xs font-semibold ring-1 ring-white/20">{o}</li>)}
          </ul>
          <ul className="mt-8 grid max-w-3xl grid-cols-2 gap-3 md:grid-cols-4">
            {stats.map((s) => (
              <li key={s.label} className="flex min-h-14 items-center gap-2.5 rounded-2xl bg-white/10 px-4 py-3 text-sm font-semibold ring-1 ring-white/20">
                <span className="text-sun-500">{s.icon}</span>{s.label}
              </li>
            ))}
          </ul>
          <div className="mt-8 flex flex-wrap gap-3">
            {waHref && <a href={waHref} target="_blank" rel="noopener" className="btn-wa"><WhatsAppIcon /> Get a quote on WhatsApp</a>}
            <a href="#trays" className="btn-sun">Browse trays</a>
          </div>
        </div>
      </section>

      {/* Tray sizes */}
      <section className="container-page py-12 md:py-16">
        <h2 className="section-title">Pick your tray size</h2>
        <p className="section-sub">Mix sizes and dishes. Tip: most party spreads pair a rice, a soup or stew, and a protein.</p>
        <ol className="mt-8 grid grid-cols-3 items-end gap-3 md:gap-6">
          {trays.map((t, i) => (
            <li key={t.size} className={`card relative flex flex-col p-3 md:p-6 ${t.popular ? "ring-2 ring-sun-500" : ""}`}>
              {t.popular && <span className="badge-float absolute -top-3 left-1/2 -translate-x-1/2 bg-sun-500 whitespace-nowrap text-brand-950">Popular</span>}
              <TrayArt level={t.level} />
              <p className="mt-3 text-[22px] font-semibold text-brand-700 md:text-[28px]">{t.size}</p>
              {fromPrice[i] != null && <p className="text-sm text-neutral-500">from <span className="font-semibold text-neutral-900">{formatGBP(fromPrice[i]!)}</span></p>}
              <p className="mt-2 hidden text-sm text-neutral-500 md:block">{t.blurb}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* Price explorer */}
      <section id="trays" className="scroll-mt-28 bg-neutral-50 py-12 md:py-16">
        <div className="container-page">
          <h2 className="section-title">Tray prices</h2>
          <p className="section-sub mb-6">Switch sizes, filter, and add trays straight to your order.</p>
          <TrayPriceExplorer categories={categories} />
        </div>
      </section>

      {/* How it works */}
      <section className="container-page py-12 md:py-16">
        <h2 className="section-title">How it works</h2>
        <ol className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map(([title, body], i) => (
            <li key={title} className="flex gap-4">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-sun-500 font-semibold text-brand-950">{i + 1}</span>
              <div>
                <h3 className="font-semibold text-neutral-900">{title}</h3>
                <p className="mt-1 text-sm text-neutral-500">{body}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      {/* CTA */}
      <section className="container-page pb-12 md:pb-16">
        <div className="flex flex-col gap-6 rounded-2xl bg-brand-900 p-8 text-white md:flex-row md:items-center md:justify-between md:p-12">
          <div>
            <h2 className="text-[26px] leading-tight font-semibold md:text-[32px]">Planning something big?</h2>
            <p className="mt-2 text-brand-50/85">Tell us your date and guest numbers and we&apos;ll plan the trays.</p>
          </div>
          {waHref && <a href={waHref} target="_blank" rel="noopener" className="btn-wa shrink-0"><WhatsAppIcon /> Get a quote on WhatsApp</a>}
        </div>
      </section>
    </>
  );
}
