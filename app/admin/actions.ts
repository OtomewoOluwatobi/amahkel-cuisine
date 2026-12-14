"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { checkPassword, clearThrottle, endSession, loginThrottled, requireAdmin, startSession, adminConfigured } from "@/lib/auth";
import { getDish, getOrderById } from "@/lib/queries";
import { isOrderStatus } from "@/lib/orders-meta";
import { parsePounds } from "@/lib/money";
import { deleteImage, saveImage } from "@/lib/uploads";
import { notifyAdminOfOrder } from "@/lib/whatsapp";

/** Current UTC time in the "YYYY-MM-DD HH:MM:SS" format used by the created_at/updated_at columns. */
const now = () => new Date().toISOString().slice(0, 19).replace("T", " ");

export type ActionState = { error?: string; ok?: string } | undefined;

// ───────── Auth ─────────

export async function loginAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  if (!adminConfigured()) return { error: "Admin is not configured. Set ADMIN_PASSWORD and ADMIN_SESSION_SECRET (16+ chars) in your environment." };
  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0].trim() || "local";
  if (loginThrottled(ip)) return { error: "Too many attempts. Please wait 15 minutes and try again." };
  const password = String(formData.get("password") ?? "");
  if (!checkPassword(password)) return { error: "Incorrect password." };
  clearThrottle(ip);
  await startSession();
  const next = String(formData.get("next") ?? "");
  redirect(next.startsWith("/admin") && !next.startsWith("//") ? next : "/admin");
}

export async function logoutAction() {
  await endSession();
  redirect("/admin/login");
}

// ───────── Orders ─────────

export async function updateOrderStatus(formData: FormData) {
  await requireAdmin();
  const id = Number(formData.get("orderId"));
  const status = String(formData.get("status"));
  const note = String(formData.get("note") ?? "").trim().slice(0, 500);
  if (!id || !isOrderStatus(status)) return;
  const sql = await getDb();
  const [current] = await sql<{ status: string }[]>`SELECT status FROM orders WHERE id = ${id}`;
  if (!current) return;
  await sql.begin(async (tx) => {
    await tx`UPDATE orders SET status = ${status}, updated_at = ${now()} WHERE id = ${id}`;
    if (current.status !== status || note) await tx`INSERT INTO order_events (order_id, status, note) VALUES (${id}, ${status}, ${note})`;
  });
  revalidatePath("/admin", "layout");
}

export async function saveAdminNote(formData: FormData) {
  await requireAdmin();
  const id = Number(formData.get("orderId"));
  const note = String(formData.get("adminNote") ?? "").slice(0, 2000);
  const sql = await getDb();
  await sql`UPDATE orders SET admin_note = ${note}, updated_at = ${now()} WHERE id = ${id}`;
  revalidatePath(`/admin/orders/${id}`);
}

export async function resendNotification(formData: FormData) {
  await requireAdmin();
  const order = await getOrderById(Number(formData.get("orderId")));
  if (order) await notifyAdminOfOrder(order);
  revalidatePath(`/admin/orders/${order?.id}`);
}

export async function deleteOrder(formData: FormData) {
  await requireAdmin();
  const id = Number(formData.get("orderId"));
  const sql = await getDb();
  await sql`DELETE FROM orders WHERE id = ${id}`;
  revalidatePath("/admin", "layout");
  redirect("/admin/orders");
}

// ───────── Menu ─────────

const variantSchema = z.object({
  id: z.number().int().positive().optional(),
  label: z.string().trim().min(1, "Every size needs a label").max(40),
  price: z.string(),
  is_active: z.boolean().default(true),
});

const dishSchema = z.object({
  name: z.string().trim().min(2, "Name is required").max(80),
  description: z.string().trim().max(400).default(""),
  category_id: z.coerce.number().int().positive("Choose a category"),
  sort_order: z.coerce.number().int().min(0).max(9999).default(0),
  is_available: z.boolean(),
  is_featured: z.boolean(),
});

export async function saveDish(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireAdmin();
  const id = Number(formData.get("id")) || null;
  const parsed = dishSchema.safeParse({
    name: formData.get("name"),
    description: formData.get("description") ?? "",
    category_id: formData.get("category_id"),
    sort_order: formData.get("sort_order") || 0,
    is_available: formData.get("is_available") === "on",
    is_featured: formData.get("is_featured") === "on",
  });
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  let variants: z.infer<typeof variantSchema>[];
  try {
    variants = z.array(variantSchema).min(1, "Add at least one size and price").parse(JSON.parse(String(formData.get("variants") || "[]")));
  } catch (e) {
    return { error: e instanceof z.ZodError ? e.issues[0].message : "Invalid sizes" };
  }
  const priced: { id?: number; label: string; price_pence: number; is_active: boolean }[] = [];
  for (const v of variants) {
    const p = parsePounds(v.price);
    if (p === null) return { error: `Enter a valid price for “${v.label}” (e.g. 17 or 2.10)` };
    priced.push({ id: v.id, label: v.label, price_pence: p, is_active: v.is_active });
  }

  const sql = await getDb();
  const [category] = await sql`SELECT 1 FROM categories WHERE id = ${parsed.data.category_id}`;
  if (!category) return { error: "Choose a category" };

  const existing = id ? await getDish(id) : null;
  if (id && !existing) return { error: "Dish not found" };

  let imageUrl = existing?.image_url ?? null;
  const file = formData.get("image");
  try {
    if (file instanceof File && file.size > 0) {
      const newUrl = await saveImage(file);
      await deleteImage(imageUrl);
      imageUrl = newUrl;
    } else if (formData.get("remove_image") === "on") {
      await deleteImage(imageUrl);
      imageUrl = null;
    }
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Upload failed" };
  }

  const d = parsed.data;
  const dishId = await sql.begin(async (tx) => {
    let dishId = id;
    if (dishId) {
      await tx`
        UPDATE dishes SET name=${d.name}, description=${d.description}, category_id=${d.category_id}, sort_order=${d.sort_order},
          is_available=${d.is_available ? 1 : 0}, is_featured=${d.is_featured ? 1 : 0}, image_url=${imageUrl}, updated_at=${now()}
        WHERE id=${dishId}`;
    } else {
      [{ id: dishId }] = await tx<{ id: number }[]>`
        INSERT INTO dishes (name, description, category_id, sort_order, is_available, is_featured, image_url)
        VALUES (${d.name}, ${d.description}, ${d.category_id}, ${d.sort_order}, ${d.is_available ? 1 : 0}, ${d.is_featured ? 1 : 0}, ${imageUrl})
        RETURNING id`;
    }
    const keep = priced.filter((v) => v.id).map((v) => v.id!);
    const existingIds = (existing?.variants ?? []).map((v) => v.id);
    for (const vid of existingIds) if (!keep.includes(vid)) await tx`DELETE FROM variants WHERE id = ${vid} AND dish_id = ${dishId!}`;
    for (const [i, v] of priced.entries()) {
      if (v.id && existingIds.includes(v.id)) {
        await tx`UPDATE variants SET label=${v.label}, price_pence=${v.price_pence}, is_active=${v.is_active ? 1 : 0}, sort_order=${i} WHERE id=${v.id} AND dish_id=${dishId!}`;
      } else {
        await tx`INSERT INTO variants (dish_id, label, price_pence, is_active, sort_order) VALUES (${dishId!}, ${v.label}, ${v.price_pence}, ${v.is_active ? 1 : 0}, ${i})`;
      }
    }
    return dishId!;
  });

  revalidatePath("/", "layout");
  if (!id) redirect(`/admin/menu/${dishId}?saved=1`);
  return { ok: "Saved" };
}

export async function toggleDish(formData: FormData) {
  await requireAdmin();
  const id = Number(formData.get("id"));
  const field = formData.get("field") === "is_featured" ? "is_featured" : "is_available";
  const sql = await getDb();
  await sql`UPDATE dishes SET ${sql(field)} = 1 - ${sql(field)}, updated_at = ${now()} WHERE id = ${id}`;
  revalidatePath("/", "layout");
}

export async function deleteDish(formData: FormData) {
  await requireAdmin();
  const id = Number(formData.get("id"));
  const dish = await getDish(id);
  if (dish) {
    const sql = await getDb();
    await sql`DELETE FROM dishes WHERE id = ${id}`;
    await deleteImage(dish.image_url);
  }
  revalidatePath("/", "layout");
  redirect("/admin/menu");
}

/** Quick price editor on the menu list: fields named price_<variantId>. */
export async function bulkUpdatePrices(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireAdmin();
  const updates: [number, number][] = [];
  for (const [k, v] of formData.entries()) {
    if (!k.startsWith("price_")) continue;
    const p = parsePounds(String(v));
    if (p === null) return { error: `Invalid price “${v}”. Use numbers like 17 or 2.10.` };
    updates.push([Number(k.slice(6)), p]);
  }
  const sql = await getDb();
  let changed = 0;
  await sql.begin(async (tx) => {
    for (const [id, p] of updates) changed += (await tx`UPDATE variants SET price_pence = ${p} WHERE id = ${id} AND price_pence != ${p}`).count;
  });
  revalidatePath("/", "layout");
  return { ok: changed ? `Updated ${changed} price${changed === 1 ? "" : "s"}` : "No prices changed" };
}

// ───────── Extras ─────────

export async function saveExtra(formData: FormData) {
  await requireAdmin();
  const id = Number(formData.get("id")) || null;
  const name = String(formData.get("name") ?? "").trim().slice(0, 60);
  const priceRaw = String(formData.get("price") ?? "").trim();
  const price = priceRaw === "" ? null : parsePounds(priceRaw);
  const available = formData.get("is_available") === "on" ? 1 : 0;
  if (!name || (priceRaw !== "" && price === null)) return;
  const sql = await getDb();
  if (id) await sql`UPDATE extras SET name=${name}, price_pence=${price}, is_available=${available} WHERE id=${id}`;
  else await sql`INSERT INTO extras (name, price_pence, is_available, sort_order) VALUES (${name}, ${price}, ${available}, (SELECT COALESCE(MAX(sort_order),0)+1 FROM extras))`;
  revalidatePath("/", "layout");
}

export async function deleteExtra(formData: FormData) {
  await requireAdmin();
  const sql = await getDb();
  await sql`DELETE FROM extras WHERE id = ${Number(formData.get("id"))}`;
  revalidatePath("/", "layout");
}

// ───────── Categories ─────────

function slugify(s: string) {
  return s.toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "category";
}

export async function saveCategory(formData: FormData) {
  await requireAdmin();
  const id = Number(formData.get("id")) || null;
  const name = String(formData.get("name") ?? "").trim().slice(0, 60);
  const description = String(formData.get("description") ?? "").trim().slice(0, 200);
  const sort = Number(formData.get("sort_order")) || 0;
  if (!name) return;
  let slug = slugify(name);
  const sql = await getDb();
  const [clash] = await sql<{ id: number }[]>`SELECT id FROM categories WHERE slug = ${slug}`;
  if (clash && clash.id !== id) slug = `${slug}-${Date.now().toString(36)}`;
  if (id) await sql`UPDATE categories SET name=${name}, slug=${slug}, description=${description}, sort_order=${sort} WHERE id=${id}`;
  else await sql`INSERT INTO categories (name, slug, description, sort_order) VALUES (${name}, ${slug}, ${description}, ${sort})`;
  revalidatePath("/", "layout");
}

export async function deleteCategory(formData: FormData) {
  await requireAdmin();
  const id = Number(formData.get("id"));
  const sql = await getDb();
  const [{ n }] = await sql<{ n: number }[]>`SELECT COUNT(*)::int AS n FROM dishes WHERE category_id = ${id}`;
  if (n === 0) await sql`DELETE FROM categories WHERE id = ${id}`;
  revalidatePath("/", "layout");
}
