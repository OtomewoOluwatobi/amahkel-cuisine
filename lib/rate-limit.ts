import "server-only";
import crypto from "node:crypto";
import { getDb } from "./db";

function bucketKey(scope: string, identifier: string) {
  return crypto.createHash("sha256").update(`${scope}:${identifier}`).digest("hex");
}

export async function consumeRateLimit(scope: string, identifier: string, limit: number, windowMs: number) {
  const sql = await getDb();
  const windowSeconds = Math.ceil(windowMs / 1000);
  const key = bucketKey(scope, identifier);
  const [{ count }] = await sql<{ count: number }[]>`
    INSERT INTO rate_limit_buckets (bucket_key, window_start, count)
    VALUES (
      ${key},
      to_timestamp(floor(extract(epoch FROM now()) / ${windowSeconds}) * ${windowSeconds}),
      1
    )
    ON CONFLICT (bucket_key) DO UPDATE SET
      count = CASE
        WHEN rate_limit_buckets.window_start = EXCLUDED.window_start THEN rate_limit_buckets.count + 1
        ELSE 1
      END,
      window_start = EXCLUDED.window_start
    RETURNING count`;

  await sql`
    DELETE FROM rate_limit_buckets
    WHERE bucket_key IN (
      SELECT bucket_key FROM rate_limit_buckets
      WHERE window_start < now() - INTERVAL '2 days'
      ORDER BY window_start
      LIMIT 50
    )`;

  return count > limit;
}

/** Gives back one use from the current window, for requests that shouldn't count towards the limit. */
export async function releaseRateLimit(scope: string, identifier: string, windowMs: number) {
  const sql = await getDb();
  const windowSeconds = Math.ceil(windowMs / 1000);
  await sql`
    UPDATE rate_limit_buckets SET count = GREATEST(count - 1, 0)
    WHERE bucket_key = ${bucketKey(scope, identifier)}
      AND window_start = to_timestamp(floor(extract(epoch FROM now()) / ${windowSeconds}) * ${windowSeconds})`;
}

export async function clearRateLimit(scope: string, identifier: string) {
  const sql = await getDb();
  await sql`DELETE FROM rate_limit_buckets WHERE bucket_key = ${bucketKey(scope, identifier)}`;
}
