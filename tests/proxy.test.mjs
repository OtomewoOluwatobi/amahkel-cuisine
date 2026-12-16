import { test, after } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { NextRequest } from "next/server.js";

const require = createRequire(import.meta.url);
const { transformSync } = require("next/dist/build/swc");
require.extensions[".ts"] = (module, filename) => {
  const source = readFileSync(filename, "utf8");
  const { code } = transformSync(source, {
    jsc: { parser: { syntax: "typescript" }, target: "es2022" },
    module: { type: "commonjs" },
  });
  module._compile(code, filename);
};

const { proxy } = require(fileURLToPath(new URL("../proxy.ts", import.meta.url)));
const { signSessionValue } = require(fileURLToPath(new URL("../lib/session.ts", import.meta.url)));
const originalSecret = process.env.ADMIN_SESSION_SECRET;
process.env.ADMIN_SESSION_SECRET = "test-session-secret-123456";
after(() => {
  if (originalSecret === undefined) delete process.env.ADMIN_SESSION_SECRET;
  else process.env.ADMIN_SESSION_SECRET = originalSecret;
});

function request(host, path, cookie) {
  return new NextRequest(`https://${host}${path}`, {
    headers: { host, ...(cookie ? { cookie } : {}) },
  });
}

test("old public admin URLs redirect to the management host and preserve queries", async () => {
  const home = await proxy(request("amahkelcuisine.com", "/admin"));
  assert.equal(home.headers.get("location"), "https://manage.amahkelcuisine.com/");
  const order = await proxy(request("www.amahkelcuisine.com", "/admin/orders/12?status=active"));
  assert.equal(order.headers.get("location"), "https://manage.amahkelcuisine.com/admin/orders/12?status=active");
});

test("management dashboard requires authentication and keeps login accessible", async () => {
  const home = await proxy(request("manage.amahkelcuisine.com", "/"));
  assert.equal(home.headers.get("location"), "https://manage.amahkelcuisine.com/admin/login");
  const login = await proxy(request("manage.amahkelcuisine.com", "/admin/login"));
  assert.equal(login.headers.get("x-middleware-next"), "1");
});

test("authenticated management root rewrites to the admin dashboard", async () => {
  const value = await signSessionValue(Date.now() + 60000, process.env.ADMIN_SESSION_SECRET);
  const home = await proxy(request("manage.amahkelcuisine.com", "/", `amahkel_admin=${value}`));
  assert.equal(home.headers.get("x-middleware-rewrite"), "https://manage.amahkelcuisine.com/admin");
});

test("admin navigation returns to the management root and local routing stays unchanged", async () => {
  const dashboard = await proxy(request("manage.amahkelcuisine.com", "/admin"));
  assert.equal(dashboard.headers.get("location"), "https://manage.amahkelcuisine.com/");
  const local = await proxy(request("localhost:3000", "/admin/orders?status=active"));
  assert.equal(local.headers.get("location"), "https://localhost:3000/admin/login?next=%2Fadmin%2Forders%3Fstatus%3Dactive");
});
