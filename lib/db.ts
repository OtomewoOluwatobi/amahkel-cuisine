import Database from "better-sqlite3";
import fs from "node:fs";
import path from "node:path";
import { SEED_EXTRAS, SEED_MENU, SINGLE_LABEL, TRAY_LABELS } from "./seed-data";

const DB_PATH = path.resolve(/*turbopackIgnore: true*/ process.env.DATABASE_PATH || "./data/amahkel.db");

const SCHEMA = `
CREATE TABLE IF NOT EXISTS categories (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  description TEXT NOT NULL DEFAULT '',
  sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS dishes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  category_id INTEGER NOT NULL REFERENCES categories(id) ON DELETE RESTRICT,
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  image_url TEXT,
  is_available INTEGER NOT NULL DEFAULT 1,
  is_featured INTEGER NOT NULL DEFAULT 0,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_dishes_category ON dishes(category_id);

CREATE TABLE IF NOT EXISTS variants (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  dish_id INTEGER NOT NULL REFERENCES dishes(id) ON DELETE CASCADE,
  label TEXT NOT NULL,
  price_pence INTEGER NOT NULL CHECK (price_pence >= 0),
  is_active INTEGER NOT NULL DEFAULT 1,
  sort_order INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS idx_variants_dish ON variants(dish_id);

CREATE TABLE IF NOT EXISTS extras (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  price_pence INTEGER,
  is_available INTEGER NOT NULL DEFAULT 1,
  sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS orders (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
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
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);
CREATE INDEX IF NOT EXISTS idx_orders_created ON orders(created_at);

CREATE TABLE IF NOT EXISTS order_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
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

CREATE TABLE IF NOT EXISTS order_extras (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  extra_id INTEGER,
  name TEXT NOT NULL,
  unit_price_pence INTEGER,
  quantity INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS order_events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  status TEXT NOT NULL,
  note TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
`;

function seed(db: Database.Database) {
  const insCat = db.prepare("INSERT INTO categories (name, slug, description, sort_order) VALUES (?, ?, ?, ?)");
  const insDish = db.prepare(
    "INSERT INTO dishes (category_id, name, description, is_featured, sort_order) VALUES (?, ?, ?, ?, ?)",
  );
  const insVar = db.prepare("INSERT INTO variants (dish_id, label, price_pence, sort_order) VALUES (?, ?, ?, ?)");
  const insExtra = db.prepare("INSERT INTO extras (name, price_pence, sort_order) VALUES (?, NULL, ?)");
  const pence = (p: number) => Math.round(p * 100);

  db.transaction(() => {
    SEED_MENU.forEach((cat, ci) => {
      const catId = insCat.run(cat.name, cat.slug, cat.description, ci).lastInsertRowid as number;
      cat.dishes.forEach((d, di) => {
        const dishId = insDish.run(catId, d.name, d.description, d.featured ? 1 : 0, di).lastInsertRowid as number;
        let vi = 0;
        if (d.single !== undefined) insVar.run(dishId, SINGLE_LABEL, pence(d.single), vi++);
        d.trays?.forEach((price, ti) => insVar.run(dishId, TRAY_LABELS[ti], pence(price), vi++));
      });
    });
    SEED_EXTRAS.forEach((name, i) => insExtra.run(name, i));
  })();
}

function open() {
  fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
  const db = new Database(DB_PATH);
  db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON");
  db.pragma("busy_timeout = 5000");
  db.exec(SCHEMA);
  const { n } = db.prepare("SELECT COUNT(*) AS n FROM categories").get() as { n: number };
  if (n === 0) seed(db);
  return db;
}

const g = globalThis as unknown as { __amahkelDb?: Database.Database };
export const db: Database.Database = g.__amahkelDb ?? (g.__amahkelDb = open());
