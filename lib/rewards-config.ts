import { z } from "zod";

const fields = {
  enabled: z.boolean(),
  thresholdPence: z.number().int().positive().max(2147483647),
  variantId: z.number().int().positive().max(2147483647),
};
const legacySchema = z.object(fields);
const rewardSchema = z.object({ id: z.string().min(1), ...fields });
const rewardsSchema = z.array(rewardSchema).superRefine((rewards, ctx) => {
  if (rewards.filter((reward) => reward.enabled).length > 1 || new Set(rewards.map((reward) => reward.id)).size !== rewards.length) {
    ctx.addIssue({ code: "custom", message: "Invalid reward offers" });
  }
});

export type RewardConfig = z.infer<typeof rewardSchema>;

export function parseRewardConfigs(value: string): RewardConfig[] {
  const parsed: unknown = JSON.parse(value);
  if (!Array.isArray(parsed)) return [{ id: "legacy", ...legacySchema.parse(parsed) }];
  return rewardsSchema.parse(parsed);
}

export function saveRewardConfig(rewards: RewardConfig[], config: RewardConfig): RewardConfig[] {
  const others = rewards.filter((reward) => reward.id !== config.id)
    .map((reward) => config.enabled ? { ...reward, enabled: false } : reward);
  return [...others, config];
}
