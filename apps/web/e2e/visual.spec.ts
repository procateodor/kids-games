import { test, expect, type Page } from '@playwright/test';
import { idle, openLevel, success, tapMove } from './support/play';

/**
 * doc 14 §1 visual regression: library per theme, one frame per engine at rest, and the scale at d = 0, 1, 5 and
 * held. Baselines must come from one pinned browser image (DECISIONS.md D-010, D-027, D-056): font rasterisation
 * differs between machines, so this spec runs only with E2E_VISUAL=1, in that image, and its baselines are
 * committed only in commits whose message starts with `visual:` (doc 14 §4).
 */
test.skip(() => !process.env.E2E_VISUAL || test.info().project.name !== 'desktop', 'visual baselines: E2E_VISUAL=1, desktop, pinned image');

const seed = (page: Page, theme: string) => page.addInitScript((t) => {
  localStorage.setItem('poiana.settings.v1', JSON.stringify({ state: { welcomed: true, classroomPromptSeen: true, theme: t }, version: 1 }));
}, theme);
const shot = { animations: 'disabled' as const, maxDiffPixelRatio: 0.002 };
// No service worker: the offline chip and the „ready” toast change with the precache's timing, not with the design.
test.use({ serviceWorkers: 'block' });

for (const theme of ['light', 'dark', 'contrast']) {
  test(`library (${theme})`, async ({ page }) => {
    await seed(page, theme);
    await page.goto('/jocuri');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(page).toHaveScreenshot(`library-${theme}.png`, shot);
  });
}

for (const [game, id] of [['drumul-lui-tup', 'nav-10'], ['balanta-lui-martinel', 'bal-09'], ['pietrele-lui-tup', 'sir-03'],
  ['margelele-lui-martinel', 'mod-03'], ['cuvintele-ilincai', 'sil-03']] as const) {
  test(`${id} at rest`, async ({ page }) => {
    await seed(page, 'light');
    await openLevel(page, game, id, '?perf=normal');
    await idle(page);
    await expect(page.getByTestId('stage')).toHaveScreenshot(`${id}-rest.png`, shot);
  });
}


test('the scale at d = 1 (bal-01 at start) and d = 0 (bal-01 balanced)', async ({ page }) => {
  await seed(page, 'light');
  await openLevel(page, 'balanta-lui-martinel', 'bal-01', '?perf=normal');
  await idle(page);
  await expect(page.getByTestId('stage')).toHaveScreenshot('scale-d1.png', shot);
  await tapMove(page, 'T1', 'pan:right');
  await page.waitForTimeout(1600);                                       // the spring is at rest within 1.3 s
  await expect(page.getByTestId('stage')).toHaveScreenshot('scale-d0.png', { ...shot, mask: [page.getByTestId('success-overlay')] });
  await success(page);
});

test('the scale at d = 5 (bal-03 at start)', async ({ page }) => {
  await seed(page, 'light');
  await openLevel(page, 'balanta-lui-martinel', 'bal-03', '?perf=normal');
  await idle(page);
  await expect(page.getByTestId('stage')).toHaveScreenshot('scale-d5.png', shot);
});

test('the scale held with unequal pans (bal-08, a block placed, not weighed)', async ({ page }) => {
  await seed(page, 'light');
  await openLevel(page, 'balanta-lui-martinel', 'bal-08', '?perf=normal');
  await idle(page);
  const first = await page.locator('[data-testid^="item-T"]').first().getAttribute('data-testid');
  await tapMove(page, first!.slice(5), 'pan:right');
  await expect(page.getByTestId('stage')).toHaveScreenshot('scale-held.png', shot);
});
