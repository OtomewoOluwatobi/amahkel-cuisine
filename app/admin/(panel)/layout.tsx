import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth";
import { AdminNav } from "@/components/admin/AdminNav";
import { countAwaitingPayment } from "@/lib/queries";
import { headers } from "next/headers";
import { ADMIN_HOST, PUBLIC_URL } from "@/lib/domains";

export const metadata: Metadata = { title: { default: "Admin", template: "%s · Admin" }, robots: { index: false } };

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  const n = await countAwaitingPayment();
  const host = (await headers()).get("host")?.split(":")[0].toLowerCase();
  return (
    <div className="min-h-dvh bg-neutral-50 lg:flex">
      <AdminNav pending={n} siteHref={host === ADMIN_HOST ? PUBLIC_URL : "/"} />
      <div className="min-w-0 flex-1">
        <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-10 lg:py-10">{children}</div>
      </div>
    </div>
  );
}
