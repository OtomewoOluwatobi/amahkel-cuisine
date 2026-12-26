const TZ = "Europe/London";

/** Today's date in London as YYYY-MM-DD. */
export function londonToday(now = new Date()) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}

export function addDays(isoDate: string, days: number) {
  const d = new Date(`${isoDate}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

const NOTICE_MS = 48 * 3600_000;

/** London date and time ("YYYY-MM-DD", "HH:MM") once the 48-hour notice period has passed. */
function noticeEnds(now: Date) {
  const at = new Date(now.getTime() + NOTICE_MS);
  const time = new Intl.DateTimeFormat("en-GB", { timeZone: TZ, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(at);
  return { date: londonToday(at), time };
}

/** True when the slot starts at least 48 hours from now. */
export function hasEnoughNotice(isoDate: string, slot: string, now = new Date()) {
  const start = TIME_SLOTS.find((s) => s.value === slot)?.start;
  if (!start) return false;
  const ends = noticeEnds(now);
  return isoDate > ends.date || (isoDate === ends.date && start >= ends.time);
}

/** Earliest date with at least one time slot that gives 48 hours' notice. */
export function earliestOrderDate(now = new Date()) {
  const { date } = noticeEnds(now);
  return TIME_SLOTS.some((s) => hasEnoughNotice(date, s.value, now)) ? date : addDays(date, 1);
}

export function latestOrderDate(now = new Date()) {
  return addDays(londonToday(now), 120);
}

export function formatDate(isoDate: string) {
  return new Date(`${isoDate}T12:00:00Z`).toLocaleDateString("en-GB", {
    weekday: "short", day: "numeric", month: "short", year: "numeric", timeZone: "UTC",
  });
}

export function formatDateTime(utc: string) {
  // Stored as "YYYY-MM-DD HH:MM:SS" in UTC
  const d = new Date(utc.replace(" ", "T") + "Z");
  return d.toLocaleString("en-GB", {
    timeZone: TZ, day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit",
  });
}

export const TIME_SLOTS = [
  { value: "morning", start: "09:00", label: "Morning (9am – 12pm)" },
  { value: "afternoon", start: "12:00", label: "Afternoon (12pm – 4pm)" },
  { value: "evening", start: "16:00", label: "Evening (4pm – 8pm)" },
] as const;

export function slotLabel(v: string) {
  return TIME_SLOTS.find((s) => s.value === v)?.label ?? v;
}
