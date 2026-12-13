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
  return (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "");
}

export function bankDetails() {
  const name = process.env.BANK_ACCOUNT_NAME?.trim();
  const sortCode = process.env.BANK_SORT_CODE?.trim();
  const account = process.env.BANK_ACCOUNT_NUMBER?.trim();
  if (!name || !sortCode || !account) return null;
  return { name, sortCode, account };
}
