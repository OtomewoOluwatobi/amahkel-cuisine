import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, verifySessionValue } from "./lib/session";
import { ADMIN_HOST, ADMIN_URL, PUBLIC_HOST } from "./lib/domains";

export async function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const host = (req.headers.get("host") ?? "").split(":")[0].toLowerCase();
  const isAdminPath = pathname === "/admin" || pathname.startsWith("/admin/");
  const isAdminHome = host === ADMIN_HOST && pathname === "/";

  if ((host === PUBLIC_HOST || host === `www.${PUBLIC_HOST}`) && isAdminPath) {
    const url = new URL(pathname === "/admin" ? "/" : pathname, ADMIN_URL);
    url.search = req.nextUrl.search;
    return NextResponse.redirect(url);
  }
  if (host === ADMIN_HOST && pathname === "/admin") {
    const url = req.nextUrl.clone();
    url.pathname = "/";
    return NextResponse.redirect(url);
  }
  if (!isAdminPath && !isAdminHome) return NextResponse.next();
  if (pathname === "/admin/login") return NextResponse.next();
  const secret = process.env.ADMIN_SESSION_SECRET;
  const ok = secret ? await verifySessionValue(req.cookies.get(SESSION_COOKIE)?.value, secret) : false;
  if (!ok) {
    const url = req.nextUrl.clone();
    url.pathname = "/admin/login";
    url.search = pathname === "/admin" || isAdminHome ? "" : `?next=${encodeURIComponent(pathname + req.nextUrl.search)}`;
    return NextResponse.redirect(url);
  }
  if (isAdminHome) {
    const url = req.nextUrl.clone();
    url.pathname = "/admin";
    return NextResponse.rewrite(url);
  }
  return NextResponse.next();
}

export const config = { matcher: ["/", "/admin", "/admin/:path*"] };
