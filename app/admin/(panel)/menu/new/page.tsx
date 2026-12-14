import type { Metadata } from "next";
import Link from "next/link";
import { DishForm } from "@/components/admin/DishForm";
import { getCategories } from "@/lib/queries";

export const metadata: Metadata = { title: "Add dish" };

export default async function NewDish() {
  return (
    <>
      <Link href="/admin/menu" className="text-sm font-semibold text-brand-700 hover:underline">← Menu</Link>
      <h1 className="mt-3 text-2xl font-semibold text-brand-900">Add a dish</h1>
      <DishForm categories={await getCategories()} />
    </>
  );
}
