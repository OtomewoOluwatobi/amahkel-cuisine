import { test } from "node:test";
import assert from "node:assert/strict";
import { rewardKey, rewardRemaining } from "../lib/rewards.ts";

const reward = {
  variantId: 7,
  dishId: 3,
  dishName: "Jollof rice",
  variantLabel: "Single portion",
  imageUrl: null,
  thresholdPence: 5000,
};

test("the gift unlocks exactly at the minimum spend and stays unlocked above it", () => {
  assert.equal(rewardRemaining(reward, 4999), 1);
  assert.equal(rewardRemaining(reward, 5000), 0);
  assert.equal(rewardRemaining(reward, 15000), 0);
});

test("checkout detects changes to the gift, minimum spend or availability", () => {
  const key = rewardKey(reward);
  assert.notEqual(key, rewardKey(null));
  assert.notEqual(key, rewardKey({ ...reward, variantId: 8 }));
  assert.notEqual(key, rewardKey({ ...reward, thresholdPence: 6000 }));
  assert.notEqual(key, rewardKey({ ...reward, variantLabel: "Party tray" }));
});
