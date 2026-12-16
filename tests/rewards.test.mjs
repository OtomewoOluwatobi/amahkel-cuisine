import { test } from "node:test";
import assert from "node:assert/strict";
import { rewardKey, rewardRemaining } from "../lib/rewards.ts";
import { parseRewardConfigs, saveRewardConfig } from "../lib/rewards-config.ts";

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

test("existing single-offer settings are preserved when reading the new format", () => {
  const legacy = { enabled: true, thresholdPence: 5000, variantId: 7 };
  assert.deepEqual(parseRewardConfigs(JSON.stringify(legacy)), [{ id: "legacy", ...legacy }]);
  assert.deepEqual(parseRewardConfigs("[]"), []);
});

test("saving offers preserves inactive records and activating another deactivates the first", () => {
  const first = { id: "first", enabled: true, thresholdPence: 5000, variantId: 7 };
  const second = { id: "second", enabled: false, thresholdPence: 8000, variantId: 8 };
  const saved = saveRewardConfig([first], second);
  assert.deepEqual(saved, [first, second]);
  const activated = saveRewardConfig(saved, { ...second, enabled: true });
  assert.deepEqual(activated, [{ ...first, enabled: false }, { ...second, enabled: true }]);
  assert.deepEqual(parseRewardConfigs(JSON.stringify(activated)), activated);
});

test("invalid saved data cannot silently enable multiple offers", () => {
  const first = { id: "first", enabled: true, thresholdPence: 5000, variantId: 7 };
  assert.throws(() => parseRewardConfigs(JSON.stringify([first, { ...first, id: "second" }])));
  assert.throws(() => parseRewardConfigs(JSON.stringify([first, { ...first, enabled: false }])));
});
