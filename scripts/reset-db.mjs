// Drops every table so the schema is re-created and the menu re-seeded from lib/seed-data.ts on next start.
// Usage: node --env-file=.env.local scripts/reset-db.mjs
import postgres from "postgres";

if (!process.env.DATABASE_URL) {
  console.error("DATABASE_URL is not set.");
  process.exit(1);
}
const sql = postgres(process.env.DATABASE_URL, { max: 1, prepare: false, onnotice: () => {} });
await sql.unsafe("DROP TABLE IF EXISTS uploads, order_events, order_extras, order_items, orders, variants, extras, dishes, categories CASCADE");
await sql.end();
console.log("Dropped all tables. They will be re-created and re-seeded with the menu on next start.");
