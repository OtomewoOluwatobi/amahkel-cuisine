import type { Metadata } from "next";
import { BusinessForm, PasswordForm } from "@/components/admin/SettingsForms";
import { getSettings } from "@/lib/settings";
import { bankDetails, whatsappNumber } from "@/lib/site";

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage() {
  const [saved, whatsapp, bank] = await Promise.all([getSettings(["admin_password_hash"]), whatsappNumber(), bankDetails()]);
  const usingEnvPassword = !saved.admin_password_hash;

  return (
    <>
      <h1 className="text-2xl font-semibold text-brand-900">Settings</h1>
      <p className="mt-1 text-sm text-neutral-500">Your admin sign-in and the contact details customers see.</p>

      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        <section className="card p-5 sm:p-6">
          <h2 className="text-lg font-semibold text-neutral-900">Password</h2>
          <p className="mt-1 mb-5 text-sm text-neutral-500">
            {usingEnvPassword ? "You're using the password set on the server. Changing it here replaces it." : "You're using a password saved from this page."}
          </p>
          <PasswordForm />
        </section>

        <section className="card p-5 sm:p-6">
          <h2 className="text-lg font-semibold text-neutral-900">Business details</h2>
          <p className="mt-1 mb-5 text-sm text-neutral-500">Used on order pages, WhatsApp links and order alerts.</p>
          <BusinessForm initial={{ whatsapp, bankName: bank?.name ?? "", sortCode: bank?.sortCode ?? "", account: bank?.account ?? "" }} />
        </section>

        <section className="card p-5 sm:p-6 xl:col-span-2">
          <h2 className="text-lg font-semibold text-neutral-900">Session</h2>
          <p className="mt-1 text-sm text-neutral-500">Admin sessions last 12 hours, then you'll be asked to sign in again. Use Sign out in the sidebar on shared devices.</p>
        </section>
      </div>
    </>
  );
}
