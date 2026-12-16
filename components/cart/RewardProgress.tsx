import { formatGBP } from "@/lib/money";
import { rewardRemaining, type RewardOffer } from "@/lib/rewards";

export function RewardProgress({ reward, subtotal, cart = false }: { reward: RewardOffer; subtotal: number; cart?: boolean }) {
  const remaining = rewardRemaining(reward, subtotal);
  return (
    <div className="mt-4 rounded-2xl bg-brand-50 p-4 text-sm text-brand-950" aria-live="polite">
      <p className="font-semibold">{remaining === 0 ? "Your free gift is included" : `${formatGBP(remaining)} away from a free gift`}</p>
      <p className="mt-1">{reward.dishName} ({reward.variantLabel}) {remaining === 0 ? "will be added free to your order." : `is yours when you spend ${formatGBP(reward.thresholdPence)}.`}</p>
      <div className="mt-3 h-2 overflow-hidden rounded-full bg-brand-200" aria-hidden="true">
        <div className="h-full rounded-full bg-brand-700" style={{ width: `${Math.min(100, subtotal / reward.thresholdPence * 100)}%` }} />
      </div>
      <p className="mt-2 text-xs text-brand-800">{cart ? "Priced extras added at checkout also count. " : ""}Delivery and extras priced later do not count.</p>
    </div>
  );
}
