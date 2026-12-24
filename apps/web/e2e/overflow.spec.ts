import { test, expect, type Page } from '@playwright/test';
import { controlsPastPadding, textOverflows } from './support/overflow';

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

const SHELL = ['/jocuri', '/jocuri/sarpele/', '/jocuri/autostrada/', '/jocuri/racheta/', '/jocuri/dealuri/', '/jocuri/bolidul/', '/jocuri/norisor/', '/jocuri/perechile/', '/jocuri/goana/', '/jocuri/peticele/', '/jocuri/cosurile/', '/jocuri/zidul/', '/jocuri/cartitele/', '/jocuri/culesul/', '/jocuri/livada/', '/jocuri/turnul/', '/jocuri/bulele/', '/jocuri/baia/', '/jocuri/camara/', '/jocuri/istetii/', '/jocuri/paznicii/', '/jocuri/turnirul/', '/jocuri/stropii/', '/jocuri/eroii/', '/jocuri/catesunt/', '/jocuri/bucatele/', '/jocuri/clasament/', '/jocuri/misiuni/', '/nu-exista'];

for (const [label, locale, q] of [['English', 'en', ''], ['pseudo', 'ro', '?pseudo=1']] as const) {
  for (const [w, h] of [[1024, 768], [1920, 1080]] as const) {
    test.describe(`${label} at ${w}×${h}`, () => {
      test.use({ viewport: { width: w, height: h } });
      const exempt = q ? DESIGNED_TRUNCATION : [];
      for (const path of SHELL) {
        test(`shell ${path}`, async ({ page }) => {
          await seed(page, locale);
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
 * Phones, both languages: the pages and the panels a child or a parent opens on them. Nothing is cut or spills, and no key
 * passes the padding of what holds it (the filters' two keys did, at 390 px; two games' names were cut at 320 px).
 */
const PHONE_PAGES = ['/', '/jocuri/', '/jocuri/sarpele/', '/jocuri/paznicii/', '/jocuri/clasament/', '/jocuri/misiuni/', '/nu-exista'];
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
        for (const path of PHONE_PAGES) {
          await test.step(path, async () => {
            await page.goto(path);
            await expect(page.locator('main h1').first()).toBeVisible();
            await fits(page);
          });
        }
      });
      test('the filters, with some on', async ({ page }) => {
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
for (const [w, h] of [[390, 844], [844, 390]] as const) {
  test.describe(`text twice as large, ${w}×${h}`, () => {
    test.use({ viewport: { width: w, height: h } });
    test('the pages', async ({ page }) => {
      const cdp = await page.context().newCDPSession(page);
      await cdp.send('Page.setFontSizes', { fontSizes: { standard: 32, fixed: 26 } });
      await seed(page, 'ro');
      for (const path of ['/', '/jocuri/', '/jocuri/sarpele/', '/jocuri/clasament/', '/jocuri/misiuni/', '/nu-exista']) {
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
      await page.goto('/jocuri/');
      await page.getByTestId('header-settings').click();
      await expect(page.getByRole('dialog')).toBeVisible();
      await page.waitForTimeout(500);
      const body = page.locator('[data-slot="sheet-body"]');
      expect(await body.evaluate((el) => [...el.querySelectorAll('section')].filter((s) => s.checkVisibility())
        .flatMap((s) => { const right = s.getBoundingClientRect().right; return [...s.querySelectorAll('[role=radio], [role=switch]')].filter((k) => k.getBoundingClientRect().right > right).map((k) => k.textContent || k.id); }))).toEqual([]);
      await page.getByRole('button', { name: /^Șterge progresul/ }).click();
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
