import "server-only";
import crypto from "node:crypto";
import { getDb } from "./db";
import { isLeicesterPostcode, normalisePostcode, normaliseUkMobile } from "./validation";
import type { z } from "zod";
import type { checkoutSchema } from "./validation";
import { getRewardOffer } from "./rewards-server";
import { rewardKey, rewardRemaining } from "./rewards";
import { ORDER_REF_ALPHABET } from "./order-view";

export type Category = { id: number; name: string; slug: string; description: string; sort_order: number };
export type Variant = { id: number; dish_id: number; label: string; price_pence: number; is_active: number; sort_order: number };
export type Dish = {
  id: number;
  category_id: number;
  name: string;
  description: string;
  image_url: string | null;
  is_available: number;
  is_featured: number;
  sort_order: number;
};
export type DishWithVariants = Dish & { variants: Variant[]; category_name?: string };
export type Extra = { id: number; name: string; price_pence: number | null; is_available: number; sort_order: number };

export type Order = {
  id: number;
  ref: string;
  view_token: string;
  customer_name: string;
  phone: string;
  email: string;
  address_line1: string;
  address_line2: string;
  city: string;
  postcode: string;
  delivery_zone: string;
  fulfilment: "delivery" | "pickup";
  required_date: string;
  time_slot: string;
  notes: string;
  subtotal_pence: number;
  has_unpriced_extras: number;
  status: string;
  admin_note: string;
  notify_status: string;
  notify_detail: string;
  created_at: string;
  updated_at: string;
};
export type OrderItem = {
  id: number;
  dish_name: string;
  variant_label: string;
  unit_price_pence: number;
  quantity: number;
  line_total_pence: number;
  is_reward: number;
};
export type OrderExtra = { id: number; name: string; unit_price_pence: number | null; quantity: number };
export type OrderEvent = { id: number; status: string; note: string; created_at: string };
export type FullOrder = Order & { items: OrderItem[]; extras: OrderExtra[]; events: OrderEvent[] };

// ───────────────────────── Menu ─────────────────────────

export async function getCategories(): Promise<Category[]> {
  const sql = await getDb();
  return sql<Category[]>`SELECT * FROM categories ORDER BY sort_order, id`;
}

async function attachVariants(dishes: Dish[], activeOnly: boolean): Promise<DishWithVariants[]> {
  if (dishes.length === 0) return [];
  const sql = await getDb();
  const ids = dishes.map((d) => d.id);
  const rows = await sql<Variant[]>`
    SELECT * FROM variants WHERE dish_id IN ${sql(ids)} ${activeOnly ? sql`AND is_active = 1` : sql``} ORDER BY sort_order, id`;
  const byDish = new Map<number, Variant[]>();
  for (const v of rows) byDish.set(v.dish_id, [...(byDish.get(v.dish_id) ?? []), v]);
  return dishes.map((d) => ({ ...d, variants: byDish.get(d.id) ?? [] }));
}

/** Public menu: available dishes with at least one active variant, grouped by category. */
export async function getPublicMenu() {
  const sql = await getDb();
  const [categories, dishes] = await Promise.all([
    getCategories(),
    sql<Dish[]>`SELECT * FROM dishes WHERE is_available = 1 ORDER BY sort_order, id`,
  ]);
  const withVariants = (await attachVariants(dishes, true)).filter((d) => d.variants.length > 0);
  return categories
    .map((c) => ({ ...c, dishes: withVariants.filter((d) => d.category_id === c.id) }))
    .filter((c) => c.dishes.length > 0);
}

export async function getFeaturedDishes(limit = 8) {
  const sql = await getDb();
  const dishes = await sql<Dish[]>`
    SELECT * FROM dishes WHERE is_available = 1 AND is_featured = 1 ORDER BY sort_order, id LIMIT ${limit}`;
  return (await attachVariants(dishes, true)).filter((d) => d.variants.length > 0);
}

export async function getAllDishesAdmin() {
  const sql = await getDb();
  const dishes = await sql<(Dish & { category_name: string })[]>`
    SELECT d.*, c.name AS category_name FROM dishes d JOIN categories c ON c.id = d.category_id
    ORDER BY c.sort_order, c.id, d.sort_order, d.id`;
  return attachVariants(dishes, false);
}

export async function getDish(id: number): Promise<DishWithVariants | null> {
  const sql = await getDb();
  const [dish] = await sql<Dish[]>`SELECT * FROM dishes WHERE id = ${id}`;
  if (!dish) return null;
  return (await attachVariants([dish], false))[0];
}

export async function getExtras(availableOnly = false): Promise<Extra[]> {
  const sql = await getDb();
  return sql<Extra[]>`SELECT * FROM extras ${availableOnly ? sql`WHERE is_available = 1` : sql``} ORDER BY sort_order, id`;
}

type CatalogRow = { variantId: number; label: string; pricePence: number; dishId: number; dishName: string; imageUrl: string | null };

/** Catalogue map used by the client cart to re-price and drop unavailable lines. */
export async function getCatalog(): Promise<Record<number, CatalogRow>> {
  const sql = await getDb();
  const rows = await sql<CatalogRow[]>`
    SELECT v.id AS "variantId", v.label, v.price_pence AS "pricePence", d.id AS "dishId", d.name AS "dishName", d.image_url AS "imageUrl"
    FROM variants v JOIN dishes d ON d.id = v.dish_id
    WHERE v.is_active = 1 AND d.is_available = 1`;
  return Object.fromEntries(rows.map((r) => [r.variantId, r]));
}
export type Catalog = Record<number, CatalogRow>;

// ───────────────────────── Orders ─────────────────────────

function makeRef() {
  const bytes = crypto.randomBytes(6);
  let s = "";
  for (const b of bytes) s += ORDER_REF_ALPHABET[b % ORDER_REF_ALPHABET.length];
  return `AMK-${s}`;
}

export class OrderError extends Error {}

type CheckoutData = z.output<typeof checkoutSchema>;

export async function createOrder(input: CheckoutData, checkoutKey: string) {
  const sql = await getDb();
  const keyHash = crypto.createHash("sha256").update(checkoutKey).digest("hex");
  const payloadHash = crypto.createHash("sha256").update(JSON.stringify(input)).digest("hex");

  return sql.begin(async (tx) => {
    await tx`SELECT pg_advisory_xact_lock(hashtext(${keyHash}))`;
    const [existing] = await tx<{ id: number; ref: string; checkout_token: string | null; checkout_payload_hash: string }[]>`
      SELECT id, ref, checkout_token, checkout_payload_hash FROM orders WHERE checkout_key_hash = ${keyHash}`;
    if (existing) {
      if (existing.checkout_payload_hash !== payloadHash) {
        throw new OrderError("An earlier submission may have placed your order. Please contact us before submitting different details.");
      }
      if (!existing.checkout_token) {
        throw new OrderError("This order was already submitted. Please check your confirmation page or contact us.");
      }
      return { id: existing.id, ref: existing.ref, token: existing.checkout_token, created: false };
    }

    const variantIds = input.items.map((i) => i.variantId);
    const rows = await tx<{ id: number; label: string; price_pence: number; dish_id: number; dish_name: string }[]>`
      SELECT v.id, v.label, v.price_pence, d.id AS dish_id, d.name AS dish_name
      FROM variants v JOIN dishes d ON d.id = v.dish_id
      WHERE v.is_active = 1 AND d.is_available = 1 AND v.id IN ${tx(variantIds)}`;
    const byId = new Map(rows.map((r) => [r.id, r]));

    // Merge duplicate lines
    const qty = new Map<number, number>();
    for (const i of input.items) qty.set(i.variantId, Math.min(50, (qty.get(i.variantId) ?? 0) + i.quantity));

    const lines = [...qty.entries()].map(([variantId, quantity]) => {
      const v = byId.get(variantId);
      if (!v) throw new OrderError("Some items in your cart are no longer available. Please review your cart.");
      return { ...v, quantity, line: v.price_pence * quantity };
    });

    const extrasAvail = new Map((await tx<Extra[]>`SELECT * FROM extras WHERE is_available = 1 ORDER BY sort_order, id`).map((e) => [e.id, e]));
    const extraLines = input.extras.map((e) => {
      const x = extrasAvail.get(e.extraId);
      if (!x) throw new OrderError("One of the extras you picked is no longer available.");
      return { ...x, quantity: e.quantity };
    });

    const subtotal =
      lines.reduce((s, l) => s + l.line, 0) +
      extraLines.reduce((s, e) => s + (e.price_pence ?? 0) * e.quantity, 0);
    const hasUnpriced = extraLines.some((e) => e.price_pence === null);
    const postcode = normalisePostcode(input.postcode);
    const phone = normaliseUkMobile(input.phone)!;
    const token = crypto.randomBytes(16).toString("hex");

    await tx`SELECT pg_advisory_xact_lock_shared(727402)`;
    const reward = await getRewardOffer(tx);
    if (input.rewardKey !== rewardKey(reward) || input.expectedSubtotal !== subtotal) {
      throw new OrderError("Your order prices or the gift offer have changed. Please refresh checkout and review your order.");
    }
    let ref = makeRef();
    while ((await tx`SELECT 1 FROM orders WHERE ref = ${ref}`).length > 0) ref = makeRef();
    const [{ id }] = await tx<{ id: number }[]>`
      INSERT INTO orders (ref, view_token, checkout_key_hash, checkout_payload_hash, checkout_token, customer_name, phone, email, address_line1, address_line2, city, postcode,
        delivery_zone, fulfilment, required_date, time_slot, notes, subtotal_pence, has_unpriced_extras)
      VALUES (${ref}, ${token}, ${keyHash}, ${payloadHash}, ${token}, ${input.name}, ${phone}, ${input.email}, ${input.addressLine1}, ${input.addressLine2 ?? ""},
        ${input.city}, ${postcode}, ${isLeicesterPostcode(postcode) ? "leicester" : "uk"}, ${input.fulfilment},
        ${input.requiredDate}, ${input.timeSlot}, ${input.notes ?? ""}, ${subtotal}, ${hasUnpriced ? 1 : 0})
      RETURNING id`;
    for (const l of lines) {
      await tx`
        INSERT INTO order_items (order_id, dish_id, variant_id, dish_name, variant_label, unit_price_pence, quantity, line_total_pence)
        VALUES (${id}, ${l.dish_id}, ${l.id}, ${l.dish_name}, ${l.label}, ${l.price_pence}, ${l.quantity}, ${l.line})`;
    }
    if (reward && rewardRemaining(reward, subtotal) === 0) {
      await tx`
        INSERT INTO order_items (order_id, dish_id, variant_id, dish_name, variant_label, unit_price_pence, quantity, line_total_pence, is_reward)
        VALUES (${id}, ${reward.dishId}, ${reward.variantId}, ${reward.dishName}, ${reward.variantLabel}, 0, 1, 0, 1)`;
    }
    for (const e of extraLines) {
      await tx`INSERT INTO order_extras (order_id, extra_id, name, unit_price_pence, quantity) VALUES (${id}, ${e.id}, ${e.name}, ${e.price_pence}, ${e.quantity})`;
    }
    await tx`INSERT INTO order_events (order_id, status, note) VALUES (${id}, 'pending_payment', 'Order placed on website')`;
    return { id, ref, token, created: true };
  });
}

export async function getOrderById(id: number): Promise<FullOrder | null> {
  const sql = await getDb();
  const [order] = await sql<Order[]>`SELECT * FROM orders WHERE id = ${id}`;
  if (!order) return null;
  const [items, extras, events] = await Promise.all([
    sql<OrderItem[]>`SELECT * FROM order_items WHERE order_id = ${id} ORDER BY id`,
    sql<OrderExtra[]>`SELECT * FROM order_extras WHERE order_id = ${id} ORDER BY id`,
    sql<OrderEvent[]>`SELECT * FROM order_events WHERE order_id = ${id} ORDER BY id DESC`,
  ]);
  return { ...order, items, extras, events };
}

export async function getOrderByRefAndToken(ref: string, token: string): Promise<FullOrder | null> {
  const sql = await getDb();
  const [row] = await sql<{ id: number; view_token: string }[]>`SELECT id, view_token FROM orders WHERE ref = ${ref}`;
  if (!row || !token) return null;
  const a = Buffer.from(row.view_token);
  const b = Buffer.from(token);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  return getOrderById(row.id);
}

export async function exchangeOrderViewToken(ref: string, token: string): Promise<string | null> {
  const sql = await getDb();
  const [row] = await sql<{ id: number; view_token: string }[]>`SELECT id, view_token FROM orders WHERE ref = ${ref}`;
  if (!row) return null;
  const stored = Buffer.from(row.view_token);
  const provided = Buffer.from(token);
  if (stored.length !== provided.length || !crypto.timingSafeEqual(stored, provided)) return null;

  const replacement = crypto.randomBytes(16).toString("hex");
  const [updated] = await sql<{ id: number }[]>`
    UPDATE orders SET view_token = ${replacement}, checkout_token = NULL
    WHERE id = ${row.id} AND view_token = ${token}
    RETURNING id`;
  return updated ? replacement : null;
}

export async function listOrders(opts: { status?: string; q?: string; limit?: number; offset?: number }) {
  const sql = await getDb();
  const conds: ReturnType<typeof sql>[] = [];
  if (opts.status && opts.status !== "all") {
    if (opts.status === "active") conds.push(sql`status NOT IN ('completed','cancelled')`);
    else conds.push(sql`status = ${opts.status}`);
  }
  if (opts.q) {
    const like = `%${opts.q}%`;
    conds.push(sql`(ref ILIKE ${like} OR customer_name ILIKE ${like} OR phone ILIKE ${like} OR email ILIKE ${like} OR postcode ILIKE ${like})`);
  }
  const w = conds.length ? sql`WHERE ${conds.reduce((a, c) => sql`${a} AND ${c}`)}` : sql``;
  const [{ n: total }] = await sql<{ n: number }[]>`SELECT COUNT(*)::int AS n FROM orders ${w}`;
  const rows = await sql<(Order & { item_count: number })[]>`
    SELECT o.*, (SELECT COALESCE(SUM(quantity),0)::int FROM order_items WHERE order_id = o.id) AS item_count
    FROM orders o ${w} ORDER BY o.created_at DESC, o.id DESC LIMIT ${opts.limit ?? 25} OFFSET ${opts.offset ?? 0}`;
  return { total, rows };
}

export async function getDashboardStats() {
  const sql = await getDb();
  const utcNow = sql`(now() at time zone 'utc')`;
  const [counts] = await sql<{ awaitingPayment: number; active: number; today: number; revenue30: number; dishes: number }[]>`
    SELECT
      (SELECT COUNT(*)::int FROM orders WHERE status = 'pending_payment') AS "awaitingPayment",
      (SELECT COUNT(*)::int FROM orders WHERE status IN ('confirmed','preparing','ready','out_for_delivery')) AS active,
      (SELECT COUNT(*)::int FROM orders WHERE LEFT(created_at, 10) = to_char(${utcNow}, 'YYYY-MM-DD')) AS today,
      (SELECT COALESCE(SUM(subtotal_pence),0)::int FROM orders
         WHERE status NOT IN ('cancelled','pending_payment')
         AND created_at >= to_char(${utcNow} - interval '30 days', 'YYYY-MM-DD HH24:MI:SS')) AS revenue30,
      (SELECT COUNT(*)::int FROM dishes WHERE is_available = 1) AS dishes`;
  const upcoming = await sql<Order[]>`
    SELECT * FROM orders WHERE status NOT IN ('completed','cancelled') AND required_date >= to_char(${utcNow}, 'YYYY-MM-DD')
    ORDER BY required_date, time_slot LIMIT 8`;
  return { ...counts, upcoming };
}

export async function setNotifyStatus(orderId: number, status: string, detail: string) {
  const sql = await getDb();
  await sql`UPDATE orders SET notify_status = ${status}, notify_detail = ${detail.slice(0, 500)} WHERE id = ${orderId}`;
}

/** Number of dishes in each category, keyed by category id. */
export async function getDishCountsByCategory() {
  const sql = await getDb();
  const rows = await sql<{ category_id: number; n: number }[]>`SELECT category_id, COUNT(*)::int AS n FROM dishes GROUP BY category_id`;
  return new Map(rows.map((r) => [r.category_id, r.n]));
}

export async function countAwaitingPayment() {
  const sql = await getDb();
  const [{ n }] = await sql<{ n: number }[]>`SELECT COUNT(*)::int AS n FROM orders WHERE status = 'pending_payment'`;
  return n;
}
