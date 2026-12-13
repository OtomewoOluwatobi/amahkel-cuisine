export const ORDER_STATUSES = [
  { value: "pending_payment", label: "Awaiting payment", tone: "amber" },
  { value: "confirmed", label: "Payment confirmed", tone: "blue" },
  { value: "preparing", label: "Preparing", tone: "violet" },
  { value: "ready", label: "Ready", tone: "teal" },
  { value: "out_for_delivery", label: "Out for delivery", tone: "indigo" },
  { value: "completed", label: "Completed", tone: "green" },
  { value: "cancelled", label: "Cancelled", tone: "red" },
] as const;

export type OrderStatus = (typeof ORDER_STATUSES)[number]["value"];

export function statusMeta(value: string) {
  return ORDER_STATUSES.find((s) => s.value === value) ?? { value, label: value, tone: "gray" as const };
}

export function isOrderStatus(v: string): v is OrderStatus {
  return ORDER_STATUSES.some((s) => s.value === v);
}
