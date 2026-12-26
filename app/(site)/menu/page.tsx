import type { Metadata } from "next";
import { MenuBrowser } from "@/components/MenuBrowser";
import { MenuSizeGuide } from "@/components/MenuSizeGuide";
import { getExtras, getPublicMenu } from "@/lib/queries";
import { formatGBP } from "@/lib/money";

export const metadata: Metadata = { title: "Menu" };

export default async function MenuPage() {
  const menu = await getPublicMenu();
  const extras = await getExtras(true);
  const dishCount = menu.reduce((count, category) => count + category.dishes.length, 0);

  return (
    <>
      <section className="overflow-hidden bg-brand-900 text-white">
        <div className="container-page grid items-start gap-5 py-7 md:grid-cols-[1.05fr_.95fr] md:gap-12 md:py-10">
          <div className="relative z-10">
            <p className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-sm text-brand-100">
              <span className="h-2 w-2 rounded-full bg-sun-500" />
              Cooked fresh in Leicester
            </p>
            <h1 className="mt-4 max-w-xl text-[32px] leading-[1.06] font-semibold tracking-[-0.03em] md:text-[42px] xl:text-[48px]">
              Nigerian favourites, made for your table.
            </h1>
            <p className="mt-3 max-w-xl text-base leading-relaxed text-brand-50/80 md:text-lg">
              Find a dish for today or a spread to share. Order single portions or party trays in 1L, 2L, 4L, 6L, 12L and 24L sizes.
            </p>
            <p className="mt-4 text-sm text-brand-200">
              {dishCount} dishes to explore <span className="px-2 text-sun-500">·</span> Please order at least 48 hours ahead
            </p>
          </div>
          <details className="rounded-2xl border border-white/15 bg-white/5">
            <summary className="cursor-pointer px-5 py-4 text-sm font-semibold text-white">View portion and tray sizes</summary>
            <MenuSizeGuide />
          </details>
        </div>
      </section>
      <MenuBrowser
        categories={menu.map((c) => ({
          id: c.id,
          name: c.name,
          slug: c.slug,
          description: c.description,
          dishes: c.dishes.map((d) => ({
            id: d.id,
            name: d.name,
            description: d.description,
            image_url: d.image_url,
            variants: d.variants.map((v) => ({ id: v.id, label: v.label, price_pence: v.price_pence })),
          })),
        }))}
      />
      {extras.length > 0 && (
        <section className="container-page pt-12 pb-16">
          <div className="rounded-2xl border border-sun-500/40 bg-sun-100/60 p-6 md:p-8">
            <h2 className="text-xl font-semibold text-brand-900">Make it your own</h2>
            <p className="mt-1 text-sm text-neutral-700">Add any of these extras at checkout.</p>
            <ul className="mt-3 flex flex-wrap gap-2">
              {extras.map((e) => (
                <li key={e.id} className="rounded-full bg-white px-3 py-1.5 text-sm font-semibold text-brand-900 shadow-xs">
                  {e.name}
                  <span className="ml-1.5 font-normal text-neutral-500">{e.price_pence === null ? "price on request" : formatGBP(e.price_pence)}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}
    </>
  );
}
