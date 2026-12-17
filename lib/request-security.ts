import { PUBLIC_HOST, PUBLIC_URL } from "./domains";

function configuredSiteUrl() {
  return process.env.NEXT_PUBLIC_SITE_URL
    || (process.env.NODE_ENV === "production" ? PUBLIC_URL : "http://localhost:3000");
}

export function getClientIp(headers: Pick<Headers, "get">) {
  return headers.get("x-real-ip")?.trim()
    || headers.get("x-forwarded-for")?.split(",")[0]?.trim()
    || "unknown";
}

export function isSameSiteMutation(request: { headers: Pick<Headers, "get"> }) {
  const fetchSite = request.headers.get("sec-fetch-site");
  if (fetchSite && fetchSite !== "same-origin" && fetchSite !== "none") return false;

  const origin = request.headers.get("origin");
  if (!origin) return true;

  const allowedOrigins = new Set([
    configuredSiteUrl(),
    PUBLIC_URL,
    `https://www.${PUBLIC_HOST}`,
  ].map((url) => new URL(url).origin));
  return allowedOrigins.has(origin);
}
