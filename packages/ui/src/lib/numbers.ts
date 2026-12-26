/**
 * A count as the app shows it in a counter, a card or a tile (D-176, owner's note): written out below ten thousand (D-216: a
 * child sees every point won), short from there, in the reader's language: „960”, „1.500”, „12 K”, „145 K”, „1,2 mil.” (English „1,500”, „1.2m”). One decimal
 * while the leading part is under a hundred, none above, so it stays four or five characters at most. Where the number
 * is read out (an aria-label, a screen reader's text) give the whole number instead: the short form is for the eye.
 * Live counters that tick during play stay whole, so each point is seen landing.
 */
const cache = new Map<string, Intl.NumberFormat>();

const formatter = (locale: string, digits: number): Intl.NumberFormat => {
  const key = `${locale}|${digits}`;
  let f = cache.get(key);
  if (!f) {
    f = new Intl.NumberFormat(locale, { notation: 'compact', maximumFractionDigits: digits });
    cache.set(key, f);
  }
  return f;
};

/** The page's language ('ro' or 'en', from <html lang>), as the app's i18n keeps it. */
const pageLocale = (): string => (typeof document !== 'undefined' && document.documentElement.lang.startsWith('en') ? 'en' : 'ro');

/** A number written out whole, its thousands apart: „7.161” (English „7,161”), for a count that stands beside its goal (D-268). */
export const wholeCount = (n: number, locale: string = pageLocale()): string => n.toLocaleString(locale.startsWith('en') ? 'en-GB' : 'ro-RO');

export function formatCount(n: number, locale: string = pageLocale()): string {
  const tag = locale.startsWith('en') ? 'en-GB' : 'ro-RO';
  const abs = Math.abs(n);
  if (Math.round(abs) < 10_000) return wholeCount(Math.round(n), tag);
  // the leading part's size: 12 500 → 12.5 (K), 145 678 → 145.7 (K), 1 200 000 → 1.2 (mil.)
  const lead = abs >= 1e9 ? abs / 1e9 : abs >= 1e6 ? abs / 1e6 : abs / 1e3;
  return formatter(tag, lead < 100 ? 1 : 0).format(n);
}
