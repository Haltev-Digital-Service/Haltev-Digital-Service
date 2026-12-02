// Format Indonesia (DESIGN-SYSTEM §9).
const locale = "id-ID";

export const fmtNumber = (n: number) => new Intl.NumberFormat(locale).format(n);

export const fmtTime = (d: Date, timeZone: string) =>
  new Intl.DateTimeFormat(locale, { hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone })
    .format(d)
    .replace(":", ".");

function parts(d: Date, timeZone: string, options: Intl.DateTimeFormatOptions) {
  const list = new Intl.DateTimeFormat(locale, { ...options, timeZone }).formatToParts(d);
  return (type: Intl.DateTimeFormatPartTypes) => list.find((p) => p.type === type)?.value ?? "";
}

/** Sen, 23 Nov */
export function fmtDayShort(d: Date, timeZone: string) {
  const get = parts(d, timeZone, { weekday: "short", day: "numeric", month: "short" });
  return `${get("weekday")}, ${get("day")} ${get("month")}`;
}

/** Sen, 23 Nov 2026 */
export function fmtDate(d: Date, timeZone: string) {
  return `${fmtDayShort(d, timeZone)} ${parts(d, timeZone, { year: "numeric" })("year")}`;
}

/** Sen, 23 Nov · 19.00 */
export const fmtDateTime = (d: Date, timeZone: string) => `${fmtDayShort(d, timeZone)} · ${fmtTime(d, timeZone)}`;

/** Tanggal kalender "YYYY-MM-DD" → 23 Nov */
export function fmtDay(date: string) {
  return new Intl.DateTimeFormat(locale, { day: "numeric", month: "short", timeZone: "UTC" }).format(
    new Date(`${date}T00:00:00Z`),
  );
}

export const fmtRange = (start: string, end: string) => `${fmtDay(start)} – ${fmtDay(end)}`;

export function fmtRelative(d: Date, now = new Date()) {
  const seconds = Math.round((now.getTime() - d.getTime()) / 1000);
  if (seconds < 60) return "baru saja";
  if (seconds < 3600) return `${Math.floor(seconds / 60)} menit lalu`;
  if (seconds < 86_400) return `${Math.floor(seconds / 3600)} jam lalu`;
  if (seconds < 172_800) return "kemarin";
  return `${Math.floor(seconds / 86_400)} hari lalu`;
}

export function initials(name: string) {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join("") || "?";
}
