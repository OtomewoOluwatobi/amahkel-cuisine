"use client";

import { useActionState } from "react";
import { bulkUpdatePrices } from "@/app/admin/actions";

export function PriceSaveBar({ formId }: { formId: string }) {
  const [state, action, pending] = useActionState(bulkUpdatePrices, undefined);
  return (
    <form id={formId} action={action} className="sticky top-0 z-10 mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-brand-900 px-4 py-3 text-white shadow-lg lg:top-4">
      <p className="text-sm">
        {state?.error ? <span className="font-semibold text-sun-400">{state.error}</span> : state?.ok ? <span className="text-brand-100">✓ {state.ok}</span> : "Changed some prices?"}
      </p>
      <button disabled={pending} className="btn-sun py-2">{pending ? "Saving…" : "Save prices"}</button>
    </form>
  );
}
