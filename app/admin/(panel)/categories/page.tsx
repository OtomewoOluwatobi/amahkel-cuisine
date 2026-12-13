import type { Metadata } from "next";
import { deleteCategory, saveCategory } from "@/app/admin/actions";
import { SubmitButton } from "@/components/admin/SubmitButton";
import { db } from "@/lib/db";
import { getCategories } from "@/lib/queries";

export const metadata: Metadata = { title: "Categories" };

export default function CategoriesPage() {
  const cats = getCategories();
  const counts = new Map((db.prepare("SELECT category_id, COUNT(*) n FROM dishes GROUP BY category_id").all() as { category_id: number; n: number }[]).map((r) => [r.category_id, r.n]));
  return (
    <>
      <h1 className="text-2xl font-semibold text-brand-900">Categories</h1>
      <p className="mt-1 text-sm text-neutral-500">Sections of the menu. Lower position numbers show first. A category can be deleted once it has no dishes.</p>
      <ul className="mt-6 space-y-3">
        {cats.map((c) => (
          <li key={c.id} className="card p-4">
            <form action={saveCategory} className="grid gap-3 sm:grid-cols-[1fr_2fr_90px_auto] sm:items-center">
              <input type="hidden" name="id" value={c.id} />
              <input name="name" defaultValue={c.name} required className="input" aria-label="Name" />
              <input name="description" defaultValue={c.description} className="input" aria-label="Description" placeholder="Short description" />
              <input name="sort_order" type="number" defaultValue={c.sort_order} className="input" aria-label="Position" />
              <SubmitButton className="btn-outline py-2">Save</SubmitButton>
            </form>
            <div className="mt-2 flex justify-between text-xs text-neutral-500">
              <span>{counts.get(c.id) ?? 0} dishes</span>
              {!counts.get(c.id) && (
                <form action={deleteCategory}><input type="hidden" name="id" value={c.id} /><button className="hover:text-chili-600">Delete</button></form>
              )}
            </div>
          </li>
        ))}
      </ul>
      <form action={saveCategory} className="card mt-6 grid gap-3 p-4 sm:grid-cols-[1fr_2fr_90px_auto] sm:items-end">
        <div><label className="label" htmlFor="cn">New category</label><input id="cn" name="name" required className="input" /></div>
        <div><label className="label" htmlFor="cd">Description</label><input id="cd" name="description" className="input" /></div>
        <div><label className="label" htmlFor="cs">Position</label><input id="cs" name="sort_order" type="number" defaultValue={cats.length} className="input" /></div>
        <SubmitButton className="btn-primary">Add</SubmitButton>
      </form>
    </>
  );
}
