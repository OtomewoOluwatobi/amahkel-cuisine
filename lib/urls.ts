export function siteUrl() {
  return (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "");
}

export function adminUrl() {
  const url = new URL(siteUrl());
  url.hostname = `manage.${url.hostname}`;
  return url.origin;
}
