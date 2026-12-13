import "server-only";
import crypto from "node:crypto";
import { db } from "./db";
import { isLeicesterPostcode, normalisePostcode, normaliseUkMobile } from "./validation";
import type { z } from "zod";
import type { checkoutSchema } from "./validation";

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
};
export type OrderExtra = { id: number; name: string; unit_price_pence: number | null; quantity: number };
export type OrderEvent = { id: number; status: string; note: string; created_at: string };
export type FullOrder = Order & { items: OrderItem[]; extras: OrderExtra[]; events: OrderEvent[] };

// ───────────────────────── Menu ─────────────────────────

export function getCategories(): Category[] {
  return db.prepare("SELECT * FROM categories ORDER BY sort_order, id").all() as Category[];
}

function attachVariants(dishes: Dish[], activeOnly: boolean): DishWithVariants[] {
  if (dishes.length === 0) return [];
  const ids = dishes.map((d) => d.id);
  const rows = db
    .prepare(
      `SELECT * FROM variants WHERE dish_id IN (${ids.map(() => "?").join(",")}) ${activeOnly ? "AND is_active = 1" : ""} ORDER BY sort_order, id`,
    )
    .all(...ids) as Variant[];
  const byDish = new Map<number, Variant[]>();
  for (const v of rows) byDish.set(v.dish_id, [...(byDish.get(v.dish_id) ?? []), v]);
  return dishes.map((d) => ({ ...d, variants: byDish.get(d.id) ?? [] }));
}

/** Public menu: available dishes with at least one active variant, grouped by category. */
export function getPublicMenu() {
  const categories = getCategories();
  const dishes = db
    .prepare("SELECT * FROM dishes WHERE is_available = 1 ORDER BY sort_order, id")
    .all() as Dish[];
  const withVariants = attachVariants(dishes, true).filter((d) => d.variants.length > 0);
  return categories
    .map((c) => ({ ...c, dishes: withVariants.filter((d) => d.category_id === c.id) }))
    .filter((c) => c.dishes.length > 0);
}

export function getFeaturedDishes(limit = 8) {
  const dishes = db
    .prepare("SELECT * FROM dishes WHERE is_available = 1 AND is_featured = 1 ORDER BY sort_order, id LIMIT ?")
    .all(limit) as Dish[];
  return attachVariants(dishes, true).filter((d) => d.variants.length > 0);
}

export function getAllDishesAdmin() {
  const dishes = db
    .prepare(
      `SELECT d.*, c.name AS category_name FROM dishes d JOIN categories c ON c.id = d.category_id
       ORDER BY c.sort_order, c.id, d.sort_order, d.id`,
    )
    .all() as (Dish & { category_name: string })[];
  return attachVariants(dishes, false);
}

export function getDish(id: number): DishWithVariants | null {
  const dish = db.prepare("SELECT * FROM dishes WHERE id = ?").get(id) as Dish | undefined;
  if (!dish) return null;
  return attachVariants([dish], false)[0];
}

export function getExtras(availableOnly = false): Extra[] {
  return db
    .prepare(`SELECT * FROM extras ${availableOnly ? "WHERE is_available = 1" : ""} ORDER BY sort_order, id`)
    .all() as Extra[];
}

/** Catalogue map used by the client cart to re-price and drop unavailable lines. */
export function getCatalog() {
  const rows = db
    .prepare(
      `SELECT v.id AS variantId, v.label, v.price_pence AS pricePence, d.id AS dishId, d.name AS dishName, d.image_url AS imageUrl
       FROM variants v JOIN dishes d ON d.id = v.dish_id
       WHERE v.is_active = 1 AND d.is_available = 1`,
    )
    .all() as { variantId: number; label: string; pricePence: number; dishId: number; dishName: string; imageUrl: string | null }[];
  return Object.fromEntries(rows.map((r) => [r.variantId, r]));
}
export type Catalog = ReturnType<typeof getCatalog>;

// ───────────────────────── Orders ─────────────────────────

const REF_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
function makeRef() {
  const bytes = crypto.randomBytes(6);
  let s = "";
  for (const b of bytes) s += REF_ALPHABET[b % REF_ALPHABET.length];
  return `AMK-${s}`;
}

export class OrderError extends Error {}

type CheckoutData = z.output<typeof checkoutSchema>;

export function createOrder(input: CheckoutData) {
  const variantIds = input.items.map((i) => i.variantId);
  const rows = db
    .prepare(
      `SELECT v.id, v.label, v.price_pence, d.id AS dish_id, d.name AS dish_name
       FROM variants v JOIN dishes d ON d.id = v.dish_id
       WHERE v.is_active = 1 AND d.is_available = 1 AND v.id IN (${variantIds.map(() => "?").join(",")})`,
    )
    .all(...variantIds) as { id: number; label: string; price_pence: number; dish_id: number; dish_name: string }[];
  const byId = new Map(rows.map((r) => [r.id, r]));

  // Merge duplicate lines
  const qty = new Map<number, number>();
  for (const i of input.items) qty.set(i.variantId, Math.min(50, (qty.get(i.variantId) ?? 0) + i.quantity));

  const lines = [...qty.entries()].map(([variantId, quantity]) => {
    const v = byId.get(variantId);
    if (!v) throw new OrderError("Some items in your cart are no longer available. Please review your cart.");
    return { ...v, quantity, line: v.price_pence * quantity };
  });

  const extrasAvail = new Map(getExtras(true).map((e) => [e.id, e]));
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

  const insertOrder = db.prepare(`
    INSERT INTO orders (ref, view_token, customer_name, phone, email, address_line1, address_line2, city, postcode,
      delivery_zone, fulfilment, required_date, time_slot, notes, subtotal_pence, has_unpriced_extras)
    VALUES (@ref, @token, @name, @phone, @email, @a1, @a2, @city, @postcode, @zone, @fulfilment, @date, @slot, @notes, @subtotal, @unpriced)
  `);
  const insertItem = db.prepare(`
    INSERT INTO order_items (order_id, dish_id, variant_id, dish_name, variant_label, unit_price_pence, quantity, line_total_pence)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)`);
  const insertExtra = db.prepare(
    "INSERT INTO order_extras (order_id, extra_id, name, unit_price_pence, quantity) VALUES (?, ?, ?, ?, ?)",
  );
  const insertEvent = db.prepare("INSERT INTO order_events (order_id, status, note) VALUES (?, ?, ?)");

  const tx = db.transaction(() => {
    let ref = makeRef();
    while (db.prepare("SELECT 1 FROM orders WHERE ref = ?").get(ref)) ref = makeRef();
    const token = crypto.randomBytes(16).toString("hex");
    const id = insertOrder.run({
      ref,
      token,
      name: input.name,
      phone,
      email: input.email,
      a1: input.addressLine1,
      a2: input.addressLine2 ?? "",
      city: input.city,
      postcode,
      zone: isLeicesterPostcode(postcode) ? "leicester" : "uk",
      fulfilment: input.fulfilment,
      date: input.requiredDate,
      slot: input.timeSlot,
      notes: input.notes ?? "",
      subtotal,
      unpriced: hasUnpriced ? 1 : 0,
    }).lastInsertRowid as number;
    for (const l of lines) insertItem.run(id, l.dish_id, l.id, l.dish_name, l.label, l.price_pence, l.quantity, l.line);
    for (const e of extraLines) insertExtra.run(id, e.id, e.name, e.price_pence, e.quantity);
    insertEvent.run(id, "pending_payment", "Order placed on website");
    return { id, ref, token };
  });
  return tx();
}

export function getOrderById(id: number): FullOrder | null {
  const order = db.prepare("SELECT * FROM orders WHERE id = ?").get(id) as Order | undefined;
  if (!order) return null;
  return {
    ...order,
    items: db.prepare("SELECT * FROM order_items WHERE order_id = ? ORDER BY id").all(id) as OrderItem[],
    extras: db.prepare("SELECT * FROM order_extras WHERE order_id = ? ORDER BY id").all(id) as OrderExtra[],
    events: db.prepare("SELECT * FROM order_events WHERE order_id = ? ORDER BY id DESC").all(id) as OrderEvent[],
  };
}

export function getOrderByRefAndToken(ref: string, token: string): FullOrder | null {
  const row = db.prepare("SELECT id, view_token FROM orders WHERE ref = ?").get(ref) as
    | { id: number; view_token: string }
    | undefined;
  if (!row || !token) return null;
  const a = Buffer.from(row.view_token);
  const b = Buffer.from(token);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  return getOrderById(row.id);
}

export function listOrders(opts: { status?: string; q?: string; limit?: number; offset?: number }) {
  const where: string[] = [];
  const params: (string | number)[] = [];
  if (opts.status && opts.status !== "all") {
    if (opts.status === "active") where.push("status NOT IN ('completed','cancelled')");
    else {
      where.push("status = ?");
      params.push(opts.status);
    }
  }
  if (opts.q) {
    where.push("(ref LIKE ? OR customer_name LIKE ? OR phone LIKE ? OR email LIKE ? OR postcode LIKE ?)");
    const like = `%${opts.q}%`;
    params.push(like, like, like, like, like);
  }
  const w = where.length ? `WHERE ${where.join(" AND ")}` : "";
  const total = (db.prepare(`SELECT COUNT(*) AS n FROM orders ${w}`).get(...params) as { n: number }).n;
  const rows = db
    .prepare(
      `SELECT o.*, (SELECT COALESCE(SUM(quantity),0) FROM order_items WHERE order_id = o.id) AS item_count
       FROM orders o ${w} ORDER BY o.created_at DESC, o.id DESC LIMIT ? OFFSET ?`,
    )
    .all(...params, opts.limit ?? 25, opts.offset ?? 0) as (Order & { item_count: number })[];
  return { total, rows };
}

export function getDashboardStats() {
  const one = <T,>(sql: string, ...p: unknown[]) => db.prepare(sql).get(...p) as T;
  return {
    awaitingPayment: one<{ n: number }>("SELECT COUNT(*) n FROM orders WHERE status = 'pending_payment'").n,
    active: one<{ n: number }>("SELECT COUNT(*) n FROM orders WHERE status IN ('confirmed','preparing','ready','out_for_delivery')").n,
    today: one<{ n: number }>("SELECT COUNT(*) n FROM orders WHERE date(created_at) = date('now')").n,
    revenue30: one<{ s: number }>(
      "SELECT COALESCE(SUM(subtotal_pence),0) s FROM orders WHERE status NOT IN ('cancelled','pending_payment') AND created_at >= datetime('now','-30 days')",
    ).s,
    upcoming: db
      .prepare(
        `SELECT * FROM orders WHERE status NOT IN ('completed','cancelled') AND required_date >= date('now')
         ORDER BY required_date, time_slot LIMIT 8`,
      )
      .all() as Order[],
    dishes: one<{ n: number }>("SELECT COUNT(*) n FROM dishes WHERE is_available = 1").n,
  };
}

export function setNotifyStatus(orderId: number, status: string, detail: string) {
  db.prepare("UPDATE orders SET notify_status = ?, notify_detail = ? WHERE id = ?").run(status, detail.slice(0, 500), orderId);
}
