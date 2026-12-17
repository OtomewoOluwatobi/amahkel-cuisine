import "server-only";
import { formatDate, slotLabel } from "./dates";
import { formatGBP } from "./money";
import type { FullOrder } from "./queries";
import { setNotifyStatus } from "./queries";
import { adminUrl, adminWhatsAppNumber } from "./site";
import { formatUkMobile } from "./validation";

/** Full multi-line order message (used for plain-text sends and wa.me links). */
export function buildOrderMessage(order: FullOrder) {
  const lines = [
    `🛎️ *New order ${order.ref}*`,
    ``,
    `*Customer:* ${order.customer_name}`,
    `*Mobile:* ${formatUkMobile(order.phone)}`,
    `*Email:* ${order.email}`,
    `*${order.fulfilment === "delivery" ? "Delivery" : "Pick-up"}:* ${formatDate(order.required_date)}, ${slotLabel(order.time_slot)}`,
    `*Address:* ${[order.address_line1, order.address_line2, order.city, order.postcode].filter(Boolean).join(", ")}`,
    `*Zone:* ${order.delivery_zone === "leicester" ? "Leicester" : "UK-wide"}`,
    ``,
    `*Items:*`,
    ...order.items.map((i) => `• ${i.quantity} × ${i.dish_name} (${i.variant_label}) — ${i.is_reward ? "free gift" : formatGBP(i.line_total_pence)}`),
  ];
  if (order.extras.length) {
    lines.push(``, `*Extras:*`);
    for (const e of order.extras) {
      lines.push(
        `• ${e.quantity} × ${e.name} — ${e.unit_price_pence === null ? "price to confirm" : formatGBP(e.unit_price_pence * e.quantity)}`,
      );
    }
  }
  lines.push(``, `*Total:* ${formatGBP(order.subtotal_pence)}${order.has_unpriced_extras ? " + extras to confirm" : ""}`);
  if (order.notes) lines.push(``, `*Notes:* ${order.notes}`);
  lines.push(``, `Status: awaiting payment confirmation`, `${adminUrl()}/admin/orders/${order.id}`);
  return lines.join("\n");
}

/** Single-line summary for template variables (WhatsApp templates reject newlines in params). */
function oneLineSummary(order: FullOrder) {
  const items = order.items.map((i) => `${i.quantity}x ${i.dish_name} (${i.variant_label})${i.is_reward ? " FREE GIFT" : ""}`);
  const extras = order.extras.map((e) => `${e.quantity}x ${e.name}`);
  const parts = [
    items.join("; "),
    extras.length ? `Extras: ${extras.join("; ")}` : "",
    `${order.fulfilment === "delivery" ? "Delivery" : "Pick-up"} ${formatDate(order.required_date)} ${slotLabel(order.time_slot)}`,
    `${order.address_line1}, ${order.city} ${order.postcode}`,
    `Tel ${formatUkMobile(order.phone)}`,
    order.notes ? `Notes: ${order.notes}` : "",
  ].filter(Boolean);
  return parts.join(" | ").replace(/\s+/g, " ").slice(0, 1000);
}

function templateParams(order: FullOrder) {
  return [
    order.ref,
    order.customer_name,
    formatGBP(order.subtotal_pence) + (order.has_unpriced_extras ? " + extras" : ""),
    oneLineSummary(order),
  ];
}

type SendResult = { ok: true; detail: string } | { ok: false; detail: string };

async function sendViaMeta(order: FullOrder, to: string): Promise<SendResult> {
  const token = process.env.WHATSAPP_CLOUD_TOKEN;
  const phoneId = process.env.WHATSAPP_PHONE_NUMBER_ID;
  const version = process.env.WHATSAPP_API_VERSION || "v21.0";
  if (!token || !phoneId) return { ok: false, detail: "WHATSAPP_CLOUD_TOKEN or WHATSAPP_PHONE_NUMBER_ID is not set" };

  const template = process.env.WHATSAPP_TEMPLATE_NAME;
  const body = template
    ? {
        messaging_product: "whatsapp",
        to,
        type: "template",
        template: {
          name: template,
          language: { code: process.env.WHATSAPP_TEMPLATE_LANG || "en_GB" },
          components: [
            { type: "body", parameters: templateParams(order).map((text) => ({ type: "text", text })) },
          ],
        },
      }
    : { messaging_product: "whatsapp", to, type: "text", text: { preview_url: false, body: buildOrderMessage(order) } };

  const res = await fetch(`https://graph.facebook.com/${version}/${phoneId}/messages`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(10_000),
  });
  const json = (await res.json().catch(() => ({}))) as { messages?: { id: string }[]; error?: { message?: string } };
  if (!res.ok) return { ok: false, detail: `Meta ${res.status}: ${json.error?.message ?? "unknown error"}` };
  return { ok: true, detail: `Meta message ${json.messages?.[0]?.id ?? "sent"}${template ? " (template)" : " (text)"}` };
}

async function sendViaTwilio(order: FullOrder, to: string): Promise<SendResult> {
  const sid = process.env.TWILIO_ACCOUNT_SID;
  const auth = process.env.TWILIO_AUTH_TOKEN;
  const from = process.env.TWILIO_WHATSAPP_FROM;
  if (!sid || !auth || !from) return { ok: false, detail: "TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN or TWILIO_WHATSAPP_FROM is not set" };

  const form = new URLSearchParams();
  form.set("From", `whatsapp:+${from.replace(/\D/g, "")}`);
  form.set("To", `whatsapp:+${to}`);
  const contentSid = process.env.TWILIO_CONTENT_SID;
  if (contentSid) {
    form.set("ContentSid", contentSid);
    const vars = Object.fromEntries(templateParams(order).map((v, i) => [String(i + 1), v]));
    form.set("ContentVariables", JSON.stringify(vars));
  } else {
    form.set("Body", buildOrderMessage(order).slice(0, 1600));
  }

  const res = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`, {
    method: "POST",
    headers: {
      Authorization: "Basic " + Buffer.from(`${sid}:${auth}`).toString("base64"),
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: form,
    signal: AbortSignal.timeout(10_000),
  });
  const json = (await res.json().catch(() => ({}))) as { sid?: string; message?: string };
  if (!res.ok) return { ok: false, detail: `Twilio ${res.status}: ${json.message ?? "unknown error"}` };
  return { ok: true, detail: `Twilio message ${json.sid ?? "sent"}` };
}

/**
 * Notify the admin of a new order over WhatsApp. Never throws: the result is stored on the
 * order so the admin can see it and resend. When no provider is configured, the admin and
 * customer wa.me links act as the fallback.
 */
export async function notifyAdminOfOrder(order: FullOrder): Promise<SendResult> {
  const provider = (process.env.WHATSAPP_PROVIDER || "none").toLowerCase();
  const to = await adminWhatsAppNumber();
  let result: SendResult;
  try {
    if (!to && provider !== "none") result = { ok: false, detail: "No admin WhatsApp number configured." };
    else if (provider === "meta" || provider === "cloud") result = await sendViaMeta(order, to);
    else if (provider === "twilio") result = await sendViaTwilio(order, to);
    else result = { ok: false, detail: "No WhatsApp provider configured (WHATSAPP_PROVIDER=none). Use the wa.me link." };
  } catch (err) {
    result = { ok: false, detail: `Send failed: ${err instanceof Error ? err.message : String(err)}` };
  }
  const status = result.ok ? "sent" : provider === "none" || provider === "" ? "disabled" : "failed";
  await setNotifyStatus(order.id, status, result.detail).catch((err) => console.error("[whatsapp] could not save notify status", err));
  if (!result.ok && status === "failed") console.error(`[whatsapp] order ${order.ref}: ${result.detail}`);
  return result;
}
