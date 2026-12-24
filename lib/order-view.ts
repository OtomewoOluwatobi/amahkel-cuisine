export const ORDER_REF_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export const ORDER_REF_PATTERN = new RegExp(`^AMK-[${ORDER_REF_ALPHABET}]{6}$`);
export const ORDER_TOKEN_PATTERN = /^[a-f0-9]{32}$/;
export const CHECKOUT_KEY_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

export function orderViewCookieName(ref: string) {
  return `amahkel_order_${ref}`;
}
