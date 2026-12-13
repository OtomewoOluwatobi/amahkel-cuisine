export const TRAY_SIZES = ["2L", "3L", "4L"] as const;
export type TraySize = (typeof TRAY_SIZES)[number];

export type TrayDish = {
  id: number;
  name: string;
  description: string;
  imageUrl: string | null;
  /** keyed by size; missing when that size isn't offered */
  prices: Partial<Record<TraySize, { variantId: number; pence: number }>>;
};
export type TrayCategory = { id: number; name: string; dishes: TrayDish[] };
