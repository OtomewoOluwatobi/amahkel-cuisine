import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const { transformSync } = require("next/dist/build/swc");
require.extensions[".ts"] = (module, filename) => {
  const { code } = transformSync(readFileSync(filename, "utf8"), {
    jsc: { parser: { syntax: "typescript" }, target: "es2022" },
    module: { type: "commonjs" },
  });
  module._compile(code, filename);
};

test("a cached connection applies a changed schema once before it is reused", async () => {
  const previousDb = globalThis.__amahkelDb;
  const previousSchema = globalThis.__amahkelDbSchema;
  let migrations = 0;
  let schema = "";
  const tx = async (strings) => strings.join("").includes("COUNT(*)") ? [{ n: 1 }] : [];
  tx.unsafe = async (value) => { migrations++; schema = value; };
  const sql = { begin: async (run) => run(tx) };
  globalThis.__amahkelDb = Promise.resolve(sql);
  globalThis.__amahkelDbSchema = "older schema";

  try {
    const { getDb } = require(fileURLToPath(new URL("../lib/db.ts", import.meta.url)));
    const [first, second] = await Promise.all([getDb(), getDb()]);
    assert.equal(first, sql);
    assert.equal(second, sql);
    assert.equal(migrations, 1);
    assert.match(schema, /ADD COLUMN IF NOT EXISTS checkout_key_hash/);
    await getDb();
    assert.equal(migrations, 1);
  } finally {
    globalThis.__amahkelDb = previousDb;
    globalThis.__amahkelDbSchema = previousSchema;
  }
});
