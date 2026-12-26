// Drops every table so the schema is re-created and the menu re-seeded from lib/seed-data.ts on next start.
// Asks for the database user and host first, because .env.local may point at the live database.
// Usage: node --env-file=.env.local scripts/reset-db.mjs
import { createInterface } from "node:readline/promises";
import postgres from "postgres";

const TABLES = [
  "uploads", "order_events", "order_extras", "order_items", "orders", "variants", "extras", "dishes", "categories",
  "settings", "audit_log", "page_views", "rate_limit_buckets",
];

if (!process.env.DATABASE_URL) {
  console.error("DATABASE_URL is not set.");
  process.exit(1);
}
if (!process.stdin.isTTY) {
  console.error("Run this in a terminal: it needs you to confirm which database to wipe.");
  process.exit(1);
}

const url = new URL(process.env.DATABASE_URL);
const database = decodeURIComponent(url.pathname.slice(1));
if (!database) {
  console.error("DATABASE_URL doesn't include a database name.");
  process.exit(1);
}

console.log(`This permanently deletes ALL data in "${database}" on ${url.hostname}:`);
console.log("orders, menu, photos, settings (including the saved admin password and bank details), audit log and visitor statistics.");
// Hosted databases often share a name such as "postgres", so confirm with the part that tells them apart.
const target = `${decodeURIComponent(url.username)}@${url.hostname}`;
const prompt = createInterface({ input: process.stdin, output: process.stdout });
const answer = await prompt.question(`Type ${target} to continue: `);
prompt.close();
if (answer.trim() !== target) {
  console.log("Cancelled. Nothing was deleted.");
  process.exit(1);
}

const sql = postgres(process.env.DATABASE_URL, { max: 1, prepare: false, onnotice: () => {} });
await sql.unsafe(`DROP TABLE IF EXISTS ${TABLES.join(", ")} CASCADE`);
await sql.end();
console.log("Dropped all tables. They will be re-created and re-seeded with the menu on next start.");
