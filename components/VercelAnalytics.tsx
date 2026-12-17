"use client";

import { Analytics } from "@vercel/analytics/next";
import { filterAnalyticsEvent } from "@/lib/vercel-analytics";

export function VercelAnalytics() {
  return <Analytics beforeSend={filterAnalyticsEvent} />;
}
