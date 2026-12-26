"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { checkPassword, hashPassword, endSession, requireAdmin, startSession, adminConfigured } from "@/lib/auth";
import { clearRateLimit, consumeRateLimit } from "@/lib/rate-limit";
import { getClientIp } from "@/lib/request-security";
import { getDish, getOrderById } from "@/lib/queries";
import { isOrderStatus } from "@/lib/orders-meta";
import { parsePounds } from "@/lib/money";
import { deleteImage, saveImage } from "@/lib/uploads";
import { audit } from "@/lib/audit";
import { getSetting, setSettings } from "@/lib/settings";
import { bankDetails, whatsappNumber } from "@/lib/site";
import { notifyAdminOfOrder } from "@/lib/whatsapp";
import { getRewardConfigs } from "@/lib/rewards-server";
import { saveRewardConfig, type RewardConfig } from "@/lib/rewards-config";
import { randomUUID } from "node:crypto";

/** Current UTC time in the "YYYY-MM-DD HH:MM:SS" format used by the created_at/updated_at columns. */
const now = () => new Date().toISOString().slice(0, 19).replace("T", " ");

export type ActionState = { error?: string; ok?: string } | undefined;

// ───────── Auth ─────────

export async function loginAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  if (!adminConfigured()) return { error: "Admin is not configured. Set ADMIN_PASSWORD and ADMIN_SESSION_SECRET (16+ chars) in your environment." };
  const ip = getClientIp(await headers());
  try {
    if (await consumeRateLimit("admin-login", ip, 8, 15 * 60_000)) return { error: "Too many attempts. Please wait 15 minutes and try again." };
  } catch (err) {
    console.error("[admin] login rate limit unavailable", err);
    return { error: "Sign-in is temporarily unavailable. Please try again shortly." };
  }
  const password = String(formData.get("password") ?? "");
  if (!(await checkPassword(password))) {
    await audit({ method: "POST", action: "login_failed", actor: "anonymous", entity: "session", summary: "Failed admin sign-in" });
    return { error: "Incorrect password." };
  }
  await clearRateLimit("admin-login", ip);
  await migrateEnvCredentials(password);
  await startSession();
  await audit({ method: "POST", action: "login", entity: "session", summary: "Admin signed in" });
  const next = String(formData.get("next") ?? "");
  redirect(next.startsWith("/admin") && !next.startsWith("//") ? next : "/admin");
}

/** First sign-in with the env password moves the admin credentials and contact details into the database. */
async function migrateEnvCredentials(password: string) {
  if (await getSetting("admin_password_hash")) return;
  const [wa, bank] = await Promise.all([whatsappNumber(), bankDetails()]);
  await setSettings({
    admin_password_hash: hashPassword(password),
    whatsapp_number: wa,
    bank_name: bank?.name ?? "",
    bank_sort_code: bank?.sortCode ?? "",
    bank_account: bank?.account ?? "",
  });
  await audit({ method: "PUT", action: "migrate_admin_credentials", entity: "settings", summary: "Admin password and contact details moved from environment to database" });
}

export async function logoutAction() {
  await audit({ method: "POST", action: "logout", entity: "session", summary: "Admin signed out" });
  await endSession();
  redirect("/admin/login");
}

// ───────── Settings ─────────

export async function changePasswordAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireAdmin();
  const ip = getClientIp(await headers());
  try {
    if (await consumeRateLimit("password-change", ip, 8, 15 * 60_000)) return { error: "Too many attempts. Please wait 15 minutes and try again." };
  } catch (err) {
    console.error("[admin] password change rate limit unavailable", err);
    return { error: "Password changes are temporarily unavailable. Please try again shortly." };
  }
  const current = String(formData.get("current") ?? "");
  const next = String(formData.get("next") ?? "");
  const confirm = String(formData.get("confirm") ?? "");
  if (!(await checkPassword(current))) {
    await audit({ method: "PUT", action: "password_change_failed", entity: "settings", summary: "Wrong current password" });
    return { error: "Current password is incorrect." };
  }
  if (next.length < 10) return { error: "New password must be at least 10 characters." };
  if (next === current) return { error: "New password must be different from the current one." };
  if (next !== confirm) return { error: "New passwords don't match." };
  await clearRateLimit("password-change", ip);
  await setSettings({ admin_password_hash: hashPassword(next) });
  await audit({ method: "PUT", action: "password_change", entity: "settings", summary: "Admin password changed" });
  await endSession();
  return { ok: "Password changed. All admin sessions have been signed out. Sign in again with your new password." };
}

export async function saveBusinessSettingsAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireAdmin();
  const whatsapp = String(formData.get("whatsapp") ?? "").replace(/\D/g, "");
  if (whatsapp && (whatsapp.length < 10 || whatsapp.length > 15)) return { error: "Enter the WhatsApp number with country code, e.g. 44 followed by the number." };
  const bankName = String(formData.get("bank_name") ?? "").trim();
  const sortCode = String(formData.get("bank_sort_code") ?? "").trim();
  const account = String(formData.get("bank_account") ?? "").replace(/\s/g, "");
  const anyBank = bankName || sortCode || account;
  if (anyBank && !(bankName && sortCode && account)) return { error: "Fill in all three bank fields, or clear them all." };
  if (sortCode && !/^\d{2}-?\d{2}-?\d{2}$/.test(sortCode)) return { error: "Sort code should look like 12-34-56." };
  if (account && !/^\d{6,10}$/.test(account)) return { error: "Account number should be 6–10 digits." };
  await audit({ method: "PUT", action: "settings_update", entity: "settings", summary: "Business details updated", data: { whatsapp, bankName, sortCode, accountLast4: account.slice(-4) } });
  await setSettings({ whatsapp_number: whatsapp, bank_name: bankName, bank_sort_code: sortCode, bank_account: account });
  revalidatePath("/", "layout");
  return { ok: "Settings saved." };
}

export async function saveRewardSettingsAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const enabled = formData.get("enabled") === "on";
  const thresholdPence = parsePounds(String(formData.get("threshold") ?? ""));
  const variantId = Number(formData.get("variantId"));
  if (!thresholdPence || !Number.isSafeInteger(thresholdPence) || thresholdPence > 2147483647) {
    return { error: "Enter a valid minimum spend greater than zero." };
  }
  if (!Number.isSafeInteger(variantId) || variantId <= 0 || variantId > 2147483647) {
    return { error: "Choose a gift from the menu." };
  }
  const sql = await getDb();
  const result = await sql.begin(async (tx) => {
    await tx`SELECT pg_advisory_xact_lock(727402)`;
    const rewards = await getRewardConfigs(tx);
    if (id && !rewards.some((reward) => reward.id === id)) return { error: "This gift offer no longer exists. Refresh and try again." };
    const [variant] = await tx<{ available: boolean }[]>`
      SELECT (v.is_active = 1 AND d.is_available = 1) AS available
      FROM variants v JOIN dishes d ON d.id = v.dish_id WHERE v.id = ${variantId}
      FOR SHARE OF v, d`;
    if (!variant) return { error: "Choose a menu size that exists." };
    if (enabled && !variant.available) return { error: "Choose an available dish and size before enabling this reward." };
    const config: RewardConfig = { id: id || randomUUID(), enabled, thresholdPence, variantId };
    const updated = saveRewardConfig(rewards, config);
    await tx`INSERT INTO settings (key, value) VALUES ('reward', ${JSON.stringify(updated)}) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value`;
    return { config };
  });
  if ("error" in result) return { error: result.error };
  await audit({ method: "PUT", action: "reward_settings_update", entity: "settings", summary: enabled ? "Order gift enabled or updated" : "Order gift saved", data: result.config });
  revalidatePath("/", "layout");
  return { ok: enabled ? "Gift offer saved and activated. Other offers are inactive." : "Gift offer saved." };
}

export async function manageRewardAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const operation = String(formData.get("operation") ?? "");
  if (!id || !["activate", "deactivate", "delete"].includes(operation)) return { error: "Invalid gift offer action." };
  const sql = await getDb();
  const result = await sql.begin(async (tx) => {
    await tx`SELECT pg_advisory_xact_lock(727402)`;
    const rewards = await getRewardConfigs(tx);
    const reward = rewards.find((item) => item.id === id);
    if (!reward) return { error: "This gift offer no longer exists. Refresh and try again." };
    if (operation === "activate") {
      const [variant] = await tx<{ available: boolean }[]>`
        SELECT (v.is_active = 1 AND d.is_available = 1) AS available
        FROM variants v JOIN dishes d ON d.id = v.dish_id WHERE v.id = ${reward.variantId}
        FOR SHARE OF v, d`;
      if (!variant?.available) return { error: "Choose an available dish and size before activating this offer." };
    }
    const updated = operation === "delete"
      ? rewards.filter((item) => item.id !== id)
      : saveRewardConfig(rewards, { ...reward, enabled: operation === "activate" });
    await tx`UPDATE settings SET value = ${JSON.stringify(updated)} WHERE key = 'reward'`;
    return { reward };
  });
  if ("error" in result) return { error: result.error };
  await audit({ method: operation === "delete" ? "DELETE" : "PUT", action: `reward_${operation}`, entity: "settings", entityId: id, summary: `Order gift ${operation}d`, data: result.reward });
  revalidatePath("/", "layout");
  return { ok: operation === "activate" ? "Offer activated. Other offers are inactive." : operation === "delete" ? "Offer deleted." : "Offer deactivated." };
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
  await audit({ method: "PUT", action: "order_status", entity: "order", entityId: id, summary: `Order status ${current.status} → ${status}`, data: { from: current.status, to: status, note } });
  revalidatePath("/admin", "layout");
}

export async function saveAdminNote(formData: FormData) {
  await requireAdmin();
  const id = Number(formData.get("orderId"));
  const note = String(formData.get("adminNote") ?? "").slice(0, 2000);
  const sql = await getDb();
  await sql`UPDATE orders SET admin_note = ${note}, updated_at = ${now()} WHERE id = ${id}`;
  await audit({ method: "PUT", action: "order_note", entity: "order", entityId: id, summary: "Admin note updated", data: { length: note.length } });
  revalidatePath(`/admin/orders/${id}`);
}

export async function resendNotification(formData: FormData) {
  await requireAdmin();
  const order = await getOrderById(Number(formData.get("orderId")));
  if (order) {
    const result = await notifyAdminOfOrder(order);
    await audit({ method: "POST", action: "order_notify", entity: "order", entityId: order.id, summary: "Order notification resent", data: { ok: result.ok } });
  }
  revalidatePath(`/admin/orders/${order?.id}`);
}

export async function deleteOrder(formData: FormData) {
  await requireAdmin();
  const id = Number(formData.get("orderId"));
  const sql = await getDb();
  const [gone] = await sql<{ ref: string; status: string; subtotal_pence: number; customer_name: string }[]>`SELECT ref, status, subtotal_pence, customer_name FROM orders WHERE id = ${id}`;
  await sql`DELETE FROM orders WHERE id = ${id}`;
  await audit({ method: "DELETE", action: "order_delete", entity: "order", entityId: id, summary: `Deleted order ${gone?.ref ?? id}`, data: { ...gone } });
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

  const oldImageUrl = existing?.image_url ?? null;
  let imageUrl = oldImageUrl;
  const file = formData.get("image");
  try {
    if (file instanceof File && file.size > 0) {
      imageUrl = await saveImage(file);
    } else if (formData.get("remove_image") === "on") {
      imageUrl = null;
    }
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Upload failed" };
  }

  const d = parsed.data;
  const saved = sql.begin(async (tx) => {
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
  let dishId: number;
  try {
    dishId = await saved;
  } catch (err) {
    // The dish still points at its old photo, so only the unused new upload is removed.
    if (imageUrl !== oldImageUrl) await deleteImage(imageUrl);
    throw err;
  }
  if (imageUrl !== oldImageUrl) await deleteImage(oldImageUrl);

  await audit({
    method: id ? "PUT" : "POST", action: id ? "dish_update" : "dish_create", entity: "dish", entityId: dishId,
    summary: `${id ? "Updated" : "Created"} dish “${d.name}”`,
    data: { before: existing && { name: existing.name, available: !!existing.is_available, featured: !!existing.is_featured, prices: existing.variants.map((v) => `${v.label}:${v.price_pence}`) },
      after: { name: d.name, category_id: d.category_id, available: d.is_available, featured: d.is_featured, prices: priced.map((v) => `${v.label}:${v.price_pence}`) } },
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
  const [row] = await sql<{ name: string; v: number }[]>`UPDATE dishes SET ${sql(field)} = 1 - ${sql(field)}, updated_at = ${now()} WHERE id = ${id} RETURNING name, ${sql(field)} AS v`;
  if (row) await audit({ method: "PUT", action: "dish_toggle", entity: "dish", entityId: id, summary: `${row.name}: ${field === "is_featured" ? "featured" : "on menu"} → ${row.v ? "yes" : "no"}`, data: { field, value: !!row.v } });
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
    await audit({ method: "DELETE", action: "dish_delete", entity: "dish", entityId: id, summary: `Deleted dish “${dish.name}”`, data: { name: dish.name, prices: dish.variants.map((v) => `${v.label}:${v.price_pence}`) } });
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
  const changes: { variant: number; from: number; to: number }[] = [];
  await sql.begin(async (tx) => {
    for (const [id, p] of updates) {
      const rows = await tx<{ old: number }[]>`
        UPDATE variants v SET price_pence = ${p} FROM (SELECT id, price_pence AS old FROM variants WHERE id = ${id}) o
        WHERE v.id = o.id AND v.price_pence != ${p} RETURNING o.old`;
      if (rows.length) { changed++; changes.push({ variant: id, from: rows[0].old, to: p }); }
    }
  });
  if (changed) await audit({ method: "PUT", action: "prices_bulk_update", entity: "variant", summary: `Updated ${changed} price${changed === 1 ? "" : "s"}`, data: { changes } });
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
  let extraId = id;
  if (id) await sql`UPDATE extras SET name=${name}, price_pence=${price}, is_available=${available} WHERE id=${id}`;
  else [{ id: extraId }] = await sql<{ id: number }[]>`INSERT INTO extras (name, price_pence, is_available, sort_order) VALUES (${name}, ${price}, ${available}, (SELECT COALESCE(MAX(sort_order),0)+1 FROM extras)) RETURNING id`;
  await audit({ method: id ? "PUT" : "POST", action: id ? "extra_update" : "extra_create", entity: "extra", entityId: extraId, summary: `${id ? "Updated" : "Created"} extra “${name}”`, data: { name, price_pence: price, available: !!available } });
  revalidatePath("/", "layout");
}

export async function deleteExtra(formData: FormData) {
  await requireAdmin();
  const sql = await getDb();
  const id = Number(formData.get("id"));
  const [gone] = await sql<{ name: string; price_pence: number | null }[]>`DELETE FROM extras WHERE id = ${id} RETURNING name, price_pence`;
  if (gone) await audit({ method: "DELETE", action: "extra_delete", entity: "extra", entityId: id, summary: `Deleted extra “${gone.name}”`, data: { ...gone } });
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
  let catId = id;
  if (id) await sql`UPDATE categories SET name=${name}, slug=${slug}, description=${description}, sort_order=${sort} WHERE id=${id}`;
  else [{ id: catId }] = await sql<{ id: number }[]>`INSERT INTO categories (name, slug, description, sort_order) VALUES (${name}, ${slug}, ${description}, ${sort}) RETURNING id`;
  await audit({ method: id ? "PUT" : "POST", action: id ? "category_update" : "category_create", entity: "category", entityId: catId, summary: `${id ? "Updated" : "Created"} category “${name}”`, data: { name, slug, sort_order: sort } });
  revalidatePath("/", "layout");
}

export async function deleteCategory(formData: FormData) {
  await requireAdmin();
  const id = Number(formData.get("id"));
  const sql = await getDb();
  const [{ n }] = await sql<{ n: number }[]>`SELECT COUNT(*)::int AS n FROM dishes WHERE category_id = ${id}`;
  if (n === 0) {
    const [gone] = await sql<{ name: string }[]>`DELETE FROM categories WHERE id = ${id} RETURNING name`;
    if (gone) await audit({ method: "DELETE", action: "category_delete", entity: "category", entityId: id, summary: `Deleted category “${gone.name}”`, data: { ...gone } });
  }
  revalidatePath("/", "layout");
}
