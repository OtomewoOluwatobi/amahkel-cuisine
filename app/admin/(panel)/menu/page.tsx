import type { Metadata } from "next";
import Link from "next/link";
import { toggleDish } from "@/app/admin/actions";
import { DishImage } from "@/components/DishImage";
import { PriceSaveBar } from "@/components/admin/PriceSaveBar";
import { getAllDishesAdmin, getCategories } from "@/lib/queries";

export const metadata: Metadata = { title: "Menu & prices" };

export default async function AdminMenu({ searchParams }: { searchParams: Promise<{ cat?: string }> }) {
  const { cat } = await searchParams;
  const categories = await getCategories();
  const all = await getAllDishesAdmin();
  const dishes = cat ? all.filter((d) => String(d.category_id) === cat) : all;

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-brand-900">Menu &amp; prices</h1>
          <p className="text-sm text-neutral-500">Edit prices right in the table, then press “Save prices”. Open a dish to change sizes, photo or details.</p>
        </div>
        <Link href="/admin/menu/new" className="btn-primary">+ Add dish</Link>
      </div>

      <nav className="-mx-1 mt-5 flex gap-1.5 overflow-x-auto px-1 pb-1">
        <Link href="/admin/menu" className={`shrink-0 rounded-full px-3.5 py-1.5 text-sm font-semibold ${!cat ? "bg-brand-700 text-white" : "bg-white ring-1 ring-neutral-200"}`}>All ({all.length})</Link>
        {categories.map((c) => (
          <Link key={c.id} href={`/admin/menu?cat=${c.id}`} className={`shrink-0 rounded-full px-3.5 py-1.5 text-sm font-semibold whitespace-nowrap ${cat === String(c.id) ? "bg-brand-700 text-white" : "bg-white ring-1 ring-neutral-200"}`}>
            {c.name} ({all.filter((d) => d.category_id === c.id).length})
          </Link>
        ))}
      </nav>

      <PriceSaveBar formId="bulk-prices" />

      <ul className="mt-4 space-y-3">
        {dishes.map((d) => (
          <li key={d.id} className={`card flex flex-col gap-4 p-4 sm:flex-row sm:items-center ${d.is_available ? "" : "opacity-60"}`}>
            <div className="flex min-w-0 flex-1 items-center gap-4">
              <div className="h-14 w-14 shrink-0 overflow-hidden rounded-xl"><DishImage src={d.image_url} name="" /></div>
              <div className="min-w-0">
                <Link href={`/admin/menu/${d.id}`} className="font-semibold text-brand-900 hover:underline">{d.name}</Link>
                <p className="text-xs text-neutral-500">{d.category_name}</p>
                <div className="mt-1 flex gap-1.5">
                  {!d.is_available && <span className="chip bg-neutral-200 text-neutral-700">Hidden</span>}
                  {d.is_featured ? <span className="chip bg-sun-100 text-brand-900">★ Featured</span> : null}
                </div>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              {d.variants.map((v) => (
                <label key={v.id} className={`flex items-center gap-1.5 rounded-xl border px-2 py-1 text-xs ${v.is_active ? "border-neutral-200" : "border-dashed border-neutral-300 text-neutral-400"}`}>
                  <span className="font-medium whitespace-nowrap">{v.label.replace(" portion", "")}</span>
                  <span className="text-neutral-400">£</span>
                  <input form="bulk-prices" name={`price_${v.id}`} defaultValue={(v.price_pence / 100).toFixed(2).replace(/\.00$/, "")} inputMode="decimal" className="w-16 rounded-md border border-neutral-200 px-1.5 py-1 text-sm focus:border-brand-500 focus:outline-none" aria-label={`${d.name} ${v.label} price`} />
                </label>
              ))}
            </div>
            <div className="flex shrink-0 gap-2">
              <form action={toggleDish}>
                <input type="hidden" name="id" value={d.id} /><input type="hidden" name="field" value="is_available" />
                <button className="btn-outline px-3 py-1.5 text-xs">{d.is_available ? "Hide" : "Show"}</button>
              </form>
              <form action={toggleDish}>
                <input type="hidden" name="id" value={d.id} /><input type="hidden" name="field" value="is_featured" />
                <button className="btn-ghost px-3 py-1.5 text-xs" title="Show on the home page">{d.is_featured ? "Unfeature" : "Feature"}</button>
              </form>
              <Link href={`/admin/menu/${d.id}`} className="btn-ghost px-3 py-1.5 text-xs">Edit</Link>
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
