import type { Metadata } from "next";
import { BusinessForm, PasswordForm, RewardForm } from "@/components/admin/SettingsForms";
import { getSettings } from "@/lib/settings";
import { bankDetails, whatsappNumber } from "@/lib/site";
import { getAllDishesAdmin } from "@/lib/queries";
import { getRewardConfig, getRewardOffer } from "@/lib/rewards-server";

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage() {
  const [saved, whatsapp, bank, reward, offer, dishes] = await Promise.all([
    getSettings(["admin_password_hash"]), whatsappNumber(), bankDetails(), getRewardConfig(), getRewardOffer(), getAllDishesAdmin(),
  ]);
  const usingEnvPassword = !saved.admin_password_hash;

  return (
    <>
      <h1 className="text-2xl font-semibold text-brand-900">Settings</h1>
      <p className="mt-1 text-sm text-neutral-500">Manage your customer gift offer, sign-in and business details.</p>

      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        <section className="card p-5 sm:p-6 xl:col-span-2">
          <h2 className="text-lg font-semibold text-neutral-900">Order gift</h2>
          <p className="mt-1 mb-5 text-sm text-neutral-500">Offer one free menu size per order when the food and priced extras subtotal reaches your minimum. Delivery and unpriced extras do not count.</p>
          {reward?.enabled && !offer && <p role="alert" className="mb-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-800">This gift is unavailable or has been removed. Customers cannot see or receive it until you choose an available menu size.</p>}
          <RewardForm initial={reward} dishes={dishes} />
        </section>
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
