import { seriousViolations as axe } from './support/axe';
import { test, expect, type Page } from '@playwright/test';
import { existsSync } from 'node:fs';
import { act, idle, openLevel } from './support/play';
import { auditTargets } from '../src/dev/auditTargets';
import { LEVELS } from './support/catalog';

/**
 * Phase 8 (doc 13): classroom mode on an interactive board, at 1920 × 1080 and 3840 × 2160 with touch. These run in
 * the `whiteboard` project only; the reach and size audit runs over every level.
 */
const NAV = 'drumul-lui-tup';
const BAL = 'balanta-lui-martinel';
const LOCAL_CHROMIUM = process.env.PW_CHROMIUM ?? '/opt/pw-browsers/chromium';
const exe = existsSync(LOCAL_CHROMIUM) ? { executablePath: LOCAL_CHROMIUM } : {};

test.use({ launchOptions: { ...exe, args: ['--autoplay-policy=no-user-gesture-required'] } });
test.beforeEach(({ browserName }, info) => { test.skip(browserName !== 'chromium' || info.project.name !== 'whiteboard', 'board tests run in the whiteboard project'); });

const classroom = (page: Page, extra: Record<string, unknown> = {}) => page.addInitScript((s) => {
  if (!sessionStorage.getItem('seeded')) {
    localStorage.setItem('poiana.settings.v1', JSON.stringify({ state: { welcomed: true, classroomMode: true, classroomPromptSeen: true, ...s }, version: 1 }));
    sessionStorage.setItem('seeded', '1');
  }
}, extra);
const host = (page: Page) => page.getByTestId('host-state');
const stagePoint = async (page: Page, x: number, y: number) => {
  const b = (await page.getByTestId('stage').boundingBox())!;
  const k = b.width / 1600;
  return { x: b.x + x * k, y: b.y + y * k };
};
const centre = async (page: Page, testId: string) => {
  const b = (await page.getByTestId(testId).boundingBox())!;
  return { x: b.x + b.width / 2, y: b.y + b.height / 2 };
};

for (const viewport of [{ width: 1920, height: 1080 }, { width: 3840, height: 2160 }]) {
  test.describe(`board ${viewport.width}×${viewport.height}`, () => {
    test.use({ viewport, hasTouch: true });

    test('one tap from the library to playing, within 22 s of opening the app and 12 s of the tap (intro not skipped)', async ({ page }) => {
      test.setTimeout(90_000);
      await classroom(page);
      await page.goto('/jocuri');                                     // first visit fills the caches
      await page.waitForLoadState('networkidle');
      const opened = Date.now();
      await page.goto('/jocuri');                                     // cached load
      const launch = page.getByTestId(`quick-launch-${NAV}`);
      await expect(launch).toBeVisible();
      await expect(page.locator('html')).toHaveAttribute('data-classroom', 'true');
      const box = (await launch.boundingBox())!;
      const tapped = Date.now();
      await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
      let gate = false;
      await expect.poll(async () => {
        if ((await host(page).count()) && (await host(page).getAttribute('data-intro')) === 'gate') gate = true;
        return (await host(page).count()) ? host(page).getAttribute('data-phase') : 'none';
      }, { timeout: 22_000, intervals: [100] }).toBe('playing');
      const now = Date.now();
      expect(gate, 'a second tap (start gate) was needed').toBe(false);
      expect(now - tapped).toBeLessThanOrEqual(12_000);
      expect(now - opened).toBeLessThanOrEqual(22_000);
    });

    test('the teacher bar opens with touch and with Escape, and closes with Escape', async ({ page }) => {
      await classroom(page);
      await openLevel(page, NAV, 'nav-02');
      const h = await centre(page, 'hud-teacher');
      await page.touchscreen.tap(h.x, h.y);
      await expect(page.getByTestId('teacher-bar')).toBeVisible();
      expect((await page.evaluate(auditTargets)).violations).toEqual([]);
      await page.keyboard.press('Escape');
      await expect(page.getByTestId('teacher-bar')).toBeHidden();
      await page.keyboard.press('Escape');
      await expect(page.getByTestId('teacher-bar')).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(page.getByTestId('teacher-bar')).toBeHidden();
    });

    test('a second simultaneous touch does not interrupt a drag', async ({ page }) => {
      await classroom(page);
      await openLevel(page, BAL, 'bal-04');
      await idle(page);
      const cdp = await page.context().newCDPSession(page);
      const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', points: Array<{ x: number; y: number; id: number }>) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: points });
      const from = await centre(page, 'item-R5');
      const other = await stagePoint(page, 300, 780);
      const to = await stagePoint(page, 1240, 800);
      const before = Number(await host(page).getAttribute('data-accepted'));
      await touch('touchStart', [{ ...from, id: 1 }]);
      for (let i = 1; i <= 4; i++) await touch('touchMove', [{ x: from.x + i * 10, y: from.y + i * 10, id: 1 }]);
      const mid = { x: from.x + 40, y: from.y + 40 };
      await touch('touchStart', [{ ...mid, id: 1 }, { ...other, id: 2 }]);                 // a sleeve lands
      await touch('touchMove', [{ ...mid, id: 1 }, { x: other.x + 30, y: other.y, id: 2 }]);
      await touch('touchEnd', [{ x: other.x + 30, y: other.y, id: 2 }]);                  // and leaves (CDP releases the points named)
      for (let i = 1; i <= 10; i++) await touch('touchMove', [{ x: mid.x + ((to.x - mid.x) * i) / 10, y: mid.y + ((to.y - mid.y) * i) / 10, id: 1 }]);
      await touch('touchEnd', [{ ...to, id: 1 }]);
      await expect(page.getByTestId('item-R5').locator('[data-place]')).toHaveAttribute('data-place', 'tray');
      await expect(host(page)).toHaveAttribute('data-accepted', String(before + 1));
      await expect(page.locator('[data-testid^="item-"][data-state="selected"]')).toHaveCount(0);
    });

    test('with one hand resting on the stage, a tap elsewhere still works', async ({ page }) => {
      await classroom(page);
      await openLevel(page, NAV, 'nav-01');
      await idle(page);
      const cdp = await page.context().newCDPSession(page);
      const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', points: Array<{ x: number; y: number; id: number }>) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: points });
      const rest = await stagePoint(page, 300, 820);
      const right = await centre(page, 'command-block-right');
      await act(page, async () => {
        await touch('touchStart', [{ ...rest, id: 1 }]);
        await touch('touchStart', [{ ...rest, id: 1 }, { ...right, id: 2 }]);
        await touch('touchEnd', [{ ...right, id: 2 }]);                                     // the tap is released; the hand stays
      });
      await expect(page.getByTestId('tup')).toHaveAttribute('data-cell', /^1,/);
      await touch('touchEnd', [{ ...rest, id: 1 }]);
    });
  });
}

test('classroom mode: nothing is spoken unprompted; a due struggle hint makes the Hint button pulse', async ({ page }) => {
  test.setTimeout(90_000);
  await classroom(page, { muted: false });                            // sound starts off (D-119): the teacher turned it on
  await openLevel(page, NAV, 'nav-11');
  await page.evaluate(() => { (window as { __poianaAudioLog?: string[] }).__poianaAudioLog = []; });
  for (let run = 0; run < 2; run++) {
    if (run === 0) await act(page, () => page.getByTestId('item-command:right').click());
    await act(page, () => page.getByTestId('run-button').click());
  }
  await page.waitForTimeout(10_000);                                  // past the 9 s idle hint
  const log = await page.evaluate(() => (window as { __poianaAudioLog?: string[] }).__poianaAudioLog ?? []);
  expect(log.filter((id) => id.startsWith('nav-11.hint')), log.join(' ')).toEqual([]);
  await expect(page.getByTestId('hint-bubble')).toHaveCount(0);
  await expect(page.getByTestId('hud-hint')).toHaveClass(/pulsing/);
  await page.keyboard.press('h');                                      // the teacher decides (H = the Hint button): now it is shown and spoken
  await expect(page.getByTestId('hint-bubble')).toBeVisible();
  await expect.poll(() => page.evaluate(() => (window as { __poianaAudioLog?: string[] }).__poianaAudioLog ?? [])).toContain('nav-11.hint-1');
});

test.describe('reach rule and target sizes on every level', () => {
  // every level of the two games (D-120)
  const levels = LEVELS.filter((l) => l.gameId === NAV || l.gameId === BAL).map((l) => [l.gameId, l.id] as [string, string]);
  for (const [game, id] of levels) {
    test(`${id}: no child control above y 380, sizes per doc 05 §7`, async ({ page }) => {
      await openLevel(page, game, id);
      await idle(page);
      const { violations, targets } = await page.evaluate(auditTargets);
      expect(violations).toEqual([]);
      expect(targets.length).toBeGreaterThan(0);
    });
  }

  test('the reach overlay (?reach=1) and the success overlay report nothing', async ({ page }) => {
    await openLevel(page, NAV, 'nav-01', '?reach=1');
    await idle(page);
    await expect(page.getByTestId('reach-overlay')).toHaveAttribute('data-violations', '0', { timeout: 5_000 });
    for (let i = 0; i < 2; i++) await act(page, () => page.getByTestId('command-block-right').click());
    await expect(page.getByTestId('success-primary')).toBeVisible({ timeout: 10_000 });
    await page.waitForTimeout(1200);
    expect((await page.evaluate(auditTargets)).violations).toEqual([]);
    await expect(page.getByTestId('reach-overlay')).toHaveAttribute('data-violations', '0');
  });
});

test('a wide touch screen is offered classroom mode once; accepting turns it on', async ({ page }) => {
  await page.addInitScript(() => {
    if (!sessionStorage.getItem('seeded')) {
      localStorage.setItem('poiana.settings.v1', JSON.stringify({ state: { welcomed: true }, version: 1 }));
      sessionStorage.setItem('seeded', '1');
    }
  });
  await page.goto('/jocuri');
  const coarse = await page.evaluate(() => matchMedia('(pointer: coarse)').matches);
  test.skip(!coarse, 'this browser does not report a coarse pointer');
  await expect(page.getByRole('dialog', { name: 'Sunteți la o tablă interactivă?' })).toBeVisible();
  await page.waitForTimeout(500);                                   // past the modal's entrance fade
  expect(await axe(page)).toEqual([]);
  await page.getByTestId('classroom-accept').click();
  await expect(page.locator('html')).toHaveAttribute('data-classroom', 'true');
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Jocuri' })).toBeVisible();
  await expect(page.getByRole('dialog')).toHaveCount(0);
});
