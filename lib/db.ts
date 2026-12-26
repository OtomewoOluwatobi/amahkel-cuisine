import postgres from "postgres";
import { SEED_EXTRAS, SEED_MENU, SINGLE_LABEL, TRAY_LABELS } from "./seed-data";

export type Sql = postgres.Sql;
type Tx = postgres.TransactionSql;

const SCHEMA = `
CREATE TABLE IF NOT EXISTS categories (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  description TEXT NOT NULL DEFAULT '',
  sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS dishes (
  id SERIAL PRIMARY KEY,
  category_id INTEGER NOT NULL REFERENCES categories(id) ON DELETE RESTRICT,
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  image_url TEXT,
  is_available INTEGER NOT NULL DEFAULT 1,
  is_featured INTEGER NOT NULL DEFAULT 0,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT to_char(now() at time zone 'utc', 'YYYY-MM-DD HH24:MI:SS'),
  updated_at TEXT NOT NULL DEFAULT to_char(now() at time zone 'utc', 'YYYY-MM-DD HH24:MI:SS')
);
CREATE INDEX IF NOT EXISTS idx_dishes_category ON dishes(category_id);

CREATE TABLE IF NOT EXISTS variants (
  id SERIAL PRIMARY KEY,
  dish_id INTEGER NOT NULL REFERENCES dishes(id) ON DELETE CASCADE,
  label TEXT NOT NULL,
  price_pence INTEGER NOT NULL CHECK (price_pence >= 0),
  is_active INTEGER NOT NULL DEFAULT 1,
  sort_order INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS idx_variants_dish ON variants(dish_id);

CREATE TABLE IF NOT EXISTS extras (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  price_pence INTEGER,
  is_available INTEGER NOT NULL DEFAULT 1,
  sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS orders (
  id SERIAL PRIMARY KEY,
  ref TEXT NOT NULL UNIQUE,
  view_token TEXT NOT NULL,
  customer_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  email TEXT NOT NULL,
  address_line1 TEXT NOT NULL,
  address_line2 TEXT NOT NULL DEFAULT '',
  city TEXT NOT NULL,
  postcode TEXT NOT NULL,
  delivery_zone TEXT NOT NULL,
  fulfilment TEXT NOT NULL CHECK (fulfilment IN ('delivery','pickup')),
  required_date TEXT NOT NULL,
  time_slot TEXT NOT NULL,
  notes TEXT NOT NULL DEFAULT '',
  subtotal_pence INTEGER NOT NULL,
  has_unpriced_extras INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'pending_payment',
  admin_note TEXT NOT NULL DEFAULT '',
  notify_status TEXT NOT NULL DEFAULT 'pending',
  notify_detail TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT to_char(now() at time zone 'utc', 'YYYY-MM-DD HH24:MI:SS'),
  updated_at TEXT NOT NULL DEFAULT to_char(now() at time zone 'utc', 'YYYY-MM-DD HH24:MI:SS')
);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);
CREATE INDEX IF NOT EXISTS idx_orders_created ON orders(created_at);
ALTER TABLE orders ADD COLUMN IF NOT EXISTS checkout_key_hash TEXT;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS checkout_payload_hash TEXT;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS checkout_token TEXT;
CREATE UNIQUE INDEX IF NOT EXISTS idx_orders_checkout_key ON orders(checkout_key_hash);

CREATE TABLE IF NOT EXISTS order_items (
  id SERIAL PRIMARY KEY,
  order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  dish_id INTEGER,
  variant_id INTEGER,
  dish_name TEXT NOT NULL,
  variant_label TEXT NOT NULL,
  unit_price_pence INTEGER NOT NULL,
  quantity INTEGER NOT NULL,
  line_total_pence INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_items_order ON order_items(order_id);
ALTER TABLE order_items ADD COLUMN IF NOT EXISTS is_reward INTEGER NOT NULL DEFAULT 0;

CREATE TABLE IF NOT EXISTS order_extras (
  id SERIAL PRIMARY KEY,
  order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  extra_id INTEGER,
  name TEXT NOT NULL,
  unit_price_pence INTEGER,
  quantity INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS order_events (
  id SERIAL PRIMARY KEY,
  order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  status TEXT NOT NULL,
  note TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT to_char(now() at time zone 'utc', 'YYYY-MM-DD HH24:MI:SS')
);

CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS rate_limit_buckets (
  bucket_key TEXT PRIMARY KEY,
  window_start TIMESTAMPTZ NOT NULL,
  count INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS rate_limit_buckets_window_idx ON rate_limit_buckets (window_start);

CREATE TABLE IF NOT EXISTS audit_log (
  id BIGSERIAL PRIMARY KEY,
  created_at TEXT NOT NULL DEFAULT to_char(now() at time zone 'utc', 'YYYY-MM-DD HH24:MI:SS'),
  method TEXT NOT NULL,
  action TEXT NOT NULL,
  actor TEXT NOT NULL,
  entity TEXT NOT NULL DEFAULT '',
  entity_id TEXT NOT NULL DEFAULT '',
  summary TEXT NOT NULL DEFAULT '',
  details TEXT NOT NULL DEFAULT '{}',
  ip TEXT NOT NULL DEFAULT '',
  country TEXT NOT NULL DEFAULT '',
  region TEXT NOT NULL DEFAULT '',
  city TEXT NOT NULL DEFAULT '',
  os TEXT NOT NULL DEFAULT '',
  browser TEXT NOT NULL DEFAULT '',
  device TEXT NOT NULL DEFAULT '',
  user_agent TEXT NOT NULL DEFAULT '',
  path TEXT NOT NULL DEFAULT ''
);
CREATE INDEX IF NOT EXISTS audit_log_created_idx ON audit_log (id DESC);

CREATE TABLE IF NOT EXISTS page_views (
  id BIGSERIAL PRIMARY KEY,
  created_at TEXT NOT NULL DEFAULT to_char(now() at time zone 'utc', 'YYYY-MM-DD HH24:MI:SS'),
  path TEXT NOT NULL,
  visitor TEXT NOT NULL,
  referrer TEXT NOT NULL DEFAULT '',
  country TEXT NOT NULL DEFAULT '',
  city TEXT NOT NULL DEFAULT '',
  os TEXT NOT NULL DEFAULT '',
  browser TEXT NOT NULL DEFAULT '',
  device TEXT NOT NULL DEFAULT ''
);
CREATE INDEX IF NOT EXISTS page_views_created_idx ON page_views (created_at);

CREATE TABLE IF NOT EXISTS uploads (
  name TEXT PRIMARY KEY,
  mime TEXT NOT NULL,
  data BYTEA NOT NULL
);
`;

async function seed(tx: Tx) {
  const pence = (p: number) => Math.round(p * 100);
  for (const [ci, cat] of SEED_MENU.entries()) {
    const [{ id: catId }] = await tx`
      INSERT INTO categories (name, slug, description, sort_order) VALUES (${cat.name}, ${cat.slug}, ${cat.description}, ${ci}) RETURNING id`;
    for (const [di, d] of cat.dishes.entries()) {
      const [{ id: dishId }] = await tx`
        INSERT INTO dishes (category_id, name, description, is_featured, sort_order)
        VALUES (${catId}, ${d.name}, ${d.description}, ${d.featured ? 1 : 0}, ${di}) RETURNING id`;
      let vi = 0;
      if (d.single !== undefined) {
        await tx`INSERT INTO variants (dish_id, label, price_pence, sort_order) VALUES (${dishId}, ${SINGLE_LABEL}, ${pence(d.single)}, ${vi++})`;
      }
      for (const [ti, price] of (d.trays ?? []).entries()) {
        await tx`INSERT INTO variants (dish_id, label, price_pence, sort_order) VALUES (${dishId}, ${TRAY_LABELS[ti]}, ${pence(price)}, ${vi++})`;
      }
    }
  }
  for (const [i, name] of SEED_EXTRAS.entries()) {
    await tx`INSERT INTO extras (name, price_pence, sort_order) VALUES (${name}, NULL, ${i})`;
  }
}

const SEED_PRICE_MIGRATION_KEY = "seed_menu_price_list_2026-12-24_v2";

async function reconcileSeedMenu(tx: Tx) {
  const [migration] = await tx<{ value: string }[]>`
    SELECT value FROM settings WHERE key = ${SEED_PRICE_MIGRATION_KEY}`;
  if (migration?.value === "1") return;

  const pence = (p: number) => Math.round(p * 100);
  for (const [ci, cat] of SEED_MENU.entries()) {
    let [category] = await tx<{ id: number }[]>`
      SELECT id FROM categories WHERE slug = ${cat.slug} LIMIT 1`;
    if (!category) {
      [category] = await tx<{ id: number }[]>`
        INSERT INTO categories (name, slug, description, sort_order)
        VALUES (${cat.name}, ${cat.slug}, ${cat.description}, ${ci}) RETURNING id`;
    }

    for (const [di, d] of cat.dishes.entries()) {
      let [dish] = await tx<{ id: number }[]>`
        SELECT id FROM dishes WHERE category_id = ${category.id} AND name = ${d.name} LIMIT 1`;
      if (!dish) {
        [dish] = await tx<{ id: number }[]>`
          INSERT INTO dishes (category_id, name, description, is_featured, sort_order)
          VALUES (${category.id}, ${d.name}, ${d.description}, ${d.featured ? 1 : 0}, ${di}) RETURNING id`;
      }

      let vi = 0;
      if (d.single !== undefined) {
        const [variant] = await tx<{ id: number }[]>`
          SELECT id FROM variants WHERE dish_id = ${dish.id} AND label = ${SINGLE_LABEL} LIMIT 1`;
        if (variant) {
          await tx`UPDATE variants SET price_pence = ${pence(d.single)}, is_active = 1, sort_order = ${vi} WHERE id = ${variant.id}`;
        } else {
          await tx`INSERT INTO variants (dish_id, label, price_pence, is_active, sort_order) VALUES (${dish.id}, ${SINGLE_LABEL}, ${pence(d.single)}, 1, ${vi})`;
        }
        vi++;
      }
      await tx`UPDATE variants SET is_active = 0 WHERE dish_id = ${dish.id} AND label = '3L tray'`;
      for (const [ti, price] of (d.trays ?? []).entries()) {
        const label = TRAY_LABELS[ti];
        const [variant] = await tx<{ id: number }[]>`
          SELECT id FROM variants WHERE dish_id = ${dish.id} AND label = ${label} LIMIT 1`;
        if (variant) {
          await tx`UPDATE variants SET price_pence = ${pence(price)}, is_active = 1, sort_order = ${vi} WHERE id = ${variant.id}`;
        } else {
          await tx`INSERT INTO variants (dish_id, label, price_pence, is_active, sort_order) VALUES (${dish.id}, ${label}, ${pence(price)}, 1, ${vi})`;
        }
        vi++;
      }
    }
  }

  await tx`
    INSERT INTO settings (key, value) VALUES (${SEED_PRICE_MIGRATION_KEY}, '1')
    ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value`;
}

async function ensureSchema(sql: Sql) {
  // The advisory lock stops concurrent cold starts from creating the schema or seeding twice.
  await sql.begin(async (tx) => {
    await tx`SELECT pg_advisory_xact_lock(727401)`;
    await tx.unsafe(SCHEMA);
    const [{ n }] = await tx`SELECT COUNT(*)::int AS n FROM categories`;
    if (n === 0) {
      await seed(tx);
    } else {
      await reconcileSeedMenu(tx);
    }
  });
}

async function open(): Promise<Sql> {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set. Add your Postgres connection string to the environment.");
  const sql = postgres(url, {
    // One connection per serverless instance; pooled hosts (e.g. Neon/pgbouncer) also need unnamed statements.
    max: process.env.VERCEL ? 1 : 10,
    prepare: false,
    // Supabase's pooler mishandles pipelined queries (hangs/garbled results), so send one at a time.
    max_pipeline: 1,
    idle_timeout: 20,
    onnotice: () => {},
  });
  await ensureSchema(sql);
  return sql;
}

const g = globalThis as unknown as { __amahkelDb?: Promise<Sql>; __amahkelDbSchema?: string };

/** Shared Postgres client. The schema is created and the menu seeded on first use. */
export function getDb(): Promise<Sql> {
  if (!g.__amahkelDb || g.__amahkelDbSchema !== SCHEMA) {
    const previous = g.__amahkelDb;
    g.__amahkelDbSchema = SCHEMA;
    const pending = (previous ? previous.then(async (sql) => {
      await ensureSchema(sql);
      return sql;
    }) : open()).catch((err) => {
      if (g.__amahkelDb === pending) {
        g.__amahkelDb = undefined;
        g.__amahkelDbSchema = undefined;
      }
      throw err;
    });
    g.__amahkelDb = pending;
  }
  return g.__amahkelDb;
}

