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

/** Earliest date a customer may pick: 48 hours' notice means two full days from today. */
export function earliestOrderDate(now = new Date()) {
  return addDays(londonToday(now), 2);
}

export function latestOrderDate(now = new Date()) {
  return addDays(londonToday(now), 120);
}

export function formatDate(isoDate: string) {
  return new Date(`${isoDate}T12:00:00Z`).toLocaleDateString("en-GB", {
    weekday: "short", day: "numeric", month: "short", year: "numeric", timeZone: "UTC",
  });
}

export function formatDateTime(sqliteUtc: string) {
  // SQLite CURRENT_TIMESTAMP is "YYYY-MM-DD HH:MM:SS" in UTC
  const d = new Date(sqliteUtc.replace(" ", "T") + "Z");
  return d.toLocaleString("en-GB", {
    timeZone: TZ, day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit",
  });
}

export const TIME_SLOTS = [
  { value: "morning", label: "Morning (9am – 12pm)" },
  { value: "afternoon", label: "Afternoon (12pm – 4pm)" },
  { value: "evening", label: "Evening (4pm – 8pm)" },
] as const;

export function slotLabel(v: string) {
  return TIME_SLOTS.find((s) => s.value === v)?.label ?? v;
}
