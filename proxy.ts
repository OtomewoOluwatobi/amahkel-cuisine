import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, verifySessionValue } from "./lib/session";
import { adminUrl } from "./lib/urls";

export async function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const admin = new URL(adminUrl());
  const isAdminHost = req.headers.get("host")?.toLowerCase() === admin.host.toLowerCase();

  if (pathname === "/") {
    if (!isAdminHost) return NextResponse.next();
    const url = new URL("/admin", admin);
    url.search = req.nextUrl.search;
    return NextResponse.redirect(url);
  }

  if (!isAdminHost) {
    const url = new URL(pathname, admin);
    url.search = req.nextUrl.search;
    return NextResponse.redirect(url);
  }

  if (pathname === "/admin/login") return NextResponse.next();
  const secret = process.env.ADMIN_SESSION_SECRET;
  const ok = secret ? await verifySessionValue(req.cookies.get(SESSION_COOKIE)?.value, secret) : false;
  if (!ok) {
    const url = new URL("/admin/login", admin);
    if (pathname !== "/admin" || req.nextUrl.search) {
      url.searchParams.set("next", `${pathname}${req.nextUrl.search}`);
    }
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = { matcher: ["/", "/admin/:path*"] };
