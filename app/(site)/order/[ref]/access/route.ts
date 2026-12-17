import { NextResponse, type NextRequest } from "next/server";
import { exchangeOrderViewToken } from "@/lib/queries";
import { ORDER_REF_PATTERN, ORDER_TOKEN_PATTERN, orderViewCookieName } from "@/lib/order-view";

export async function GET(req: NextRequest, { params }: { params: Promise<{ ref: string }> }) {
  const { ref } = await params;
  const token = req.nextUrl.searchParams.get("t") ?? "";
  if (!ORDER_REF_PATTERN.test(ref) || !ORDER_TOKEN_PATTERN.test(token)) {
    return NextResponse.redirect(new URL(`/order/${encodeURIComponent(ref)}`, req.url), 303);
  }

  const cookieToken = await exchangeOrderViewToken(ref, token);
  if (!cookieToken) return NextResponse.redirect(new URL(`/order/${ref}`, req.url), 303);

  const response = NextResponse.redirect(
    new URL(`/order/${ref}${req.nextUrl.searchParams.get("new") === "1" ? "?new=1" : ""}`, req.url),
    303,
  );
  response.cookies.set(orderViewCookieName(ref), cookieToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: `/order/${ref}`,
    maxAge: 60 * 60 * 24 * 30,
  });
  return response;
}
