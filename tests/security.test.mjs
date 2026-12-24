import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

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

const { isSameSiteMutation, getClientIp } = require(fileURLToPath(new URL("../lib/request-security.ts", import.meta.url)));
const { signSessionValue, verifySessionValue } = require(fileURLToPath(new URL("../lib/session.ts", import.meta.url)));
const { ORDER_REF_PATTERN, ORDER_TOKEN_PATTERN, orderViewCookieName } = require(fileURLToPath(new URL("../lib/order-view.ts", import.meta.url)));

test("mutation guard rejects cross-site and sibling-site browser requests", () => {
  assert.equal(isSameSiteMutation({ headers: new Headers({ "sec-fetch-site": "cross-site" }) }), false);
  assert.equal(isSameSiteMutation({ headers: new Headers({ "sec-fetch-site": "same-site" }) }), false);
  assert.equal(isSameSiteMutation({ headers: new Headers({ "sec-fetch-site": "same-origin" }) }), true);
  assert.equal(isSameSiteMutation({ headers: new Headers({ "sec-fetch-site": "none" }) }), true);
});

test("mutation guard checks supplied origins against the configured site", () => {
  const previous = process.env.NEXT_PUBLIC_SITE_URL;
  process.env.NEXT_PUBLIC_SITE_URL = "https://shop.example";
  try {
    assert.equal(isSameSiteMutation({ headers: new Headers({ origin: "https://shop.example" }) }), true);
    assert.equal(isSameSiteMutation({ headers: new Headers({ origin: "https://attacker.example" }) }), false);
    assert.equal(isSameSiteMutation({ headers: new Headers({ origin: "null" }) }), false);
  } finally {
    if (previous === undefined) delete process.env.NEXT_PUBLIC_SITE_URL;
    else process.env.NEXT_PUBLIC_SITE_URL = previous;
  }
});

test("client IP prefers the platform-provided real IP header", () => {
  assert.equal(getClientIp(new Headers({
    "x-real-ip": "203.0.113.4",
    "x-forwarded-for": "198.51.100.9, 203.0.113.1",
  })), "203.0.113.4");
  assert.equal(getClientIp(new Headers({ "x-forwarded-for": "198.51.100.9, 203.0.113.1" })), "198.51.100.9");
});

test("password changes invalidate sessions while proxy signature checks remain possible", async () => {
  const secret = "test-session-secret";
  const session = await signSessionValue(Date.now() + 60_000, secret, "password-version-1");
  assert.equal(await verifySessionValue(session, secret, "password-version-1"), true);
  assert.equal(await verifySessionValue(session, secret, "password-version-2"), false);
  assert.equal(await verifySessionValue(session, secret), true);
  assert.equal(await verifySessionValue(`${session}.extra`, secret), false);
  assert.equal(await verifySessionValue(await signSessionValue(Date.now() - 1, secret, "password-version-1"), secret), false);
});

test("order view identifiers are constrained before being used as cookie names", () => {
  assert.equal(ORDER_REF_PATTERN.test("AMK-AB2345"), true);
  assert.equal(ORDER_REF_PATTERN.test("AB2345"), false);
  assert.equal(ORDER_REF_PATTERN.test("AMK-AB1234"), false);
  assert.equal(ORDER_REF_PATTERN.test("AMK-AB23456"), false);
  assert.equal(ORDER_REF_PATTERN.test("AMK-AB2345/"), false);
  assert.equal(ORDER_REF_PATTERN.test("AB1234"), false);
  assert.equal(ORDER_TOKEN_PATTERN.test("a".repeat(32)), true);
  assert.equal(ORDER_TOKEN_PATTERN.test("a".repeat(31)), false);
  assert.equal(orderViewCookieName("AMK-AB2345"), "amahkel_order_AMK-AB2345");
});
