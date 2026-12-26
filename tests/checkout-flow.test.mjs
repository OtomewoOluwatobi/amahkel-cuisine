import { test, after } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { NextRequest } from "next/server.js";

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

const orders = [];
let transaction = Promise.resolve();
function sql(strings, ...values) {
  if (!Array.isArray(strings) || !strings.raw) return strings;
  const query = strings.join("?").replace(/\s+/g, " ").trim();
  if (query.startsWith("SELECT pg_advisory_xact_lock")) return Promise.resolve([]);
  if (query.startsWith("SELECT id, ref, checkout_token")) {
    return Promise.resolve(orders.filter((order) => order.checkout_key_hash === values[0]));
  }
  if (query.startsWith("SELECT v.id, v.label")) {
    return Promise.resolve([{ id: 1, label: "Single", price_pence: 1000, dish_id: 1, dish_name: "Rice" }]);
  }
  if (query.startsWith("SELECT * FROM extras")) return Promise.resolve([]);
  if (query.startsWith("SELECT 1 FROM orders")) return Promise.resolve([]);
  if (query.startsWith("INSERT INTO orders")) {
    const [ref, view_token, checkout_key_hash, checkout_payload_hash, checkout_token] = values;
    const order = { id: orders.length + 1, ref, view_token, checkout_key_hash, checkout_payload_hash, checkout_token, customer_name: "Test", subtotal_pence: 1000, postcode: "LE1 6WB" };
    orders.push(order);
    return Promise.resolve([{ id: order.id }]);
  }
  if (query.startsWith("INSERT INTO order_items") || query.startsWith("INSERT INTO order_events")) return Promise.resolve([]);
  if (query.startsWith("SELECT id, view_token FROM orders")) {
    return Promise.resolve(orders.filter((order) => order.ref === values[0]));
  }
  if (query.startsWith("UPDATE orders SET view_token")) {
    const [replacement, id, token] = values;
    const order = orders.find((row) => row.id === id && row.view_token === token);
    if (!order) return Promise.resolve([]);
    order.view_token = replacement;
    order.checkout_token = null;
    return Promise.resolve([{ id }]);
  }
  if (query.startsWith("SELECT * FROM orders WHERE id")) return Promise.resolve(orders.filter((order) => order.id === values[0]));
  if (query.startsWith("SELECT * FROM order_items") || query.startsWith("SELECT * FROM order_extras") || query.startsWith("SELECT * FROM order_events")) return Promise.resolve([]);
  throw new Error(`Unexpected SQL in checkout test: ${query}`);
}
sql.begin = (run) => {
  const result = transaction.then(() => run(sql));
  transaction = result.then(() => undefined, () => undefined);
  return result;
};

const root = fileURLToPath(new URL("../", import.meta.url));
const originalLoad = Module._load;
let notificationCalls = 0;
let auditCalls = 0;
const limits = {};
Module._load = function (request, parent, isMain) {
  if (request === "server-only") return {};
  if (request === "./db" && parent.filename.endsWith("/lib/queries.ts")) return { getDb: async () => sql };
  if (request === "./rewards-server" && parent.filename.endsWith("/lib/queries.ts")) return { getRewardOffer: async () => null };
  if (request === "@/lib/rate-limit") return {
    consumeRateLimit: async (scope, _ip, limit) => { limits[scope] = (limits[scope] ?? 0) + 1; return limits[scope] > limit; },
    releaseRateLimit: async (scope) => { limits[scope]--; },
  };
  if (request === "@/lib/audit") return { audit: async () => { auditCalls++; throw new Error("audit unavailable"); } };
  if (request === "@/lib/whatsapp") return { notifyAdminOfOrder: async () => { notificationCalls++; throw new Error("notification unavailable"); } };
  if (request.startsWith("@/")) request = `${root}${request.slice(2)}.ts`;
  return originalLoad.call(this, request, parent, isMain);
};
after(() => { Module._load = originalLoad; });

const { POST } = require(`${root}app/api/orders/route.ts`);
const { GET } = require(`${root}app/(site)/order/[ref]/access/route.ts`);
const { getOrderByRefAndToken } = require(`${root}lib/queries.ts`);
const { addDays, earliestOrderDate } = require(`${root}lib/dates.ts`);
const { rewardKey } = require(`${root}lib/rewards.ts`);
const key = "12345678-1234-4123-8123-123456789abc";
const body = {
  name: "Test Customer", phone: "07123456789", email: "test@example.com",
  addressLine1: "1 Test Street", city: "Leicester", postcode: "LE1 6WB",
  fulfilment: "delivery", requiredDate: addDays(earliestOrderDate(), 1), timeSlot: "evening",
  agreePayment: true, rewardKey: rewardKey(null), expectedSubtotal: 1000,
  items: [{ variantId: 1, quantity: 1 }], extras: [],
};
function checkout(payload = body, checkoutKey = key) {
  return POST(new NextRequest("https://example.com/api/orders", {
    method: "POST",
    headers: { "content-type": "application/json", "sec-fetch-site": "same-origin", "idempotency-key": checkoutKey },
    body: JSON.stringify(payload),
  }));
}

test("checkout retries reuse an order and confirmation requires a valid exchanged token", async () => {
  const originalError = console.error;
  const logged = [];
  console.error = (...args) => logged.push(args);
  try {
    const [first, retry] = await Promise.all([checkout(), checkout()]);
    assert.deepEqual([first.status, retry.status].sort(), [200, 201]);
    const created = await first.json();
    assert.deepEqual(await retry.json(), created);
    assert.match(created.ref, /^AMK-/);
    assert.equal(orders.length, 1);
    assert.equal(notificationCalls, 1);
    assert.equal(auditCalls, 1);
    assert.equal(logged.length, 2);

    const changed = await checkout({ ...body, notes: "Different order" });
    assert.equal(changed.status, 409);
    assert.equal(orders.length, 1);

    const access = (token, ref = created.ref) => GET(
      new NextRequest(`https://example.com/order/${ref}/access?t=${token}&new=1`),
      { params: Promise.resolve({ ref }) },
    );
    const invalid = await access("f".repeat(32));
    assert.equal(invalid.cookies.getAll().length, 0);
    assert.equal(await getOrderByRefAndToken(created.ref, ""), null);

    const response = await access(created.token);
    assert.equal(response.status, 303);
    assert.equal(response.headers.get("location"), `https://example.com/order/${created.ref}?new=1`);
    const cookie = response.cookies.get(`amahkel_order_${created.ref}`);
    assert.equal(cookie.httpOnly, true);
    assert.equal(cookie.path, `/order/${created.ref}`);
    assert.ok(await getOrderByRefAndToken(created.ref, cookie.value));
    assert.equal(await getOrderByRefAndToken(created.ref, created.token), null);
    assert.equal((await access(created.token)).cookies.getAll().length, 0);
    assert.equal((await checkout()).status, 409);
    assert.equal(orders.length, 1);
  } finally {
    console.error = originalError;
  }
});

test("checkout rejects missing submission keys before creating an order", async () => {
  const before = orders.length;
  assert.equal((await checkout(body, "")).status, 400);
  assert.equal(orders.length, before);
});

test("a rejected submission can be corrected without creating a duplicate", async () => {
  const before = orders.length;
  const nextKey = "abcdefab-1234-4123-8123-123456789abc";
  assert.equal((await checkout({ ...body, expectedSubtotal: 2000 }, nextKey)).status, 409);
  assert.equal(orders.length, before);
  const originalError = console.error;
  console.error = () => {};
  try {
    assert.equal((await checkout(body, nextKey)).status, 201);
    assert.equal(orders.length, before + 1);
  } finally {
    console.error = originalError;
  }
});

test("only placed orders count towards the order limit", async () => {
  for (const scope of Object.keys(limits)) delete limits[scope];
  const originalError = console.error;
  console.error = () => {};
  const nextKey = () => crypto.randomUUID();
  try {
    for (let i = 0; i < 12; i++) assert.equal((await checkout({ ...body, phone: "123" }, nextKey())).status, 422);
    for (let i = 0; i < 12; i++) assert.equal((await checkout({ ...body, expectedSubtotal: 2000 }, nextKey())).status, 409);
    assert.equal(limits.orders, 0);

    const repeated = nextKey();
    assert.equal((await checkout(body, repeated)).status, 201);
    assert.equal((await checkout(body, repeated)).status, 200);
    assert.equal(limits.orders, 1);
    for (let i = 0; i < 9; i++) assert.equal((await checkout(body, nextKey())).status, 201);
    assert.equal((await checkout(body, nextKey())).status, 429);

    limits.orders = 0;
    while (limits["order-attempts"] < 60) assert.equal((await checkout({ ...body, phone: "123" }, nextKey())).status, 422);
    assert.equal((await checkout({ ...body, phone: "123" }, nextKey())).status, 429);
  } finally {
    console.error = originalError;
  }
});
