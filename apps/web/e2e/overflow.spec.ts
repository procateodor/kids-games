import { test, expect, type Page } from '@playwright/test';
import { textOverflows } from './support/overflow';
import { act, openLevel, success } from './support/play';

/**
 * doc 14 §8.3: no text overflows in English or in the pseudo-locale (accented, bracketed, about 40 % longer, over
 * Romanian), at 1024 × 768 and 1920 × 1080. Desktop project only; the viewport is set per test.
 */
test.skip(() => test.info().project.name !== 'desktop', 'overflow runs on the desktop project');

const seed = (page: Page, locale: 'ro' | 'en') => page.addInitScript((l) => {
  localStorage.setItem('poiana.settings.v1', JSON.stringify({ state: { welcomed: true, classroomPromptSeen: true, locale: l }, version: 1 }));
}, locale);

/**
 * Two places truncate by design, with limits the content validator enforces on real text (doc 12 §C.5: the
 * instruction is one line, 44 or 36 units, its width checked on font metrics; doc 12 LevelNode: a title is two lines
 * under the node, at most 28 characters, with the full title in the info card and the level table). The pseudo-
 * locale's 40 % padding exceeds both limits on purpose, so they are checked in English only.
 */
// Both carry `data-truncate` (InstructionBanner's text, LevelNode's title).
const DESIGNED_TRUNCATION = ['[data-truncate]'];

const SHELL = ['/jocuri', '/jocuri/drumul-lui-tup', '/jocuri/balanta-lui-martinel', '/jocuri/pietrele-lui-tup', '/jocuri/margelele-lui-martinel',
  '/jocuri/cuvintele-ilincai', '/album', '/progres', '/nu-exista'];
/** One level per engine, in the older band where the instructions are longest. */
const LEVELS = [['drumul-lui-tup', 'nav-10'], ['balanta-lui-martinel', 'bal-13'], ['pietrele-lui-tup', 'sir-12'],
  ['margelele-lui-martinel', 'mod-12'], ['cuvintele-ilincai', 'sil-12']] as const;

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
        await expect(page.getByRole('dialog')).toBeVisible();
        await page.waitForTimeout(600);
        expect(await textOverflows(page, exempt)).toEqual([]);
      });
      for (const [game, id] of LEVELS) {
        test(`level ${id}`, async ({ page }) => {
          await seed(page, locale);
          await openLevel(page, game, id, q);
          expect(await textOverflows(page, exempt)).toEqual([]);
        });
      }
      test('success overlay', async ({ page }) => {
        await seed(page, locale);
        await openLevel(page, 'drumul-lui-tup', 'nav-01', q);
        for (let i = 0; i < 2; i++) await act(page, () => page.keyboard.press('ArrowRight'));
        await success(page);
        await page.waitForTimeout(800);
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
    await expect(page.getByRole('dialog')).toBeVisible();
    await page.waitForTimeout(600);
    expect(await textOverflows(page)).toEqual([]);
  });
});
