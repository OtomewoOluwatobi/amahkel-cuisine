import { getSetting, getSettings } from "./settings";
import { ADMIN_URL, PUBLIC_HOST, PUBLIC_URL } from "./domains";

export const SITE = {
  name: "Amahkel Cuisine",
  tagline: "love at first bite",
  location: "Leicester City, United Kingdom",
  whatsappDisplay: "+44 7312 159269",
  whatsappNumber: (process.env.ADMIN_WHATSAPP_NUMBER || "447312159269").replace(/\D/g, ""),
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

/** WhatsApp number (digits, with country code): saved setting first, then the env default. */
export async function whatsappNumber() {
  return (await getSetting("whatsapp_number")) || SITE.whatsappNumber;
}

export async function bankDetails() {
  const saved = await getSettings(["bank_name", "bank_sort_code", "bank_account"]);
  const name = saved.bank_name || process.env.BANK_ACCOUNT_NAME?.trim();
  const sortCode = saved.bank_sort_code || process.env.BANK_SORT_CODE?.trim();
  const account = saved.bank_account || process.env.BANK_ACCOUNT_NUMBER?.trim();
  if (!name || !sortCode || !account) return null;
  return { name, sortCode, account };
}
