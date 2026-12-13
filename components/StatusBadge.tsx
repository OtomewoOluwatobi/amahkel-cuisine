import { statusMeta } from "@/lib/orders-meta";

const TONES: Record<string, string> = {
  amber: "bg-amber-100 text-amber-800",
  blue: "bg-sky-100 text-sky-800",
  violet: "bg-violet-100 text-violet-800",
  teal: "bg-teal-100 text-teal-800",
  indigo: "bg-indigo-100 text-indigo-800",
  green: "bg-brand-100 text-brand-800",
  red: "bg-red-100 text-red-700",
  gray: "bg-neutral-100 text-neutral-700",
};

export function StatusBadge({ status }: { status: string }) {
  const m = statusMeta(status);
  return <span className={`chip ${TONES[m.tone] ?? TONES.gray}`}>{m.label}</span>;
}
