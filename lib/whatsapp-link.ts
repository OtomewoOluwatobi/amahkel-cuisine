/** Build a wa.me click-to-chat link. `number` may contain spaces or a leading +. */
export function waMeLink(number: string, text?: string) {
  const digits = number.replace(/\D/g, "");
  return `https://wa.me/${digits}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
}
