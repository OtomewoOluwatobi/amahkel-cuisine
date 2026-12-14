import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { deleteDish } from "@/app/admin/actions";
import { ConfirmButton } from "@/components/admin/ConfirmButton";
import { DishForm } from "@/components/admin/DishForm";
import { getCategories, getDish } from "@/lib/queries";

export const metadata: Metadata = { title: "Edit dish" };

export default async function EditDish({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ saved?: string }> }) {
  const { id } = await params;
  const { saved } = await searchParams;
  const dish = await getDish(Number(id));
  if (!dish) notFound();
  return (
    <>
      <Link href="/admin/menu" className="text-sm font-semibold text-brand-700 hover:underline">← Menu</Link>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold text-brand-900">{dish.name}</h1>
        <form action={deleteDish}>
          <input type="hidden" name="id" value={dish.id} />
          <ConfirmButton message={`Delete “${dish.name}”? Past orders keep their details. To take it off the menu temporarily, untick “Available” instead.`} className="btn text-chili-600 hover:bg-red-50">
            Delete dish
          </ConfirmButton>
        </form>
      </div>
      {saved && <p className="mt-3 rounded-lg bg-brand-50 p-3 text-sm text-brand-800">✓ Dish created.</p>}
      <DishForm categories={await getCategories()} dish={dish} />
    </>
  );
}
