import { TZDate } from "@date-fns/tz";

export const DEFAULT_TIMEZONE = "Asia/Jakarta";

/** "2026-11-23" + "19:00" di zona client → Date (UTC). */
export function zonedToUtc(date: string, time: string, timeZone: string): Date {
  const [y, m, d] = date.split("-").map(Number);
  const [h, min] = time.split(":").map(Number);
  return new Date(new TZDate(y, m - 1, d, h, min, timeZone).getTime());
}

const pad = (n: number) => String(n).padStart(2, "0");

export function utcToZonedParts(value: Date, timeZone: string) {
  const z = new TZDate(value.getTime(), timeZone);
  return {
    date: `${z.getFullYear()}-${pad(z.getMonth() + 1)}-${pad(z.getDate())}`,
    time: `${pad(z.getHours())}:${pad(z.getMinutes())}`,
  };
}

const parseDay = (date: string) => new Date(`${date}T00:00:00Z`);
const toDay = (value: Date) => value.toISOString().slice(0, 10);

export function addDays(date: string, days: number): string {
  const d = parseDay(date);
  d.setUTCDate(d.getUTCDate() + days);
  return toDay(d);
}

export function daysBetween(from: string, to: string): number {
  return Math.round((parseDay(to).getTime() - parseDay(from).getTime()) / 86_400_000);
}

/** Minggu Senin–Minggu yang mencakup periode plan. */
export function calendarWeeks(start: string, end: string): string[][] {
  const weekday = (parseDay(start).getUTCDay() + 6) % 7; // Senin = 0
  const weeks: string[][] = [];
  for (let monday = addDays(start, -weekday); monday <= end; monday = addDays(monday, 7)) {
    weeks.push(Array.from({ length: 7 }, (_, i) => addDays(monday, i)));
  }
  return weeks;
}
