import { getSetting, getSettings } from "./settings";
import { ADMIN_URL, PUBLIC_HOST, PUBLIC_URL } from "./domains";

export const SITE = {
  name: "Amahkel Cuisine",
  tagline: "love at first bite",
  location: "Leicester City, United Kingdom",
  noticeHours: 48,
  extrasList: ["Pomo", "Smoked fish", "Dried fish", "Smoked turkey", "Smoked chicken"],
} as const;

export function siteUrl() {
  return (process.env.NEXT_PUBLIC_SITE_URL || (process.env.NODE_ENV === "production" ? PUBLIC_URL : "http://localhost:3000")).replace(/\/$/, "");
}

export function adminUrl() {
  const site = siteUrl();
  const host = new URL(site).hostname;
  return host === PUBLIC_HOST || host === `www.${PUBLIC_HOST}` ? ADMIN_URL : `${site}/admin`;
}

/** Public WhatsApp contact (digits, with country code): saved setting first, then the public env value. */
export async function whatsappNumber() {
  return (await getSetting("whatsapp_number")) || (process.env.PUBLIC_WHATSAPP_NUMBER || "").replace(/\D/g, "");
}

/** Admin notification destination: env value first, then the saved business contact. */
export async function adminWhatsAppNumber() {
  return (process.env.ADMIN_WHATSAPP_NUMBER || "").replace(/\D/g, "") || whatsappNumber();
}

export async function bankDetails() {
  const saved = await getSettings(["bank_name", "bank_sort_code", "bank_account"]);
  const name = saved.bank_name || process.env.BANK_ACCOUNT_NAME?.trim();
  const sortCode = saved.bank_sort_code || process.env.BANK_SORT_CODE?.trim();
  const account = saved.bank_account || process.env.BANK_ACCOUNT_NUMBER?.trim();
  if (!name || !sortCode || !account) return null;
  return { name, sortCode, account };
}
