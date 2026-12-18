/**
 * Calendar helpers for the gamification layer. Every function takes the time it works on; nothing here reads the
 * clock. Days are local calendar days written `YYYY-MM-DD`; the distance between two days is counted on the calendar
 * (through UTC dates), so a 23- or 25-hour day around a DST change is still one day.
 */
export type Clock = Date | number;

const DAY_MS = 86_400_000;

export const toMs = (now: Clock): number => (typeof now === 'number' ? now : now.getTime());

const pad = (n: number) => String(n).padStart(2, '0');

/** The local calendar day of a moment. */
export function dayKey(now: Clock): string {
  const d = new Date(toMs(now));
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function parts(key: string): [number, number, number] {
  const [y, m, d] = key.split('-').map(Number) as [number, number, number];
  return [y, m, d];
}

const dayNumber = (key: string): number => {
  const [y, m, d] = parts(key);
  return Math.round(Date.UTC(y, m - 1, d) / DAY_MS);
};

/** Calendar days from `a` to `b` (positive when `b` is later). */
export const daysBetween = (a: string, b: string): number => dayNumber(b) - dayNumber(a);

export function addDays(key: string, n: number): string {
  const [y, m, d] = parts(key);
  const t = new Date(Date.UTC(y, m - 1, d + n));
  return `${t.getUTCFullYear()}-${pad(t.getUTCMonth() + 1)}-${pad(t.getUTCDate())}`;
}

/** Local midnight at the start of a day, as epoch ms. */
export function startOfDayMs(key: string): number {
  const [y, m, d] = parts(key);
  return new Date(y, m - 1, d).getTime();
}

/** The Monday (local) of the week a moment falls in. */
export function weekStartKey(now: Clock): string {
  const d = new Date(toMs(now));
  return addDays(dayKey(d), -((d.getDay() + 6) % 7));
}

/** Local hours since the day's midnight, as a fraction (wall clock, so DST days still run 0..24). */
export function hourOfDay(now: Clock): number {
  const d = new Date(toMs(now));
  return d.getHours() + d.getMinutes() / 60 + d.getSeconds() / 3600;
}

export const isDayKey = (v: unknown): v is string => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v);
