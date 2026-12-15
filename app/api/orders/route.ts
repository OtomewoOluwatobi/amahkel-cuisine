import { NextResponse, type NextRequest } from "next/server";
import { checkoutSchema } from "@/lib/validation";
import { createOrder, getOrderById, OrderError } from "@/lib/queries";
import { audit } from "@/lib/audit";
import { notifyAdminOfOrder } from "@/lib/whatsapp";

// Light per-IP throttle: 10 orders per hour.
const hits = new Map<string, number[]>();
function throttled(ip: string) {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < 3600_000);
  recent.push(now);
  hits.set(ip, recent);
  return recent.length > 10;
}

export async function POST(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "local";
  if (throttled(ip)) {
    await audit({ method: "POST", action: "order_throttled", actor: "anonymous", entity: "order", summary: "Order blocked: too many requests" });
    return NextResponse.json({ error: "Too many orders from this connection. Please message us on WhatsApp." }, { status: 429 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  // Honeypot: bots fill the hidden "company" field. Pretend success without saving.
  if (body && typeof body === "object" && (body as { company?: string }).company) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const parsed = checkoutSchema.safeParse(body);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = String(issue.path[0] ?? "form");
      if (!fieldErrors[key]) fieldErrors[key] = issue.message;
    }
    return NextResponse.json({ error: "Please check the highlighted fields.", fieldErrors }, { status: 422 });
  }

  try {
    const { id, ref, token } = await createOrder(parsed.data);
    const order = (await getOrderById(id))!;
    await notifyAdminOfOrder(order); // never throws; result is stored on the order
    await audit({ method: "POST", action: "order_create", actor: "customer", entity: "order", entityId: id, summary: `New order ${ref} from ${order.customer_name}`, data: { ref, subtotal_pence: order.subtotal_pence, items: order.items.length, postcode: order.postcode } });
    return NextResponse.json({ ref, token }, { status: 201 });
  } catch (err) {
    if (err instanceof OrderError) return NextResponse.json({ error: err.message }, { status: 409 });
    console.error("[orders] create failed", err);
    return NextResponse.json({ error: "We couldn't place your order. Please try again or message us on WhatsApp." }, { status: 500 });
  }
}
