import "server-only";
import { z } from "zod";
import type postgres from "postgres";
import { getDb } from "./db";
import type { RewardOffer } from "./rewards";

const configSchema = z.object({
  enabled: z.boolean(),
  thresholdPence: z.number().int().positive().max(2147483647),
  variantId: z.number().int().positive().max(2147483647),
});

export type RewardConfig = z.infer<typeof configSchema>;

export async function getRewardConfig(tx?: postgres.TransactionSql): Promise<RewardConfig | null> {
  const sql = tx ?? await getDb();
  const [row] = await sql<{ value: string }[]>`SELECT value FROM settings WHERE key = 'reward' ${tx ? sql`FOR SHARE` : sql``}`;
  if (!row) return null;
  return configSchema.parse(JSON.parse(row.value));
}

export async function getRewardOffer(tx?: postgres.TransactionSql): Promise<RewardOffer | null> {
  const config = await getRewardConfig(tx);
  if (!config?.enabled) return null;
  const sql = tx ?? await getDb();
  const [item] = await sql<Omit<RewardOffer, "thresholdPence">[]>`
    SELECT v.id AS "variantId", d.id AS "dishId", v.label AS "variantLabel", d.name AS "dishName", d.image_url AS "imageUrl"
    FROM variants v JOIN dishes d ON d.id = v.dish_id
    WHERE v.id = ${config.variantId} AND v.is_active = 1 AND d.is_available = 1
    ${tx ? sql`FOR SHARE OF v, d` : sql``}`;
  return item ? { ...item, thresholdPence: config.thresholdPence } : null;
}
