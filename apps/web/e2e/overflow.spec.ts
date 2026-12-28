import { existsSync, readdirSync } from 'node:fs';
import { test, expect, type Page } from '@playwright/test';
import { passGate } from './support/gate';
import { controlsPastPadding, textOverflows } from './support/overflow';
import { hasCharacter, playedBefore, returningVisit, threeGamesBegun } from './support/visit';

/**
 * doc 14 §8.3: no text overflows in English or in the pseudo-locale (accented, bracketed, about 40 % longer, over
 * Romanian), at 1024 × 768 and 1920 × 1080. Desktop project only; the viewport is set per test.
 */
test.skip(() => test.info().project.name !== 'desktop', 'overflow runs on the desktop project');

const seed = (page: Page, locale: 'ro' | 'en') => page.addInitScript((l) => {
  localStorage.setItem('poiana.settings.v1', JSON.stringify({ state: { welcomed: true, classroomPromptSeen: true, locale: l }, version: 1 }));
}, locale);

/**
 * What truncates by design carries `data-truncate`; the pseudo-locale's 40 % padding exceeds such limits on purpose, so
 * those places are checked in English only.
 */
const DESIGNED_TRUNCATION = ['[data-truncate]'];

const SHELL = ['/jocuri', '/jocuri/sarpele/', '/jocuri/in-doi/', '/joaca/sarpele/in-doi', '/jocuri/autostrada/', '/jocuri/racheta/', '/jocuri/dealuri/', '/jocuri/bolidul/', '/jocuri/norisor/', '/jocuri/perechile/', '/jocuri/goana/', '/jocuri/peticele/', '/jocuri/cosurile/', '/jocuri/zidul/', '/jocuri/cartitele/', '/jocuri/culesul/', '/jocuri/livada/', '/jocuri/turnul/', '/jocuri/bulele/', '/jocuri/baia/', '/jocuri/camara/', '/jocuri/istetii/', '/jocuri/paznicii/', '/jocuri/turnirul/', '/jocuri/stropii/', '/jocuri/eroii/', '/jocuri/catesunt/', '/jocuri/bucatele/', '/jocuri/trosc/', '/jocuri/cuvintel/', '/jocuri/clasament/', '/jocuri/misiuni/', '/jocuri/profil/', '/nu-exista', '/cine/', '/cont/'];

for (const [label, locale, q] of [['English', 'en', ''], ['pseudo', 'ro', '?pseudo=1']] as const) {
  for (const [w, h] of [[1024, 768], [1920, 1080]] as const) {
    test.describe(`${label} at ${w}×${h}`, () => {
      test.use({ viewport: { width: w, height: h } });
      const exempt = q ? DESIGNED_TRUNCATION : [];
      for (const path of SHELL) {
        test(`shell ${path}`, async ({ page }) => {
          await seed(page, locale);
          await playedBefore(page);
          await hasCharacter(page);
          await page.goto(path + q);
          await expect(page.locator('main h1').first()).toBeVisible();
          await page.waitForTimeout(400);
          expect(await textOverflows(page, exempt)).toEqual([]);
        });
      }
      test('settings sheet', async ({ page }) => {
        await seed(page, locale);
        await page.goto('/jocuri' + q);
        await page.getByTestId('header-settings').click();
        await expect(page.getByRole('dialog', { name: /Setări|Settings|\[/ })).toBeVisible();
        await page.waitForTimeout(600);
        expect(await textOverflows(page, exempt)).toEqual([]);
      });
    });
  }
}

/**
 * doc 11 §C.9 „at 200 % zoom in the shell”: a 1920 × 1080 screen at 200 % is a 960 × 540 CSS viewport. The
 * Romanian shell and the Settings sheet must not overflow at that size.
 */
test.describe('Romanian at 200 % zoom (960×540)', () => {
  test.use({ viewport: { width: 960, height: 540 } });
  for (const path of SHELL) {
    test(`shell ${path}`, async ({ page }) => {
      await seed(page, 'ro');
      await playedBefore(page);
      await hasCharacter(page);
      await page.goto(path);
      await expect(page.locator('main h1').first()).toBeVisible();
      await page.waitForTimeout(400);
      expect(await textOverflows(page)).toEqual([]);
    });
  }
  test('settings sheet', async ({ page }) => {
    await seed(page, 'ro');
    await page.goto('/jocuri');
    await page.getByTestId('header-settings').click();
    await expect(page.getByRole('dialog', { name: /Setări|Settings|\[/ })).toBeVisible();
    await page.waitForTimeout(600);
    expect(await textOverflows(page)).toEqual([]);
  });
});

/**
 * The four counters of a child who has played for some weeks: together they are wider than a new child's zeros, and the
 * XP stood alone on a second line on phones up to 390 px, on a tablet and in a laptop's narrow column.
 */
test('the four counters stay on one line after weeks of play', async ({ page }) => {
  await seed(page, 'ro');
  await page.goto('/jocuri/');
  await expect(page.locator('main h1').first()).toBeVisible();
  await page.evaluate(() => {
    const key = 'poiana.gamification.v1';
    const saved = JSON.parse(localStorage.getItem(key)!);
    const day = (ago: number) => { const d = new Date(Date.now() - ago * 864e5); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
    Object.assign(saved.state.data, { gems: 12_400, xp: { total: 9000, byDay: { [day(0)]: 140 } } });
    Object.assign(saved.state.data.streak, { current: 123, longest: 123, coveredThrough: day(0) });
    localStorage.setItem(key, JSON.stringify(saved));
  });
  for (const [w, h] of [[320, 568], [360, 740], [375, 667], [390, 844], [1024, 768], [1280, 800]] as const) {
    await page.setViewportSize({ width: w, height: h });
    await page.reload();
    const keys = page.getByRole('button', { name: /zile la rând|pietre prețioase|inimi$|puncte XP azi/ }).filter({ visible: true });
    await expect(keys).toHaveCount(4);
    const tops = await keys.evaluateAll((els) => els.map((e) => Math.round(e.getBoundingClientRect().top)));
    expect(new Set(tops).size, `${w}×${h}: ${tops.join(', ')}`).toBe(1);
  }
  // with the browser's text set larger there is no room for four: then two by two, never the XP alone under the others
  for (const [w, size] of [[320, 24], [360, 24], [390, 24], [390, 32], [768, 32]] as const) {
    await page.setViewportSize({ width: w, height: 844 });
    await page.addStyleTag({ content: `:root { font-size: ${size}px !important; }` });
    const keys = page.getByRole('button', { name: /zile la rând|pietre prețioase|inimi$|puncte XP azi/ }).filter({ visible: true });
    const at = await keys.evaluateAll((els) => els.map((e) => e.getBoundingClientRect()).map((r) => ({ top: Math.round(r.top), left: Math.round(r.left) })));
    const rows = [...Map.groupBy(at, (r) => r.top).values()].map((r) => r.length);
    expect(rows.join('+'), `${w} with text of ${size}px`).toMatch(/^(4|2\+2)$/);
  }
});

/**
 * The one key a small child needs is on the first screen of a phone, whole: the landing's stood under the fold on every
 * phone whose browser shows its bars (390×664 and less), and the games page's on a phone held sideways.
 */
test('the way in and the first game’s key are on a phone’s first screen', async ({ page }) => {
  for (const [w, h] of [[320, 568], [360, 560], [390, 664], [568, 320], [640, 360]] as const) {
    await page.setViewportSize({ width: w, height: h });
    for (const [path, key] of [['/', '[data-landing] main [data-pad-main]'], ['/jocuri/', '[data-today] a']] as const) {
      await page.goto(path);
      const k = page.locator(key).first();
      await expect(k).toBeVisible();
      await page.waitForTimeout(700);
      const under = await k.evaluate((el) => {
        const tabs = document.querySelector('[data-slot=tab-bar]')?.getBoundingClientRect();
        return Math.round(el.getBoundingClientRect().bottom - (tabs?.height ? tabs.top : innerHeight));
      });
      expect(under, `${path} at ${w}×${h}`).toBeLessThanOrEqual(0);
    }
  }
});

/** With text twice as large a laptop is a short screen: the tabs lay over the key of the hub's first card. */
test('the first game’s key is on a laptop’s first screen with text at 200 %', async ({ browser }) => {
  const big = await browser.browserType().launch({ ...test.info().project.use.launchOptions, args: ['--blink-settings=defaultFontSize=32'] });
  try {
    const page = await big.newPage({ viewport: { width: 1280, height: 800 }, baseURL: test.info().project.use.baseURL });
    await page.goto('/jocuri/');
    const key = page.locator('[data-today] a').first();
    await expect(key).toBeVisible();
    expect(await key.evaluate((el) => Math.round(el.getBoundingClientRect().bottom - document.querySelector('[data-slot=tab-bar]')!.getBoundingClientRect().top))).toBeLessThanOrEqual(0);
  } finally { await big.close(); }
});

/** The filters' two keys stay where they are while the count of games changes: at 360 px one hopped from the other's side to under it. */
test('the keys of the filters’ drawer do not move as the choice changes', async ({ page }) => {
  await threeGamesBegun(page);
  await seed(page, 'ro');
  for (const w of [320, 360, 390, 414]) {
    await page.setViewportSize({ width: w, height: 740 });
    await page.goto('/jocuri/');
    await page.getByRole('button', { name: 'Filtre' }).click();
    const drawer = page.getByRole('dialog', { name: 'Filtre' });
    const keys = drawer.getByRole('button', { name: /^Arată|^Șterge tot/ });
    await expect(keys).toHaveCount(2);
    await page.waitForTimeout(500);
    const at = () => keys.evaluateAll((els) => els.map((e) => { const r = e.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top / 10)].join(); }));
    const before = await at();
    for (const name of ['Terminate', 'Natură']) {
      await drawer.getByRole('checkbox', { name }).click();
      await page.waitForTimeout(150);
      expect(await at(), `${w} px, ${name}`).toEqual(before);
    }
  }
});

/** After an endless run on a phone the page stands at the endless card, at the pace just played: it went down the path instead. */
test('leaving an endless run on a phone, its card is on the screen', async ({ page }) => {
  await seed(page, 'ro');
  for (const [w, h] of [[320, 568], [390, 844], [568, 320]] as const) {
    await page.setViewportSize({ width: w, height: h });
    await page.goto('/joaca/perechile/fara-sfarsit/turbo');
    await page.getByRole('button', { name: /^Ieși/ }).last().click();
    await expect(page).toHaveURL(/\/jocuri\/perechile\/$/);
    const card = page.locator('[data-endless-card]').filter({ visible: true }).first();
    await expect(card.getByRole('button', { name: 'Joacă' })).toBeInViewport({ ratio: 1 });
    await expect(card.getByRole('radio', { name: 'Turbo' })).toBeChecked();
    // the round key that goes back up lay over the end of PLAY
    await expect.poll(() => card.getByRole('button', { name: 'Joacă' }).evaluate((key) => {
      const r = key.getBoundingClientRect();
      return key.contains(document.elementFromPoint(r.right - 12, r.bottom - 6));
    })).toBe(true);
  }
});

/**
 * A game with the reader's text at twice its size, on a phone: the bar's and the pad's keys grew with the text and stood
 * past the screen's edge (the pause key, two of the four arrows), and the panels' titles and keys ran out of their card.
 */
test.describe('a game with text at 200 % on a phone', () => {
  for (const [w, h] of [[320, 568], [360, 740], [568, 320]] as const) {
    test(`start, play and pause at ${w}×${h}`, async ({ page }) => {
      await page.setViewportSize({ width: w, height: h });
      await seed(page, 'ro');
      await page.goto('/joaca/sarpele/nivel/u1-1');
      const panel = page.locator('[data-game] [role="dialog"]');
      await expect(panel).toBeVisible();
      await page.evaluate(() => { document.documentElement.style.fontSize = '200%'; });
      await page.waitForTimeout(600);
      const wide = () => panel.evaluate((d) => [d, ...d.querySelectorAll('*')].filter((e) => /auto|scroll/.test(getComputedStyle(e).overflowX) && e.scrollWidth > e.clientWidth + 2).length);
      const outside = (scope: string) => page.evaluate((sel) => [...document.querySelectorAll(`${sel} button`)].filter((b) => {
        const r = b.getBoundingClientRect();
        return r.width > 1 && (r.left < -1 || r.right > innerWidth + 1 || (!b.closest('[role="dialog"]') && (r.top < -1 || r.bottom > innerHeight + 1)));
      }).map((b) => b.getAttribute('aria-label') ?? b.textContent), scope);
      expect(await wide()).toBe(0);
      await page.getByRole('button', { name: 'Cum se joacă' }).click(); // (the whole card too)
      expect(await wide()).toBe(0);
      await page.getByRole('button', { name: 'Start', exact: true }).click();
      await expect(panel).toBeHidden();
      await page.waitForTimeout(400);
      expect(await outside('[data-game]')).toEqual([]);
      await page.getByRole('button', { name: 'Pauză', exact: true }).last().click();
      await expect(page.getByRole('dialog', { name: 'Pauză' })).toBeVisible();
      await page.waitForTimeout(400);
      expect(await wide()).toBe(0);
      expect(await outside('[data-game] [role="dialog"]')).toEqual([]);
    });
    test(`the shop of an endless run at ${w}×${h}`, async ({ page }) => {
      await page.setViewportSize({ width: w, height: h });
      await seed(page, 'en');
      await page.goto('/joaca/sarpele/fara-sfarsit/turbo');
      const panel = page.locator('[data-game] [role="dialog"]');
      await expect(panel).toBeVisible();
      await page.evaluate(() => { document.documentElement.style.fontSize = '200%'; });
      await page.waitForTimeout(600);
      expect(await panel.evaluate((d) => [d, ...d.querySelectorAll('*')].filter((e) => /auto|scroll/.test(getComputedStyle(e).overflowX) && e.scrollWidth > e.clientWidth + 2).length)).toBe(0);
    });
    test(`the screen without hearts at ${w}×${h}`, async ({ page }) => {
      await page.setViewportSize({ width: w, height: h });
      await seed(page, 'ro');
      await page.goto('/jocuri/');
      await expect(page.getByRole('heading', { name: 'Jocuri', exact: true })).toBeVisible();
      await page.evaluate(() => {
        const key = 'poiana.gamification.v1';
        const saved = JSON.parse(localStorage.getItem(key)!);
        saved.state.data.hearts = { count: 0, regenFrom: Date.now() };
        localStorage.setItem(key, JSON.stringify(saved));
      });
      await page.goto('/joaca/sarpele/nivel/u1-1');
      await expect(page.getByRole('heading', { name: 'Inimile se odihnesc' })).toBeVisible();
      await page.evaluate(() => { document.documentElement.style.fontSize = '200%'; });
      await page.waitForTimeout(400);
      expect(await page.evaluate(() => {
        const m = document.querySelector('main')!;
        const card = m.querySelector('section')!.getBoundingClientRect();
        const out = [...m.querySelectorAll('h1, p, button')].filter((e) => {
          const words = document.createRange(); words.selectNodeContents(e);
          const box = (e.matches('button') ? e : m.querySelector('section')!).getBoundingClientRect();
          const r = words.getBoundingClientRect();
          return r.left < box.left - 1 || r.right > box.right + 1;
        }).map((e) => e.textContent);
        return { sideways: m.scrollWidth - m.clientWidth, card: card.right <= innerWidth, out };
      })).toEqual({ sideways: 0, card: true, out: [] });
    });
  }
});

/**
 * The band of a game's bar: a third pill, or the second beside a callout, was cut in two by the screen's edge. A level
 * that starts with a spare chance shows one pill; more are put beside it, as a run with two powers and a combo has.
 */
test.describe('the pills in a game’s bar', () => {
  for (const locale of ['ro', 'en'] as const) {
    for (const [w, h] of [[320, 568], [390, 844], [740, 360], [844, 390], [820, 1180]] as const) {
      test(`stay inside it at ${w}×${h} (${locale})`, async ({ page }) => {
        await page.setViewportSize({ width: w, height: h });
        await seed(page, locale);
        await page.goto('/joaca/bolidul/nivel/u1-1');
        await page.getByRole('button', { name: 'Start', exact: true }).click();
        const pills = page.locator('[data-band] [data-pills]');
        await expect(pills.locator('> *').first()).toBeVisible();
        const measure = (n: number) => page.evaluate(async (count) => {
          const line = document.querySelector<HTMLElement>('[data-band] [data-pills]')!;
          for (const old of line.querySelectorAll('[data-more]')) old.remove();
          for (let i = 1; i < count; i++) {
            const more = line.firstElementChild!.cloneNode(true) as HTMLElement;
            more.dataset.more = '';
            line.append(more);
          }
          await new Promise((r) => { requestAnimationFrame(() => requestAnimationFrame(r)); });
          const box = line.parentElement!;
          const here = [...line.children] as HTMLElement[];
          const last = here.at(-1)!;
          return { past: last.offsetLeft + last.offsetWidth - (box.offsetLeft + box.clientWidth), named: here.every((p) => /\p{L}{3}/u.test(p.textContent)) };
        }, n);
        for (const n of [1, 2, 3, 4]) {
          const seen = await measure(n);
          expect(seen.past, `${n} pills`).toBeLessThanOrEqual(0);
          // a name that is not drawn is still there for a screen reader
          expect(seen.named).toBe(true);
        }
      });
    }
  }
});

/**
 * Phones, both languages: the pages and the panels a child or a parent opens on them. Nothing is cut or spills, and no key
 * passes the padding of what holds it (the filters' two keys did, at 390 px; two games' names were cut at 320 px).
 */
const PHONE_PAGES = ['/', '/jocuri/', '/jocuri/sarpele/', '/jocuri/paznicii/', '/jocuri/in-doi/', '/joaca/sarpele/in-doi', '/jocuri/clasament/', '/jocuri/misiuni/', '/jocuri/profil/', '/nu-exista'];
const fits = async (page: Page) => {
  await page.waitForTimeout(700);
  // (the number of filters on is a badge set on the corner of its key)
  expect(await textOverflows(page, ['[data-slot="filter-count"]'])).toEqual([]);
  expect(await controlsPastPadding(page)).toEqual([]);
};
for (const locale of ['ro', 'en'] as const) {
  for (const [w, h] of [[320, 568], [390, 844], [568, 320]] as const) {
    test.describe(`phone ${w}×${h}, ${locale}`, () => {
      test.use({ viewport: { width: w, height: h } });
      test.beforeEach(({ page }) => seed(page, locale));
      test('the pages', async ({ page }) => {
        await hasCharacter(page);
        for (const path of PHONE_PAGES) {
          await test.step(path, async () => {
            await page.goto(path);
            await expect(page.locator('main h1').first()).toBeVisible();
            await fits(page);
          });
        }
      });
      test('the filters, with some on', async ({ page }) => {
        await threeGamesBegun(page);
        // the hub whole too, with that row and the day's three games (a first visit has neither)
        await page.goto('/jocuri/');
        await expect(page.getByRole('button', { name: /^(Filtre|Filters)/ })).toBeVisible();
        // (the first badges are given as it opens: their „+20” flies off the gems' counter, over its edge on purpose, and is gone)
        await page.waitForTimeout(600);
        await expect(page.locator('[data-slot="stat-pill"] > span.pointer-events-none')).toHaveCount(0);
        await fits(page);
        await page.goto('/jocuri/?domeniu=logica,matematica');
        await page.getByRole('button', { name: /^(Filtre|Filters)/ }).click();
        await expect(page.getByRole('dialog')).toBeVisible();
        await fits(page);
      });
      test('a level’s card, whole between the pinned header and the tabs', async ({ page }) => {
        await page.goto('/jocuri/sarpele/');
        const level = page.locator('[data-node-state="current"]').first();
        await level.scrollIntoViewIfNeeded();
        await level.click();
        const card = page.locator('[data-slot="level-card"]');
        const start = card.getByRole('button', { name: 'Start' });
        await expect(start).toBeVisible();
        await fits(page);
        // its key is under a finger at both ends: nothing lies over it and it is on the screen
        await expect.poll(() => start.evaluate((el) => {
          const r = el.getBoundingClientRect();
          return [r.left + 12, r.right - 12].every((x) => el.contains(document.elementFromPoint(x, r.top + r.height / 2)));
        })).toBe(true);
      });
      test('the small keys take a finger over 44 px, their foot included', async ({ page }) => {
        for (const path of ['/jocuri/', '/jocuri/turnirul/']) {
          await page.goto(path);
          await expect(page.locator('main h1').first()).toBeVisible();
          const camp = page.locator('[data-camp-card] button[aria-expanded]').first();
          if (await camp.count()) { await camp.click(); await page.waitForTimeout(800); }
          const { seen, short } = await page.evaluate(() => {
            const keys = [...document.querySelectorAll<HTMLElement>('[data-slot="button"]')]
              .filter((el) => el.offsetHeight === 40 && !el.matches(':disabled') && el.checkVisibility());
            const missed: string[] = [];
            for (const el of keys) {
              el.scrollIntoView({ block: 'center', behavior: 'instant' });
              const r = el.getBoundingClientRect();
              const x = (r.left + r.right) / 2, y = (r.top + r.bottom) / 2;
              const points = [[x, r.top + 1], [x, r.top + 43], [x - 21, y], [x + 21, y]] as const;
              if (!points.every(([a, b]) => el.contains(document.elementFromPoint(a, b)))) missed.push(el.getAttribute('aria-label') ?? el.textContent ?? '');
            }
            return { seen: keys.length, short: missed };
          });
          expect(seen, path).toBeGreaterThan(0);
          expect(short, path).toEqual([]);
        }
      });
      test('the settings and the question before deleting', async ({ page }) => {
        await page.goto('/jocuri/');
        await page.getByTestId('header-settings').click();
        await expect(page.getByRole('dialog')).toBeVisible();
        await fits(page);
        await page.getByRole('button', { name: /^(Șterge progresul|Delete progress|Reset progress)/ }).click();
        await passGate(page);
        await fits(page);
        await page.getByRole('button', { name: /^(Șterge progresul|Delete the progress): / }).click();
        await expect(page.getByRole('alertdialog')).toBeVisible();
        await fits(page);
      });
    });
  }
}

/**
 * WCAG 1.4.4 on a phone: the browser's text set twice as large (32 px). The settings key ran off the bar, the third tab off
 * the screen, and the numbers out of their tiles.
 */
// The first level's card, as the page opens and before it is scrolled: it opened upwards on these screens, and the unit's
// header, which rests just over the first level, lay over its title.
for (const [w, h] of [[1280, 800], [1024, 768], [768, 1024]] as const) {
  test(`the first level’s card is read whole, ${w}×${h}`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h });
    await seed(page, 'ro');
    for (const path of ['/jocuri/autostrada/', '/jocuri/eroii/']) {
      await page.goto(path);
      await page.locator('[data-node-state="current"]').first().click();
      const card = page.locator('[data-slot="level-card"]');
      await expect(card).toBeVisible();
      await expect.poll(() => card.evaluate((el) => {
        const r = el.getBoundingClientRect();
        return [r.top + 14, r.bottom - 14].every((y) => el.contains(document.elementFromPoint(r.left + r.width / 2, y)));
      })).toBe(true);
    }
  });
}

// (its title was cut at the screen's edge: only the Romanian page was looked at)
test('the English landing on the smallest phone with text twice as large', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Page.setFontSizes', { fontSizes: { standard: 32, fixed: 26 } });
  await seed(page, 'en');
  await page.goto('/');
  await expect(page.locator('main h1').first()).toBeVisible();
  await page.waitForTimeout(400);
  expect(await textOverflows(page)).toEqual([]);
  expect(await page.locator('main h1').evaluate((h) => {
    const words = document.createRange();
    words.selectNodeContents(h);
    return Math.max(...[...words.getClientRects()].map((r) => r.right)) <= innerWidth;
  })).toBe(true);
});

// („Autostrada” ran past a phone's edge: only the page of a game with a short name was looked at)
for (const [locale, paths] of [['ro', ['autostrada', 'stropii', 'paznicii', 'turnirul', 'perechile']], ['en', ['turnirul', 'paznicii', 'cosurile']]] as const) {
  test(`the games with the longest names on phones with text twice as large, ${locale}`, async ({ page }) => {
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Page.setFontSizes', { fontSizes: { standard: 32, fixed: 26 } });
    await seed(page, locale);
    for (const path of paths) {
      for (const width of [390, 320]) {
        await test.step(`${path} ${width}`, async () => {
          await page.setViewportSize({ width, height: 700 });
          await page.goto(`/jocuri/${path}/`);
          await expect(page.locator('#game-title')).toBeVisible();
          await page.waitForTimeout(400);
          expect(await textOverflows(page)).toEqual([]);
          expect(await page.locator('#game-title').evaluate((h) => {
            const words = document.createRange();
            words.selectNodeContents(h);
            return Math.max(...[...words.getClientRects()].map((r) => r.right)) - innerWidth;
          })).toBeLessThanOrEqual(-8);
        });
      }
    }
  });
}

for (const [w, h] of [[320, 568], [390, 844], [844, 390]] as const) {
  test.describe(`text twice as large, ${w}×${h}`, () => {
    test.use({ viewport: { width: w, height: h } });
    test('the pages', async ({ page }) => {
      const cdp = await page.context().newCDPSession(page);
      await cdp.send('Page.setFontSizes', { fontSizes: { standard: 32, fixed: 26 } });
      await seed(page, 'ro');
      await playedBefore(page);
      await hasCharacter(page);
      for (const path of ['/', '/jocuri/', '/jocuri/sarpele/', '/jocuri/in-doi/', '/joaca/sarpele/in-doi', '/jocuri/clasament/', '/jocuri/misiuni/', '/jocuri/profil/', '/nu-exista']) {
        await test.step(path, async () => {
          await page.goto(path);
          await expect(page.locator('main h1').first()).toBeVisible();
          await page.waitForTimeout(400);
          expect(await textOverflows(page)).toEqual([]);
          // (the bar's keys and the tabs are on the screen)
          const off = await page.locator('header a, header button, nav a').evaluateAll((els) => els
            .filter((el) => el.checkVisibility()).map((el) => ({ name: el.getAttribute('aria-label') ?? el.textContent, r: el.getBoundingClientRect() }))
            .filter(({ r }) => r.width > 1 && (r.left < 0 || r.right > innerWidth)).map(({ name }) => name));
          expect(off).toEqual([]);
        });
      }
    });
    // the settings' switches and the loudest volume ran off the panel, the dialogs' keys below their card, and the hub
    // with nothing to show ran past the screen
    test('the settings, the question before deleting and a hub with nothing to show', async ({ page }) => {
      const cdp = await page.context().newCDPSession(page);
      await cdp.send('Page.setFontSizes', { fontSizes: { standard: 32, fixed: 26 } });
      await seed(page, 'ro');
      const outside = (box: string, keys: string) => page.locator(box).evaluate((el, sel) => {
        const r = el.getBoundingClientRect();
        return [...el.querySelectorAll(sel)].filter((k) => k.checkVisibility()).map((k) => ({ k, q: k.getBoundingClientRect() }))
          .filter(({ q }) => q.left < r.left - 1 || q.right > r.right + 1).map(({ k }) => k.getAttribute('aria-label') ?? k.textContent);
      }, keys);
      // the one-time „works offline” notice may come while the question is open, over its keys on so small a screen, and it
      // stays as long as the mouse rests on it: it is closed, as a person would
      await page.addLocatorHandler(page.getByTestId('toast'), (notice) => notice.getByRole('button').last().click());
      await page.goto('/jocuri/');
      await page.getByTestId('header-settings').click();
      await expect(page.getByRole('dialog')).toBeVisible();
      await page.waitForTimeout(500);
      const body = page.locator('[data-slot="sheet-body"]');
      expect(await body.evaluate((el) => [...el.querySelectorAll('section')].filter((s) => s.checkVisibility())
        .flatMap((s) => { const right = s.getBoundingClientRect().right; return [...s.querySelectorAll('[role=radio], [role=switch]')].filter((k) => k.getBoundingClientRect().right > right).map((k) => k.textContent || k.id); }))).toEqual([]);
      await page.getByRole('button', { name: /^Șterge progresul/ }).click();
      await passGate(page);
      await page.getByRole('button', { name: /^Șterge progresul: / }).click();
      const ask = page.getByRole('alertdialog');
      await expect(ask).toBeVisible();
      await page.waitForTimeout(500);
      expect(await outside('[role=alertdialog]', 'button')).toEqual([]);
      // the last key can be scrolled to, inside the card
      const cancel = ask.getByRole('button').last();
      await cancel.scrollIntoViewIfNeeded();
      const card = (await ask.boundingBox())!, key = (await cancel.boundingBox())!;
      expect(key.y + key.height).toBeLessThanOrEqual(card.y + card.height + 1);
      await cancel.click();
      await expect(ask).toBeHidden();
      await page.goto('/jocuri/?favorite=1');
      await expect(page.getByRole('heading', { name: 'Încă nu ai jocuri favorite' })).toBeVisible();
      await page.waitForTimeout(400);
      expect(await textOverflows(page)).toEqual([]);
    });
  });
}

/** Three children on the device, so the key and the row that lead to „Cine se joacă?” are there. */
const several = (page: Page) => page.addInitScript(() => localStorage.setItem('poiana.who.v1', JSON.stringify({ v: 1, now: '', at: Date.now(), kids: [{ id: '', face: 'tup' }, { id: 'abc234', face: 'oac' }, { id: 'abc235', face: 'mimi' }] })));
const twice = async (page: Page) => (await page.context().newCDPSession(page)).send('Page.setFontSizes', { fontSizes: { standard: 32, fixed: 26 } });

test('where several children play, no page runs sideways with text twice as large', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await twice(page);
  await seed(page, 'en');
  await playedBefore(page);
  await several(page);
  for (const path of ['/jocuri/', '/jocuri/clasament/', '/jocuri/profil/', '/cine/']) {
    await page.goto(path);
    if (path !== '/cine/') await expect(page.locator('[data-slot="foot"] a')).toHaveCount(2);
    // (the tab's sign hops as its page arrives: what counts is where it comes to rest)
    await page.waitForFunction(() => document.getAnimations().every((x) => x.playState !== 'running' || x.effect?.getTiming().iterations === Infinity || x.timeline !== document.timeline));
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), path).toBeLessThanOrEqual(0);
    expect(await textOverflows(page), path).toEqual([]);
  }
});

test('the face of who plays fills its key, on a phone of 360 too, and the bar holds it', async ({ page }) => {
  await seed(page, 'ro');
  await playedBefore(page);
  await several(page);
  for (const [w, h] of [[360, 740], [390, 844], [768, 1024], [820, 1180], [1280, 800]] as const) {
    await page.setViewportSize({ width: w, height: h });
    await page.goto('/jocuri/');
    const key = page.getByTestId('who-key');
    await expect(key).toBeVisible();
    expect((await key.locator('svg').boundingBox())!.width, `${w}`).toBeGreaterThanOrEqual(32);
    const keys = await page.locator('[data-landing-header] :is(a, button)').evaluateAll((els) => els.filter((e) => e.checkVisibility()).map((e) => e.getBoundingClientRect()).filter((r) => r.width > 1).map((r) => [r.left, r.right, r.top] as const));
    expect(Math.max(...keys.map(([, right]) => right)), `${w}`).toBeLessThanOrEqual(w);
    expect(Math.max(...keys.map(([, , top]) => top)), `the bar is one row at ${w}`).toBeLessThan(40);
  }
});

test('on a small phone the day’s quests and the album stay inside the page, whatever the day asks', async ({ page }) => {
  await returningVisit(page);
  await playedBefore(page);
  await page.setViewportSize({ width: 320, height: 568 });
  // (five days bring every kind of quest)
  for (let day = 28; day <= 32; day++) {
    await page.clock.setFixedTime(new Date(2026, 11, day, 12));
    await page.goto('/jocuri/misiuni/');
    await expect(page.locator('[data-album]')).toBeVisible();
    // (a card too wide is cut by the page, which then does not run sideways: each is measured by itself)
    const wide = await page.locator('main section').evaluateAll((all) => all.flatMap((s) => [...s.children]).filter((e) => e.getBoundingClientRect().right > window.innerWidth - 15).map((e) => e.className));
    expect([day, wide]).toEqual([day, []]);
  }
});

test('on a small phone the games’ names and the medals’ counts are whole', async ({ page }) => {
  await seed(page, 'ro');
  await playedBefore(page);
  const lines = (sel: string) => page.locator(sel).evaluateAll((els) => els.map((el) => {
    const r = document.createRange();
    r.selectNodeContents(el);
    // (a line starts lower than the one before by most of its height; a number in a box of its own only by a pixel)
    const tops = [...r.getClientRects()].sort((x, y) => x.top - y.top);
    return { words: el.textContent!.trim(), lines: tops.filter((x, i) => !i || x.top - tops[i - 1]!.top > x.height / 2).length };
  }));
  await page.goto('/jocuri/');
  for (const width of [390, 375, 360, 320]) {
    await page.setViewportSize({ width, height: 700 });
    await expect(page.locator('[data-new-game="autostrada"] h2')).toBeVisible();
    expect((await lines('[data-new-game] h2')).filter((x) => !x.words.includes(' ') && x.lines > 1), `${width}`).toEqual([]);
  }
  await page.goto('/jocuri/profil/');
  await expect(page.locator('[data-next-medal]')).toBeVisible();
  const counts = (await lines('[data-next-medal] .tabular-nums')).filter((x) => x.words.includes('/'));
  expect(counts.length).toBeGreaterThan(0);
  expect(counts.filter((x) => x.lines > 1)).toEqual([]);
  // (and the measure does see a count that breaks)
  await page.addStyleTag({ content: '[data-next-medal] .tabular-nums > span { width: 1ch; word-break: break-all }' });
  expect((await lines('[data-next-medal] .tabular-nums')).some((x) => x.lines > 1)).toBe(true);
});

test('the adults’ pages begin at one height, and the leaf stands level with the way back', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await seed(page, 'ro');
  await page.goto('/cont/creare');
  const top = async () => (await page.locator('main section').first().boundingBox())!.y;
  const gate = await top();
  await passGate(page);
  await expect(page.locator('form')).toBeVisible();
  expect(await top()).toBe(gate);
  await page.locator('form button[type=submit]').click();
  await expect(page.locator('form [aria-invalid="true"]').first()).toBeVisible();
  expect(await top()).toBe(gate);
  const middle = (sel: string) => page.locator(sel).first().evaluate((el) => { const r = el.getBoundingClientRect(); return r.top + r.height / 2; });
  expect(Math.abs(await middle('header svg') - await middle('header a:last-of-type'))).toBeLessThanOrEqual(2);
});

test('with text twice as large on a phone on its side, the name does not hide the character', async ({ page }) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await twice(page);
  await seed(page, 'ro');
  await hasCharacter(page);
  await page.goto('/jocuri/profil/');
  const figure = page.locator('[data-poke]');
  await expect(figure).toBeVisible();
  const a = (await figure.boundingBox())!, b = (await page.locator('[data-stage] h1').boundingBox())!;
  expect(a.height).toBeGreaterThan(150);
  expect(a.x + a.width <= b.x || a.y + a.height <= b.y).toBe(true);
});

test('the search and the looks’ names are whole on the smallest phone with text twice as large', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await twice(page);
  await seed(page, 'en');
  await page.goto('/jocuri/');
  await expect(page.locator('main h1').first()).toBeAttached();
  await page.keyboard.press('Control+k');
  await expect(page.getByRole('option').first()).toBeVisible();
  expect(await page.getByRole('option').evaluateAll((els) => els.flatMap((el) => [...el.querySelectorAll('span')]).filter((s) => s.scrollWidth > s.clientWidth + 1).map((s) => s.textContent))).toEqual([]);
  await page.keyboard.type('zzqq');
  const [words, panel] = [page.locator('[data-slot="command-empty"]'), page.getByRole('dialog')];
  await expect(words).toBeVisible();
  const text = await words.evaluate((el) => { const r = document.createRange(); r.selectNodeContents(el); return r.getBoundingClientRect().bottom; });
  const box = (await panel.boundingBox())!;
  expect(text).toBeLessThanOrEqual(box.y + box.height);
  await page.keyboard.press('Escape');
  await expect(panel).toBeHidden();
  await page.getByTestId('header-settings').click();
  await expect(page.getByTestId('settings-sheet')).toBeVisible();
  await page.waitForTimeout(500);
  const over = await page.getByTestId('settings-sheet').getByRole('radiogroup').first().evaluate((g) => [...g.querySelectorAll('label')].filter((l) => {
    const r = document.createRange();
    const name = document.createTreeWalker(l, NodeFilter.SHOW_TEXT);
    while (name.nextNode()) r.selectNode(name.currentNode);
    const key = l.parentElement!.querySelector('[role=radio]') ?? document.getElementById(l.htmlFor)!;
    return r.getBoundingClientRect().right > key.getBoundingClientRect().left + 1;
  }).map((l) => l.textContent));
  expect(over).toEqual([]);
});

/** The three tiles of a won level on the narrowest phone: a long name („PICĂTURI”, „RAINDROPS”) was cut at both ends by its tile. */
test('the names of a result’s numbers stand whole in their tiles at 320 px, in every game and both languages', async ({ page }) => {
  const names = new Set<string>();
  const games = new URL('../src/games/', import.meta.url);
  for (const g of readdirSync(games)) {
    const file = new URL(`${g}/strings.ts`, games);
    if (g === 'kit' || !existsSync(file)) continue;
    const { STRINGS } = await import(file.href) as { STRINGS: Record<'ro' | 'en', { stats?: Record<string, string> }> };
    for (const l of ['ro', 'en'] as const) for (const name of Object.values(STRINGS[l].stats ?? {})) names.add(name);
  }
  expect(names.size).toBeGreaterThan(30);
  await seed(page, 'ro');
  await page.setViewportSize({ width: 320, height: 568 });
  // (the level a bot ends soonest: a flight of half a minute was as long as the whole test may take)
  await page.goto('/joaca/bucatele/nivel/u1-1?bot=1');
  await page.getByRole('button', { name: 'Start', exact: true }).click();
  const tiles = page.locator('[data-slot="level-complete"] [data-bright-surface]');
  const tile = tiles.last();
  await expect(tile).toBeVisible({ timeout: 20_000 });
  // three in a row, as narrow as they come
  await expect(tiles).toHaveCount(3);
  const cut = await tile.evaluate((el, all) => all.filter((name) => {
    el.textContent = name;
    const text = document.createRange();
    text.selectNodeContents(el);
    const t = text.getBoundingClientRect(), box = el.getBoundingClientRect();
    return t.left < box.left + 3 || t.right > box.right - 3;
  }), [...names]);
  expect(cut).toEqual([]);
});

/** Every key of a card that ends a run, on the smallest screens, with the most it can have to tell: „Ieși” lay 23 to 125 px under the edge. */
for (const [what, path, hearts, keys, words, longest] of [
  // over at once: why, how a heart comes back, three numbers, and the calm pace between its two keys
  ['an endless run', 'sarpele/fara-sfarsit/turbo', 0, 3, '[id$="why"]', 'Trei comenzi s-au stricat. Privește semnul înainte să îndoi, nu te grăbește nimeni.'],
  // lost for the fifth time: the place, the help to come and two more ways on
  ['a level lost again', 'autostrada/nivel/u2-5?open=1', 3, 4, '[id$="hint"]', 'Gazul ridică botul mașinii. Când e prea sus, ia degetul de pe gaz: mașina cade la loc pe roți. Și în aer ia degetul de pe gaz.'],
] as const) {
  test(`every key of the card of ${what} is on the smallest screens without a scroll`, async ({ page }) => {
    await seed(page, 'ro');
    await page.addInitScript((count) => localStorage.setItem('poiana.gamification.v1', JSON.stringify({ state: { data: {
      hearts: { count, regenFrom: Date.now() },
      games: { sarpele: { levels: {}, endlessBest: { turbo: 23_456 } }, autostrada: { levels: { 'u2-5': { stars: 0, bestScore: 0, completed: false, plays: 4, tries: 4, help: 0 } }, endlessBest: {} } },
    } }, version: 2 })), hearts);
    await page.setViewportSize({ width: 320, height: 568 });
    await page.goto(`/joaca/${path}`);
    await page.locator('[data-start]').click();
    const card = page.locator('[data-rest="result"] [role="dialog"]');
    await expect(card).toBeVisible({ timeout: 30_000 });
    await card.locator(words).evaluate((el, text) => { el.textContent = text; }, longest);
    await expect(card.locator('[data-keys] button')).toHaveCount(keys);
    for (const [width, height] of [[320, 568], [360, 640], [375, 667], [568, 320], [640, 360], [844, 390]] as const) {
      await page.setViewportSize({ width, height });
      await expect.poll(() => card.evaluate((el) => [el.scrollHeight - el.clientHeight, ...[...el.querySelectorAll('button')].filter((b) => {
        const r = b.getBoundingClientRect();
        return r.top < 0 || r.bottom > innerHeight || r.left < 0 || r.right > innerWidth || r.height < 44 || b.scrollWidth > b.clientWidth;
      }).map((b) => b.textContent)]), `${width}×${height}`).toEqual([0]);
    }
  });
}

/**
 * A game on a phone whose own text size is twice as large: every size is in rem, so the bar and the keys took the board's
 * room (design/ui.css, `[data-game]` under 19 of the reader's rem). The test above enlarges the page's root alone, which
 * the media queries, the phone's own way, do not see.
 */
test.describe('a game on a phone whose own text is twice as large', () => {
  const start = async (page: Page, w: number, h: number, game: string, q = '') => {
    await page.setViewportSize({ width: w, height: h });
    await twice(page);
    await seed(page, 'ro');
    await page.goto(`/joaca/${game}/nivel/u1-1${q}`);
    await expect(page.locator('[data-start]')).toBeVisible();
  };
  /** The game's keys that are cut by the screen's edges, and the pairs that lie over each other. */
  const badKeys = (page: Page) => page.locator('[data-game]').evaluate((game) => {
    const keys = [...game.querySelectorAll('button')].filter((b) => b.checkVisibility({ visibilityProperty: true, opacityProperty: true }) && b.offsetWidth > 1)
      .map((b) => ({ name: b.getAttribute('aria-label') ?? b.textContent!.trim(), r: b.getBoundingClientRect() }));
    const bad = keys.filter(({ r }) => r.left < -1 || r.top < -1 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1).map((k) => `${k.name}: cut`);
    keys.forEach((a, i) => keys.slice(i + 1).forEach((b) => {
      if (Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left) > 3 && Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top) > 3) bad.push(`${a.name} / ${b.name}`);
    }));
    return bad;
  });

  for (const [w, h] of [[320, 568], [568, 320]] as const) {
    for (const game of ['cosurile', 'eroii', 'bulele', 'sarpele']) {
      test(`${game} at ${w}×${h}: its keys are whole and apart, and the board has the room`, async ({ page }) => {
        await start(page, w, h, game);
        await page.locator('[data-start]').click();
        await expect(page.locator('[data-game] [role="dialog"]')).toBeHidden();
        await expect.poll(() => badKeys(page)).toEqual([]);
        const board = (await page.locator('[data-board-box]').boundingBox())!;
        expect(board.height / h).toBeGreaterThan(w < h ? 0.42 : 0.75);
        for (const basket of await page.locator('[data-basket]').all()) expect((await basket.boundingBox())!.width).toBeGreaterThanOrEqual(44);
      });
    }

    // (Goana's chooser of who runs stood before the goal)
    for (const game of ['cosurile', 'goana']) test(`the start panel of ${game} at ${w}×${h}: under „Vrei sunet?” the level’s name and its goal are seen`, async ({ page }) => {
      await start(page, w, h, game);
      await expect(page.locator('[data-sound-ask]')).toBeVisible();
      const seen = () => page.locator('[data-rest="start"] [role="dialog"]').evaluate((panel) => {
        const box = [...panel.querySelectorAll('*')].find((e) => getComputedStyle(e).overflowY === 'auto')!.getBoundingClientRect();
        const line = panel.querySelector('ul li > span:last-child')!;
        const words = document.createRange(); words.selectNodeContents(line);
        const first = words.getClientRects()[0]!, name = panel.querySelector('h2')!.getBoundingClientRect();
        return name.top >= box.top && name.bottom <= box.bottom && first.top >= box.top && first.bottom <= box.bottom;
      });
      await expect.poll(seen).toBe(true);
      const lowest = () => page.locator('[data-rest="start"] button:visible').evaluateAll((keys) => Math.min(...keys.map((k) => k.getBoundingClientRect().height)));
      await expect.poll(lowest).toBeGreaterThanOrEqual(44);
      await page.getByRole('button', { name: 'Cum se joacă' }).click(); // (the whole card too, with its choosers)
      await expect.poll(seen).toBe(true);
      await expect.poll(lowest).toBeGreaterThanOrEqual(44);
    });

    test(`a level won at ${w}×${h}: the way on is seen without a scroll`, async ({ page }) => {
      await start(page, w, h, 'sarpele', '?bot=1');
      await page.locator('[data-start]').click();
      const next = page.locator('[data-rest="result"]').getByRole('button', { name: 'Nivelul următor' });
      await expect(next).toBeVisible({ timeout: 120_000 });
      await expect(next).toBeInViewport({ ratio: 1 });
    });
  }

  test('Eroii on its side: how many are on the grid is not under the wheel of families', async ({ page }) => {
    await start(page, 568, 320, 'eroii');
    await page.locator('[data-start]').click();
    const count = page.locator('[data-place] h2 .tabular-nums');
    await expect(count).toBeVisible();
    const a = (await count.boundingBox())!, b = (await page.locator('[data-place] h2').locator('xpath=../following-sibling::*[1]').boundingBox())!;
    expect(a.x + a.width).toBeLessThanOrEqual(b.x + 1);
  });

  test('Bucățele: the line that says what to do is whole in its bubble', async ({ page }) => {
    await start(page, 320, 568, 'bucatele');
    await page.locator('[data-start]').click();
    const line = page.locator('[data-line]').first();
    await expect(line).toBeVisible();
    expect(await line.evaluate((el) => {
      const words = document.createRange(); words.selectNodeContents(el);
      const r = el.getBoundingClientRect(), t = words.getBoundingClientRect();
      return t.top >= r.top && t.bottom <= r.bottom;
    })).toBe(true);
  });

  test('the numbers in a start panel, a look’s stars and a boost’s price, are not broken into digits', async ({ page }) => {
    const broken = () => page.locator('[data-rest="start"] [role="dialog"]').evaluate((panel) => {
      const words = document.createTreeWalker(panel, NodeFilter.SHOW_TEXT), out: string[] = [];
      while (words.nextNode()) {
        const n = words.currentNode, r = document.createRange(); r.selectNodeContents(n);
        if (/^\d+$/.test(n.textContent!.trim()) && !n.parentElement!.closest('.sr-only') && new Set([...r.getClientRects()].map((x) => Math.round(x.top))).size > 1) out.push(n.textContent!);
      }
      return out;
    });
    await start(page, 390, 844, 'istetii');
    expect(await broken()).toEqual([]);
    await page.goto('/joaca/sarpele/fara-sfarsit/turbo');
    await expect(page.locator('[data-start]')).toBeVisible();
    expect(await broken()).toEqual([]);
  });

  for (const [w, h, room] of [[320, 568, 250], [568, 320, 110]] as const) {
    test(`Turnirul at ${w}×${h}: the maker of a champion shows its choices between its name and its key`, async ({ page }) => {
      await start(page, w, h, 'turnirul');
      await page.locator('[data-start]').click();
      const maker = page.getByRole('dialog', { name: 'Fă-ți campionul' });
      const ready = maker.getByRole('button', { name: 'Gata, la buștean!' });
      await expect(ready).toBeInViewport({ ratio: 1 });
      await expect.poll(async () => {
        const [key, title] = [(await ready.boundingBox())!, (await maker.getByRole('heading').first().boundingBox())!];
        return key.y - (title.y + title.height);
      }).toBeGreaterThan(room);
    });
  }
});

test('the start card on a low phone: the goal and the little pictures of what comes together are seen at once, with „Vrei sunet?” beside START', async ({ page }) => {
  await seed(page, 'ro');
  for (const [w, h] of [[844, 390], [568, 320], [360, 640]] as const) {
    await page.setViewportSize({ width: w, height: h });
    for (const [game, level] of [['livada', 'u1-3'], ['zidul', 'u1-5'], ['dealuri', 'u2-3']] as const) {
      await page.goto(`/joaca/${game}/nivel/${level}?open=1`);
      const card = page.getByRole('dialog');
      await expect(card.locator('[data-sound-ask]')).toBeInViewport({ ratio: 1 });
      await expect(card.locator('[data-start]')).toBeInViewport({ ratio: 1 });
      await expect(card.locator('ul[id$="goal"] > li').first(), `${game} ${w}×${h}`).toBeInViewport({ ratio: 0.95 });
      await expect(card.locator('[data-lesson]').first(), `${game} ${w}×${h}`).toBeInViewport({ ratio: 0.95 });
    }
  }
});

// (the levels with the most to say; the friend, the badge on a line of its own and the gaps took the room of the last goals)
for (const [w, h, text, levels] of [
  [568, 320, 16, ['turnirul u1-8', 'istetii u1-8', 'eroii u1-8', 'dealuri u2-3', 'dealuri u2-8', 'livada u2-3', 'baia u3-8', 'cuvintel u3-8']],
  // (a little taller, where the smallest phone showed them all and this one did not)
  [640, 360, 16, ['istetii u2-3', 'dealuri u2-3', 'baia u3-8', 'culesul u3-8', 'turnirul u3-8', 'cuvintel u3-8']],
  [667, 375, 24, ['sarpele u1-8', 'racheta u1-8', 'norisor u1-8', 'autostrada u3-8', 'dealuri u2-8', 'culesul u3-8', 'baia u3-8']],
] as const) {
  for (const level of levels) {
    test(`every goal of a level is whole on its start card without a scroll: ${level}, ${w}×${h} with letters of ${text} px`, async ({ page }) => {
      await page.setViewportSize({ width: w, height: h });
      await (await page.context().newCDPSession(page)).send('Page.setFontSizes', { fontSizes: { standard: text, fixed: 13 } });
      await seed(page, 'ro');
      const [game, id] = level.split(' ');
      await page.goto(`/joaca/${game}/nivel/${id}?open=1`);
      await page.getByRole('button', { name: 'Cum se joacă' }).click(); // (the whole card, as after the first win in the game)
      await expect(page.locator('[data-sound-ask]')).toBeInViewport({ ratio: 1 });
      for (const goal of await page.locator('ul[id$="goal"] > li').all()) await expect(goal).toBeInViewport({ ratio: 0.98 });
      await expect(page.getByRole('dialog').getByRole('heading').first()).toBeInViewport({ ratio: 1 });
    });
  }
}

test('the marks above and under the capitals of a level’s name are whole in the bar of a phone on its side', async ({ page }) => {
  await seed(page, 'ro');
  for (const [w, h] of [[844, 390], [667, 375]] as const) {
    await page.setViewportSize({ width: w, height: h });
    await page.goto('/joaca/cartitele/nivel/u2-2?open=1');
    await expect(page.locator('[data-hud-name]')).toHaveText('Cârtița cu oală');
    // how far „ÂȚ” of this font stands out of the box that cuts the name off (the font asked at a size where nothing is rounded)
    const out = await page.locator('[data-hud-name]').evaluate(async (el) => {
      const css = getComputedStyle(el);
      const pen = document.createElement('canvas').getContext('2d')!;
      pen.font = `${css.fontWeight} 1000px ${css.fontFamily}`;
      const ink = pen.measureText('ÂȚ');
      const em = parseFloat(css.fontSize);
      const gap = (parseFloat(css.lineHeight) / em - (ink.fontBoundingBoxAscent + ink.fontBoundingBoxDescent) / 1000) / 2;
      return [ink.actualBoundingBoxAscent - ink.fontBoundingBoxAscent, ink.actualBoundingBoxDescent - ink.fontBoundingBoxDescent]
        .map((over, i) => (over / 1000 - gap) * em - parseFloat(i ? css.paddingBottom : css.paddingTop));
    });
    expect(Math.max(...out), `${w}×${h}: ${out}`).toBeLessThanOrEqual(0);
  }
});

test('a game keeps its own sizes with the text at its ordinary size, on the smallest phone too', async ({ page }) => {
  await seed(page, 'ro');
  for (const [w, h] of [[320, 568], [568, 320]] as const) {
    await page.setViewportSize({ width: w, height: h });
    await page.goto('/joaca/sarpele/nivel/u1-1');
    await expect(page.locator('[data-start]')).toBeVisible();
    expect(await page.locator('[data-game]').evaluate((g) => ['--play', '--spacing', '--text-xs'].map((v) => getComputedStyle(g).getPropertyValue(v).trim().replace(/^0/, '')))).toEqual(['', '.25rem', '.75rem']);
  }
});
