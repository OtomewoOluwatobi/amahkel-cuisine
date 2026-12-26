import { NextResponse, type NextRequest } from "next/server";
import { checkoutSchema } from "@/lib/validation";
import { createOrder, getOrderById, OrderError } from "@/lib/queries";
import { audit } from "@/lib/audit";
import { notifyAdminOfOrder } from "@/lib/whatsapp";
import { consumeRateLimit, releaseRateLimit } from "@/lib/rate-limit";
import { getClientIp, isSameSiteMutation } from "@/lib/request-security";
import { CHECKOUT_KEY_PATTERN } from "@/lib/order-view";

const HOUR = 3600_000;
const MAX_ATTEMPTS = 60;
const MAX_ORDERS = 10;

async function rejectIfLimited(scope: string, ip: string, limit: number) {
  try {
    if (!(await consumeRateLimit(scope, ip, limit, HOUR))) return null;
  } catch (err) {
    console.error("[orders] rate limit unavailable", err);
    return NextResponse.json({ error: "Orders are temporarily unavailable. Please try again shortly." }, { status: 503 });
  }
  try {
    await audit({ method: "POST", action: "order_throttled", actor: "anonymous", entity: "order", summary: "Order blocked: too many requests" });
  } catch (err) {
    console.error("[orders] throttle audit failed", err);
  }
  return NextResponse.json({ error: "Too many orders from this connection. Please message us on WhatsApp." }, { status: 429 });
}

/** Rejected and repeated submissions don't place an order, so they don't use up the order limit. */
async function releaseOrder(ip: string) {
  try {
    await releaseRateLimit("orders", ip, HOUR);
  } catch (err) {
    console.error("[orders] rate limit release failed", err);
  }
}

export async function POST(req: NextRequest) {
  if (!isSameSiteMutation(req)) {
    return NextResponse.json({ error: "Cross-site requests aren't allowed." }, { status: 403 });
  }

  const ip = getClientIp(req.headers);
  // A generous cap on all submissions; the stricter limit below only counts orders that are placed.
  const tooManyAttempts = await rejectIfLimited("order-attempts", ip, MAX_ATTEMPTS);
  if (tooManyAttempts) return tooManyAttempts;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  // Honeypot: bots fill the hidden "company" field. Return a fake order without saving.
  if (body && typeof body === "object" && "company" in body && body.company) {
    return NextResponse.json({ ref: "AMK-222222", token: "0".repeat(32) }, { status: 201 });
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

  const checkoutKey = req.headers.get("idempotency-key") ?? "";
  if (!CHECKOUT_KEY_PATTERN.test(checkoutKey)) {
    return NextResponse.json({ error: "Please reload checkout and try again." }, { status: 400 });
  }

  const tooManyOrders = await rejectIfLimited("orders", ip, MAX_ORDERS);
  if (tooManyOrders) return tooManyOrders;

  let result: Awaited<ReturnType<typeof createOrder>>;
  try {
    result = await createOrder(parsed.data, checkoutKey);
  } catch (err) {
    if (err instanceof OrderError) {
      await releaseOrder(ip);
      return NextResponse.json({ error: err.message }, { status: 409 });
    }
    console.error("[orders] create failed", err);
    return NextResponse.json({ error: "We couldn't confirm whether your order was placed. Retry with the same details or contact us before placing another order." }, { status: 500 });
  }

  if (!result.created) await releaseOrder(ip);
  if (result.created) {
    try {
      const order = await getOrderById(result.id);
      if (!order) throw new Error("Saved order could not be loaded");
      try {
        await notifyAdminOfOrder(order);
      } catch (err) {
        console.error("[orders] notification failed", err);
      }
      try {
        await audit({ method: "POST", action: "order_create", actor: "customer", entity: "order", entityId: result.id, summary: `New order ${result.ref} from ${order.customer_name}`, data: { ref: result.ref, subtotal_pence: order.subtotal_pence, items: order.items.length, postcode: order.postcode } });
      } catch (err) {
        console.error("[orders] creation audit failed", err);
      }
    } catch (err) {
      console.error("[orders] post-creation processing failed", err);
    }
  }
  return NextResponse.json({ ref: result.ref, token: result.token }, { status: result.created ? 201 : 200 });
}
