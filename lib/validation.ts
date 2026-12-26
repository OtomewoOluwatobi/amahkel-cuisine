import { z } from "zod";
import { earliestOrderDate, hasEnoughNotice, latestOrderDate, TIME_SLOTS } from "./dates";

/**
 * UK postcode (all valid formats incl. GIR 0AA). Accepts any spacing/case;
 * see normalisePostcode for the stored form.
 */
const POSTCODE_RE =
  /^(GIR ?0AA|(?:[A-PR-UWYZ][0-9][0-9]?|[A-PR-UWYZ][A-HK-Y][0-9][0-9]?|[A-PR-UWYZ][0-9][A-HJKPSTUW]|[A-PR-UWYZ][A-HK-Y][0-9][ABEHMNPRVWXY]) ?[0-9][ABD-HJLNP-UW-Z]{2})$/;

export function normalisePostcode(raw: string) {
  const compact = raw.toUpperCase().replace(/\s+/g, "");
  if (compact.length < 5) return compact;
  return `${compact.slice(0, -3)} ${compact.slice(-3)}`;
}

export function isValidUkPostcode(raw: string) {
  return POSTCODE_RE.test(normalisePostcode(raw));
}

/** UK mobile: 07xxx xxxxxx, +44 7xxx xxxxxx, 0044 7xxx..., 44 7xxx... → +447xxxxxxxxx */
export function normaliseUkMobile(raw: string): string | null {
  let s = raw.replace(/[\s\-().]/g, "");
  if (s.startsWith("00")) s = "+" + s.slice(2);
  if (s.startsWith("+44")) s = s.slice(3);
  else if (s.startsWith("44") && s.length === 12) s = s.slice(2);
  if (s.startsWith("0")) s = s.slice(1);
  if (!/^7\d{9}$/.test(s)) return null;
  return "+44" + s;
}

export function formatUkMobile(e164: string) {
  const local = "0" + e164.replace(/^\+44/, "");
  return `${local.slice(0, 5)} ${local.slice(5)}`;
}

export function isLeicesterPostcode(postcode: string) {
  return /^LE\d/.test(normalisePostcode(postcode));
}

const slotValues = TIME_SLOTS.map((s) => s.value) as [string, ...string[]];

export const checkoutSchema = z
  .object({
    name: z.string().trim().min(2, "Please enter your full name").max(80, "Name is too long"),
    phone: z
      .string()
      .trim()
      .refine((v) => normaliseUkMobile(v) !== null, "Enter a valid UK mobile number, e.g. 07123 456789"),
    email: z.string().trim().toLowerCase().email("Enter a valid email address").max(120),
    addressLine1: z.string().trim().min(3, "Enter the first line of your address").max(120),
    addressLine2: z.string().trim().max(120).optional().default(""),
    city: z.string().trim().min(2, "Enter your town or city").max(60),
    postcode: z
      .string()
      .trim()
      .refine(isValidUkPostcode, "Enter a valid UK postcode, e.g. LE1 6WB"),
    fulfilment: z.enum(["delivery", "pickup"]),
    requiredDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Choose a date"),
    timeSlot: z.enum(slotValues),
    notes: z.string().trim().max(1000, "Notes are too long").optional().default(""),
    agreePayment: z.literal(true, { message: "Please confirm you understand the payment terms" }),
    rewardKey: z.string().max(500),
    expectedSubtotal: z.number().int().nonnegative(),
    items: z
      .array(z.object({ variantId: z.number().int().positive(), quantity: z.number().int().min(1).max(50) }))
      .min(1, "Your cart is empty")
      .max(60),
    extras: z
      .array(z.object({ extraId: z.number().int().positive(), quantity: z.number().int().min(1).max(20) }))
      .max(20)
      .optional()
      .default([]),
  })
  .superRefine((v, ctx) => {
    const earliest = earliestOrderDate();
    if (v.requiredDate < earliest) {
      ctx.addIssue({ code: "custom", path: ["requiredDate"], message: "We need at least 48 hours' notice. Please choose a later date." });
    } else if (!hasEnoughNotice(v.requiredDate, v.timeSlot)) {
      ctx.addIssue({ code: "custom", path: ["timeSlot"], message: "That time is less than 48 hours away. Please choose a later time or date." });
    }
    if (v.requiredDate > latestOrderDate()) {
      ctx.addIssue({ code: "custom", path: ["requiredDate"], message: "Please choose a date within the next 4 months." });
    }
  });

export type CheckoutInput = z.input<typeof checkoutSchema>;
