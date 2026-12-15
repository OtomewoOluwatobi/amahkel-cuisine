import { NextResponse, type NextRequest } from "next/server";
import { recordView } from "@/lib/analytics";

const hits = new Map<string, { n: number; at: number }>();
function limited(ip: string) {
  const now = Date.now();
  const h = hits.get(ip);
  if (!h || now - h.at > 60_000) {
    hits.set(ip, { n: 1, at: now });
    return false;
  }
  return ++h.n > 90;
}

const decode = (v: string | null) => {
  try { return v ? decodeURIComponent(v) : ""; } catch { return v ?? ""; }
};

export async function POST(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim() || req.headers.get("x-real-ip") || "local";
  if (limited(ip)) return new NextResponse(null, { status: 429 });
  try {
    const body = (await req.json()) as { path?: unknown; referrer?: unknown };
    await recordView({
      path: typeof body.path === "string" ? body.path : "",
      referrer: typeof body.referrer === "string" ? body.referrer.slice(0, 300) : "",
      ip,
      ua: req.headers.get("user-agent") ?? "",
      country: decode(req.headers.get("x-vercel-ip-country")),
      city: decode(req.headers.get("x-vercel-ip-city")),
      ownHost: req.nextUrl.hostname,
    });
  } catch (err) {
    console.error("[track] failed", err);
  }
  return new NextResponse(null, { status: 204 });
}
