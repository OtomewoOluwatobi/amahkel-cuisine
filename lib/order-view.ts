export const ORDER_REF_PATTERN = /^[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{6}$/;
export const ORDER_TOKEN_PATTERN = /^[a-f0-9]{32}$/;

export function orderViewCookieName(ref: string) {
  return `amahkel_order_${ref}`;
}
