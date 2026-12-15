"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

/** Privacy-friendly page view counter: no cookies, no personal data leaves the server. */
export function PageViewTracker() {
  const path = usePathname();
  useEffect(() => {
    if (path.startsWith("/admin")) return;
    let referrer = "";
    try {
      if (!sessionStorage.getItem("amahkel_seen")) {
        sessionStorage.setItem("amahkel_seen", "1");
        referrer = document.referrer;
      }
    } catch {}
    const body = JSON.stringify({ path, referrer });
    if (!navigator.sendBeacon?.("/api/track", new Blob([body], { type: "application/json" }))) {
      fetch("/api/track", { method: "POST", body, headers: { "content-type": "application/json" }, keepalive: true }).catch(() => {});
    }
  }, [path]);
  return null;
}
