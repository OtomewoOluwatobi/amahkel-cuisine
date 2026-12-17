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
const { filterAnalyticsEvent } = require(fileURLToPath(new URL("../lib/vercel-analytics.ts", import.meta.url)));

test("analytics removes query parameters and fragments from public page views", () => {
  const event = { type: "pageview", url: "https://amahkelcuisine.com/menu?campaign=example#food" };
  assert.deepEqual(filterAnalyticsEvent(event), { ...event, url: "https://amahkelcuisine.com/menu" });
});

test("analytics excludes private order links and admin pages", () => {
  for (const url of [
    "https://amahkelcuisine.com/order/AMK-EXAMPLE?t=example",
    "https://amahkelcuisine.com/admin/orders",
    "https://manage.amahkelcuisine.com/",
    "https://manage.amahkelcuisine.com/admin/login",
  ]) {
    assert.equal(filterAnalyticsEvent({ type: "pageview", url }), null);
  }
});
