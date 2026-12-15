import type { Metadata } from "next";
import Link from "next/link";
import { MenuTable } from "@/components/admin/MenuTable";
import { PriceSaveBar } from "@/components/admin/PriceSaveBar";
import { getAllDishesAdmin, getCategories } from "@/lib/queries";

export const metadata: Metadata = { title: "Menu & prices" };

export default async function AdminMenu() {
  const [categories, dishes] = await Promise.all([getCategories(), getAllDishesAdmin()]);

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[28px] leading-tight font-semibold text-neutral-900">Menu &amp; prices</h1>
          <p className="text-sm text-neutral-500">Edit prices in the table, then press “Save prices”. Open a dish to change sizes, photo or details.</p>
        </div>
        <Link href="/admin/menu/new" className="btn-primary">+ Add dish</Link>
      </div>

      <PriceSaveBar formId="bulk-prices" />
      <MenuTable dishes={dishes} categories={categories.map((c) => ({ id: c.id, name: c.name }))} />
    </>
  );
}
