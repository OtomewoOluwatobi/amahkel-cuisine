export const TRAY_SIZES = ["1L", "2L", "4L", "6L", "12L", "24L"] as const;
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
