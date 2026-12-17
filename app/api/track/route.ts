import { NextResponse, type NextRequest } from "next/server";
import { normalisePath, recordView } from "@/lib/analytics";
import { consumeRateLimit } from "@/lib/rate-limit";
import { getClientIp, isSameSiteMutation } from "@/lib/request-security";

const decode = (v: string | null) => {
  try { return v ? decodeURIComponent(v) : ""; } catch { return v ?? ""; }
};

export async function POST(req: NextRequest) {
  if (!isSameSiteMutation(req)) return NextResponse.json({ error: "Cross-site requests aren't allowed." }, { status: 403 });

  const ip = getClientIp(req.headers);
  let limited: boolean;
  try {
    limited = await consumeRateLimit("analytics", ip, 90, 60_000);
  } catch (err) {
    console.error("[track] rate limit unavailable", err);
    return NextResponse.json({ error: "Analytics are temporarily unavailable." }, { status: 503 });
  }
  if (limited) return new NextResponse(null, { status: 429 });

  let body: { path?: unknown; referrer?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
  if (!body || typeof body !== "object" || typeof body.path !== "string" || !normalisePath(body.path)) {
    return NextResponse.json({ error: "Invalid page path." }, { status: 400 });
  }
  try {
    await recordView({
      path: body.path,
      referrer: typeof body.referrer === "string" ? body.referrer.slice(0, 300) : "",
      ip,
      ua: req.headers.get("user-agent") ?? "",
      country: decode(req.headers.get("x-vercel-ip-country")),
      city: decode(req.headers.get("x-vercel-ip-city")),
      ownHost: req.nextUrl.hostname,
    });
  } catch (err) {
    console.error("[track] failed", err);
    return NextResponse.json({ error: "Could not record this page view." }, { status: 500 });
  }
  return new NextResponse(null, { status: 204 });
}
