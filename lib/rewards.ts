export type RewardOffer = {
  variantId: number;
  dishId: number;
  dishName: string;
  variantLabel: string;
  imageUrl: string | null;
  thresholdPence: number;
};

export function rewardKey(reward: RewardOffer | null) {
  return JSON.stringify(reward && [reward.variantId, reward.dishName, reward.variantLabel, reward.thresholdPence]);
}

export function rewardRemaining(reward: RewardOffer, subtotalPence: number) {
  return Math.max(0, reward.thresholdPence - subtotalPence);
}
