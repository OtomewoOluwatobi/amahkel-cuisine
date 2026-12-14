import type { Metadata } from "next";
import { deleteExtra, saveExtra } from "@/app/admin/actions";
import { ConfirmButton } from "@/components/admin/ConfirmButton";
import { SubmitButton } from "@/components/admin/SubmitButton";
import { getExtras } from "@/lib/queries";

export const metadata: Metadata = { title: "Extras" };

export default async function ExtrasPage() {
  const extras = await getExtras();
  return (
    <>
      <h1 className="text-2xl font-semibold text-brand-900">Extras</h1>
      <p className="mt-1 text-sm text-neutral-500">Add-ons customers can pick at checkout. Leave the price empty to show “price on request” and agree it on WhatsApp.</p>
      <ul className="mt-6 space-y-3">
        {extras.map((e) => (
          <li key={e.id} className="card p-4">
            <form action={saveExtra} className="flex flex-wrap items-center gap-3">
              <input type="hidden" name="id" value={e.id} />
              <input name="name" defaultValue={e.name} className="input min-w-40 flex-1" aria-label="Name" required />
              <div className="relative w-32">
                <span className="absolute top-1/2 left-3 -translate-y-1/2 text-neutral-400">£</span>
                <input name="price" defaultValue={e.price_pence === null ? "" : (e.price_pence / 100).toFixed(2)} placeholder="On request" inputMode="decimal" className="input pl-7" aria-label="Price" />
              </div>
              <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="is_available" defaultChecked={!!e.is_available} className="accent-brand-700" /> Available</label>
              <SubmitButton className="btn-outline py-2">Save</SubmitButton>
            </form>
            <form action={deleteExtra} className="mt-2 text-right">
              <input type="hidden" name="id" value={e.id} />
              <ConfirmButton message={`Delete ${e.name}?`} className="text-xs text-neutral-500 hover:text-chili-600">Delete</ConfirmButton>
            </form>
          </li>
        ))}
      </ul>
      <form action={saveExtra} className="card mt-6 flex flex-wrap items-end gap-3 p-4">
        <div className="min-w-40 flex-1"><label className="label" htmlFor="newname">New extra</label><input id="newname" name="name" required className="input" placeholder="e.g. Fried plantain" /></div>
        <div className="w-32"><label className="label" htmlFor="newprice">Price</label><input id="newprice" name="price" inputMode="decimal" className="input" placeholder="On request" /></div>
        <input type="hidden" name="is_available" value="on" />
        <SubmitButton className="btn-primary">Add extra</SubmitButton>
      </form>
    </>
  );
}
