import { test, expect, type Page } from '@playwright/test';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { hasCharacter, playedBefore } from './support/visit';

/**
 * doc 14 §8.3: in English, no Romanian text shows (or is read to a screen reader) outside an element marked
 * `lang="ro"` (curriculum quotes, a language's own name), apart from the proper names Țup, Martinel and Poiana.
 * Two nets: any Romanian-only letter (ă â î ș ț), and any Romanian catalogue string that differs from its English
 * counterpart. Desktop only.
 */
test.skip(() => test.info().project.name !== 'desktop', 'untranslated runs on the desktop project');

const ROOT = join(import.meta.dirname, '../../..');
/** Romanian strings whose English differs: catalogues key by key. */
function romanianOnly(): string[] {
  const set = new Set<string>();
  const loc = join(ROOT, 'packages/i18n/src/locales');
  const files = [...readdirSync(join(loc, 'ro')).filter((f) => f.endsWith('.json')), ...readdirSync(join(loc, 'ro', 'platform')).map((f) => `platform/${f}`)];
  for (const f of files) {
    const ro = JSON.parse(readFileSync(join(loc, 'ro', f), 'utf8'));
    const en = JSON.parse(readFileSync(join(loc, 'en', f), 'utf8'));
    const walk = (r: unknown, e: unknown) => {
      if (typeof r === 'string') { if (r !== e) for (const part of r.split(/\{\{[^}]+\}\}/)) set.add(part.trim()); return; }
      if (r && typeof r === 'object') for (const k of Object.keys(r)) walk((r as Record<string, unknown>)[k], (e as Record<string, unknown> | undefined)?.[k]);
    };
    walk(ro, en);
  }
  // strings short enough to be English words too, or names, are not evidence
  return [...set].filter((s) => s.length >= 6 && !/^(Poiana|Martinel|Țup)\b/.test(s) && !/^[\d\s·–.,:;!?()%/+=-]+$/.test(s));
}
const RO = romanianOnly();
const NAMES = /(?<!\p{L})(Țup|Martinel|Poiana)(?!\p{L})/gu;
/**
 * The language label of the welcome screen and Settings is bilingual by design, „Limbă / Language” in both
 * catalogues (doc 04, Welcome and Settings tables), so a visitor who reads either language finds it.
 */
const BILINGUAL = new Set(['Limbă / Language']);
const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
/** A catalogue string found as whole words, not inside a longer word („Progres” in „Progress” is English). */
const RO_PATTERNS = RO.map((ro) => [ro, new RegExp(`(?<!\\p{L})${escape(ro)}(?!\\p{L})`, 'u')] as const);

/** Every text node and accessible text attribute outside `[lang^=ro]`. */
const collect = (page: Page) => page.evaluate(() => {
  const out: string[] = [];
  const outsideRo = (el: Element | null) => !el?.closest('[lang]:not(html)') || !el.closest('[lang]:not(html)')!.getAttribute('lang')!.startsWith('ro');
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    const p = n.parentElement;
    if (!p || p.closest('script, style, svg title') || !outsideRo(p)) continue;
    const t = n.textContent!.trim();
    if (t) out.push(t);
  }
  for (const el of document.querySelectorAll('[aria-label], [title], [alt], [placeholder]')) {
    if (!outsideRo(el)) continue;
    for (const a of ['aria-label', 'title', 'alt', 'placeholder']) { const v = el.getAttribute(a); if (v?.trim()) out.push(v.trim()); }
  }
  return out;
});

async function untranslated(page: Page): Promise<string[]> {
  const found = new Set<string>();
  for (const text of await collect(page)) {
    if (BILINGUAL.has(text)) continue;
    const bare = text.replace(NAMES, '');
    if (/[ăâîșțşţĂÂÎȘȚŞŢ]/.test(bare)) found.add(`Romanian letter: „${text.slice(0, 80)}”`);
    for (const [ro, re] of RO_PATTERNS) if (re.test(text)) found.add(`Romanian string „${ro.slice(0, 60)}” in „${text.slice(0, 80)}”`);
  }
  return [...found];
}

const seed = (page: Page) => page.addInitScript(() => {
  localStorage.setItem('poiana.settings.v1', JSON.stringify({ state: { welcomed: false, classroomPromptSeen: true, locale: 'en' }, version: 1 }));
});

test('the catalogue net is not empty', () => { expect(RO.length).toBeGreaterThan(100); });

for (const path of ['/', '/jocuri', '/jocuri/sarpele/', '/jocuri/in-doi/', '/joaca/sarpele/in-doi', '/jocuri/autostrada/', '/jocuri/racheta/', '/jocuri/dealuri/', '/jocuri/bolidul/', '/jocuri/norisor/', '/jocuri/perechile/', '/jocuri/goana/', '/jocuri/peticele/', '/jocuri/cosurile/', '/jocuri/zidul/', '/jocuri/cartitele/', '/jocuri/culesul/', '/jocuri/livada/', '/jocuri/turnul/', '/jocuri/bulele/', '/jocuri/baia/', '/jocuri/camara/', '/jocuri/istetii/', '/jocuri/paznicii/', '/jocuri/turnirul/', '/jocuri/stropii/', '/jocuri/eroii/', '/jocuri/catesunt/', '/jocuri/bucatele/', '/jocuri/trosc/', '/jocuri/cuvintel/', '/jocuri/clasament/', '/jocuri/misiuni/', '/jocuri/profil/', '/nu-exista', '/cine/', '/cont/']) {
  test(`English ${path}`, async ({ page }) => {
    await seed(page);
    await playedBefore(page);
    await hasCharacter(page);
    await page.goto(path);
    await expect(page.locator('h1').first()).toBeVisible();
    await page.waitForTimeout(500);
    expect(await untranslated(page)).toEqual([]);
  });
}

test('English: the friend who stands in for a child with no character yet', async ({ page }) => {
  await seed(page);
  await playedBefore(page);
  await page.goto('/jocuri/profil/');
  await expect(page.locator('[data-standin]')).toBeVisible();
  await page.waitForTimeout(500);
  expect(await untranslated(page)).toEqual([]);
});

test('English settings sheet with diagnostics', async ({ page }) => {
  await seed(page);
  await page.goto('/jocuri?diag=1');
  await expect(page.getByTestId('diagnostics')).toBeVisible();
  expect(await untranslated(page)).toEqual([]);
});
