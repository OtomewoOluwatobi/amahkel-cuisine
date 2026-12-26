import { test } from "node:test";
import assert from "node:assert/strict";
import { earliestOrderDate, hasEnoughNotice } from "../lib/dates.ts";

test("a slot must start at least 48 hours from now", () => {
  const now = new Date("2026-01-10T12:00:00Z");
  assert.equal(earliestOrderDate(now), "2026-01-12");
  assert.equal(hasEnoughNotice("2026-01-12", "morning", now), false);
  assert.equal(hasEnoughNotice("2026-01-12", "afternoon", now), true);
  assert.equal(hasEnoughNotice("2026-01-12", "afternoon", new Date("2026-01-10T12:01:00Z")), false);
  assert.equal(hasEnoughNotice("2026-01-11", "evening", now), false);
  assert.equal(hasEnoughNotice("2026-01-13", "morning", now), true);
  assert.equal(hasEnoughNotice("2026-01-13", "midnight", now), false);
});

test("a late-night order moves to the next date with a valid slot", () => {
  const now = new Date("2026-01-10T23:59:00Z");
  assert.equal(earliestOrderDate(now), "2026-01-13");
  assert.equal(hasEnoughNotice("2026-01-12", "evening", now), false);
  assert.equal(hasEnoughNotice("2026-01-13", "morning", now), true);
});

test("notice uses London time in summer and across clock changes", () => {
  assert.equal(hasEnoughNotice("2026-07-12", "morning", new Date("2026-07-10T08:00:00Z")), true);
  assert.equal(hasEnoughNotice("2026-07-12", "morning", new Date("2026-07-10T08:01:00Z")), false);
  // Clocks go forward on 29 March 2026: 9am BST is 08:00 UTC.
  assert.equal(hasEnoughNotice("2026-03-29", "morning", new Date("2026-03-27T08:00:00Z")), true);
  assert.equal(hasEnoughNotice("2026-03-29", "morning", new Date("2026-03-27T08:30:00Z")), false);
});
