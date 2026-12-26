import { test, after } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const Module = require("node:module");
const { transformSync } = require("next/dist/build/swc");
require.extensions[".ts"] = (module, filename) => {
  const { code } = transformSync(readFileSync(filename, "utf8"), {
    jsc: { parser: { syntax: "typescript" }, target: "es2022" },
    module: { type: "commonjs" },
  });
  module._compile(code, filename);
};

const OLD = "/api/uploads/old.jpg";
const NEW = "/api/uploads/new.jpg";
let failSave = false;
let log = [];
const sql = async () => [{ ok: 1 }];
sql.begin = async (run) => {
  if (failSave) throw new Error("database unavailable");
  const id = await run(async () => []);
  log.push("saved");
  return id;
};
const mocks = {
  "next/headers": {}, "next/navigation": { redirect() {} }, "next/cache": { revalidatePath() {} },
  "@/lib/db": { getDb: async () => sql },
  "@/lib/auth": { requireAdmin: async () => {} },
  "@/lib/queries": { getDish: async () => ({ id: 1, name: "Rice", image_url: OLD, variants: [] }) },
  "@/lib/uploads": { saveImage: async () => { log.push("uploaded"); return NEW; }, deleteImage: async (url) => { if (url) log.push(`deleted ${url}`); } },
  "@/lib/audit": { audit: async () => {} },
  "@/lib/rate-limit": {}, "@/lib/settings": {}, "@/lib/site": {}, "@/lib/whatsapp": {}, "@/lib/rewards-server": {},
};
const root = fileURLToPath(new URL("../", import.meta.url));
const originalLoad = Module._load;
Module._load = function (request, parent, isMain) {
  if (mocks[request]) return mocks[request];
  if (request.startsWith("@/")) request = `${root}${request.slice(2)}.ts`;
  return originalLoad.call(this, request, parent, isMain);
};
after(() => { Module._load = originalLoad; });
const { saveDish } = require(`${root}app/admin/actions.ts`);

function form(extra) {
  const data = new FormData();
  const fields = { id: "1", name: "Rice", category_id: "1", variants: JSON.stringify([{ label: "Single", price: "10", is_active: true }]), ...extra };
  for (const [key, value] of Object.entries(fields)) data.set(key, value);
  return data;
}
const photo = () => new File(["photo"], "new.jpg", { type: "image/jpeg" });

test("the old photo is deleted only after the dish is saved", async () => {
  log = [];
  assert.deepEqual(await saveDish(undefined, form({ image: photo() })), { ok: "Saved" });
  assert.deepEqual(log, ["uploaded", "saved", `deleted ${OLD}`]);
  log = [];
  await saveDish(undefined, form({ remove_image: "on" }));
  assert.deepEqual(log, ["saved", `deleted ${OLD}`]);
});

test("a failed save keeps the old photo and removes the unused upload", async () => {
  failSave = true;
  try {
    log = [];
    await assert.rejects(saveDish(undefined, form({ image: photo() })), /database unavailable/);
    assert.deepEqual(log, ["uploaded", `deleted ${NEW}`]);
    log = [];
    await assert.rejects(saveDish(undefined, form({ remove_image: "on" })), /database unavailable/);
    assert.deepEqual(log, []);
  } finally {
    failSave = false;
  }
});
