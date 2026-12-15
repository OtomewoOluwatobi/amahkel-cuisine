import "server-only";
import { getDb } from "./db";

export async function getSettings(keys: string[]): Promise<Record<string, string>> {
  const sql = await getDb();
  const rows = await sql<{ key: string; value: string }[]>`SELECT key, value FROM settings WHERE key IN ${sql(keys)}`;
  return Object.fromEntries(rows.map((r) => [r.key, r.value]));
}

export async function getSetting(key: string) {
  return (await getSettings([key]))[key] || "";
}

export async function setSettings(values: Record<string, string>) {
  const sql = await getDb();
  await sql.begin(async (tx) => {
    for (const [key, value] of Object.entries(values)) {
      await tx`INSERT INTO settings (key, value) VALUES (${key}, ${value}) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value`;
    }
  });
}
