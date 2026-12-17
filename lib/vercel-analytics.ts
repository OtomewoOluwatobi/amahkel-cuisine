import type { BeforeSendEvent } from "@vercel/analytics/next";
import { ADMIN_HOST } from "./domains";

export function filterAnalyticsEvent(event: BeforeSendEvent): BeforeSendEvent | null {
  const url = new URL(event.url);
  if (url.hostname === ADMIN_HOST || url.pathname === "/admin" || url.pathname.startsWith("/admin/") ||
      url.pathname === "/order" || url.pathname.startsWith("/order/")) return null;
  url.search = "";
  url.hash = "";
  return { ...event, url: url.toString() };
}
