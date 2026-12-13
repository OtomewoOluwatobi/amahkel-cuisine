import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth";
import { AdminNav } from "@/components/admin/AdminNav";
import { db } from "@/lib/db";

export const metadata: Metadata = { title: { default: "Admin", template: "%s · Admin" }, robots: { index: false } };

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  const { n } = db.prepare("SELECT COUNT(*) n FROM orders WHERE status = 'pending_payment'").get() as { n: number };
  return (
    <div className="min-h-dvh bg-neutral-50 lg:flex">
      <AdminNav pending={n} />
      <div className="min-w-0 flex-1">
        <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:py-10">{children}</div>
      </div>
    </div>
  );
}
