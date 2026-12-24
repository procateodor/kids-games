import { test, expect, type Page } from '@playwright/test';
import { textOverflows } from './support/overflow';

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
      await expect(page.getByRole('heading', { name: 'Ai rămas fără inimi' })).toBeVisible();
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
