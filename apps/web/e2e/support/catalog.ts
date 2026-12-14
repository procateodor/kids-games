import { expect, type Page } from '@playwright/test';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

/**
 * The catalogue as the app ships it, read from the content (games are discovered, never listed: D-102). Specs that show
 * counts compute them here, so adding a game changes no spec.
 */
const ROOT = join(import.meta.dirname, '../../../..');
const GAMES_DIR = join(ROOT, 'apps/web/src/content/games');
const LEVELS_DIR = join(ROOT, 'content/levels');

export interface E2eLevel { id: string; gameId: string; ageBand: '3-6' | '7-10'; access?: 'free' | 'plus' }
export const GAME_IDS: string[] = readdirSync(GAMES_DIR).filter((f) => f.endsWith('.json')).map((f) => f.replace(/\.json$/, '')).sort();
export const LEVELS: E2eLevel[] = GAME_IDS.flatMap((g) => readdirSync(join(LEVELS_DIR, g)).filter((f) => /^[a-z]+-\d{2}\.json$/.test(f))
  .map((f) => JSON.parse(readFileSync(join(LEVELS_DIR, g, f), 'utf8')) as E2eLevel));

type Locale = 'ro' | 'en';
const forms = (locale: Locale, ns: 'common', key: string): Record<string, string> => {
  const json = JSON.parse(readFileSync(join(ROOT, `packages/i18n/src/locales/${locale}/${ns}.json`), 'utf8')) as { count: Record<string, string> };
  return Object.fromEntries(Object.entries(json.count).filter(([k]) => k.startsWith(`${key}_`)).map(([k, v]) => [k.slice(key.length + 1), v]));
};
/** „{{count}} de niveluri” and the like, with the language's plural rules, as i18next picks them. */
export function count(locale: Locale, key: 'game' | 'level' | 'sticker', n: number): string {
  const f = forms(locale, 'common', key);
  const rule = new Intl.PluralRules(locale === 'ro' ? 'ro' : 'en').select(n);
  return (f[rule] ?? f.other!).replace('{{count}}', String(n));
}
/** The library's summary line, „5 jocuri · 75 de niveluri”, for the levels shown. */
export function librarySummary(locale: Locale, levels: E2eLevel[] = LEVELS): string {
  const games = new Set(levels.map((l) => l.gameId)).size;
  return `${count(locale, 'game', games)} · ${count(locale, 'level', levels.length)}`;
}

/**
 * The library's summary line as screen readers and the live region read it: its DOM text. NumberFlow (D-117) draws
 * the numbers' rolling digits in a shadow root, hidden from assistive technology, beside the plain number, and a text
 * locator would read those digit strips too.
 */
export async function expectLibrarySummary(page: Page, text: string) {
  await expect.poll(() => page.locator('[aria-live="polite"]').evaluateAll((els) => els.map((e) => e.textContent?.trim())), { timeout: 5_000 })
    .toContain(text);
}

