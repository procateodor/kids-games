import type { Locale } from '@poiana/shared';

/**
 * How long until something, for a countdown (D-173): the two largest units that are not zero, so a short wait never
 * reads as nothing. Until D-173 the league's end counted whole days and hours only, and half an hour left read „0 h”.
 * Minutes are rounded up (a wait of 10 s is „1 min”, never „0 min”); under an hour the minutes alone, under a day hours
 * and minutes, beyond that days and hours.
 */
export function timeLeft(ms: number, locale: Locale): string {
  const minutes = Math.max(1, Math.ceil(Math.max(0, ms) / 60_000));
  const days = Math.floor(minutes / 1440);
  const hours = Math.floor((minutes % 1440) / 60);
  const mins = minutes % 60;
  const ro = locale === 'ro';
  const d = (n: number) => (ro ? `${n} z` : `${n}d`);
  const h = (n: number) => (ro ? `${n} h` : `${n}h`);
  // (English writes the minutes short beside hours, „3h 20m”, and in full alone, „30 min”)
  if (days > 0) return hours > 0 ? `${d(days)} ${h(hours)}` : d(days);
  if (hours > 0) return mins > 0 ? `${h(hours)} ${ro ? `${mins} min` : `${mins}m`}` : h(hours);
  return `${mins} min`;
}
