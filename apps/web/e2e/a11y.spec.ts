import { test, expect, type Page } from '@playwright/test';
import { seriousViolations as axe } from './support/axe';
import { act, idle, openLevel, success } from './support/play';

/**
 * doc 11 §C.9 and doc 14 §3: axe on every shell screen (in each colour theme), on one level per engine in `playing`
 * and in `success`, and keyboard-only completion of nav-01 and bal-01. Desktop only: the touch projects run the
 * screens' own axe checks in launch, progress and classroom specs. The later games' levels are checked by axe in all
 * three themes, in play and in success, in their own specs (pietrele-lui-tup, margelele-lui-martinel, cuvintele-ilincai).
 */
test.skip(() => test.info().project.name !== 'desktop', 'a11y runs on the desktop project');

const seed = (page: Page, state: Record<string, unknown>) => page.addInitScript((s) => {
  localStorage.setItem('poiana.settings.v1', JSON.stringify({ state: { classroomPromptSeen: true, ...s }, version: 1 }));
}, state);

const SCREENS: Array<[string, string, (p: Page) => Promise<void>]> = [
  ['welcome', '/', (p) => expect(p.getByRole('heading', { level: 1 })).toBeVisible()],
  ['library', '/jocuri', (p) => expect(p.getByRole('heading', { name: 'Jocuri' })).toBeVisible()],
  ['details: Țup', '/jocuri/drumul-lui-tup', (p) => expect(p.getByRole('heading', { level: 1 })).toBeVisible()],
  ['details: Martinel', '/jocuri/balanta-lui-martinel', (p) => expect(p.getByRole('heading', { level: 1 })).toBeVisible()],
  ['details: Pietrele lui Țup', '/jocuri/pietrele-lui-tup', (p) => expect(p.getByRole('heading', { level: 1 })).toBeVisible()],
  ['details: Mărgelele lui Martinel', '/jocuri/margelele-lui-martinel', (p) => expect(p.getByRole('heading', { level: 1 })).toBeVisible()],
  ['details: Cuvintele Ilincăi', '/jocuri/cuvintele-ilincai', (p) => expect(p.getByRole('heading', { level: 1 })).toBeVisible()],
  ['album', '/album', (p) => expect(p.getByRole('heading', { level: 1 })).toBeVisible()],
  ['report', '/progres', (p) => expect(p.getByRole('heading', { level: 1 })).toBeVisible()],
  ['not found', '/nu-exista', (p) => expect(p.getByText('Pagina aceasta nu există.')).toBeVisible()],
  ['settings with diagnostics', '/jocuri?diag=1', (p) => expect(p.getByTestId('diagnostics')).toBeVisible()],
];

for (const theme of ['light', 'dark', 'contrast'] as const) {
  for (const [name, url, ready] of SCREENS) {
    test(`axe: ${name} (${theme})`, async ({ page }) => {
      await seed(page, { theme, welcomed: url !== '/' });
      await page.goto(url);
      await ready(page);
      await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
      expect(await axe(page)).toEqual([]);
    });
  }
}

for (const [game, id] of [['drumul-lui-tup', 'nav-01'], ['balanta-lui-martinel', 'bal-01']] as const) {
  test(`axe: ${id} in playing and in success`, async ({ page }) => {
    await seed(page, { welcomed: true });
    await openLevel(page, game, id);
    await idle(page);
    expect(await axe(page)).toEqual([]);
    if (id === 'nav-01') for (let i = 0; i < 2; i++) await act(page, () => page.keyboard.press('ArrowRight'));
    else {
      await page.getByTestId('item-T1').focus();
      await page.keyboard.press('Enter');
      await act(page, () => page.keyboard.press('ArrowRight'));
    }
    await success(page);
    expect(await axe(page)).toEqual([]);
  });
}

/** Moves focus with Tab only until the element with this test id has it. */
async function tabTo(page: Page, testId: string, max = 60) {
  for (let i = 0; i < max; i++) {
    await page.keyboard.press('Tab');
    if (await page.evaluate((t) => document.activeElement?.closest('[data-testid]')?.getAttribute('data-testid') === t, testId)) return;
  }
  throw new Error(`Tab never reached ${testId}`);
}

/** Opens a level from the game page with the keyboard only; the intro is not skipped (a skip needs a tap). */
async function launchByKeyboard(page: Page, game: string, levelId: string) {
  await seed(page, { welcomed: true });
  await page.goto(`/jocuri/${game}`);
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await tabTo(page, `level-node-${levelId}`);
  await page.keyboard.press('Enter');
  const host = page.getByTestId('host-state');
  await expect(host).toBeAttached({ timeout: 15_000 });
  await expect.poll(async () => (await host.getAttribute('data-phase')) === 'playing' ? 'playing' : await host.getAttribute('data-intro'), { timeout: 15_000 }).toMatch(/gate|skippable|playing/);
  if ((await host.getAttribute('data-intro')) === 'gate') { await tabTo(page, 'start-gate'); await page.keyboard.press('Enter'); }
  await expect(host).toHaveAttribute('data-phase', 'playing', { timeout: 30_000 });
}

test('keyboard only: nav-01 from the game page to the success overlay', async ({ page }) => {
  test.setTimeout(60_000);
  await launchByKeyboard(page, 'drumul-lui-tup', 'nav-01');
  await tabTo(page, 'command-block-right');
  await act(page, () => page.keyboard.press('Enter'));
  await act(page, () => page.keyboard.press('Enter'));
  await success(page);
  // the dialog takes focus, never a button on its own (D-122); Tab reaches „Mai departe” first
  await expect(page.getByTestId('success-overlay')).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(page.getByTestId('success-primary')).toBeFocused();
});

test('keyboard only: bal-01 from the game page to the success overlay', async ({ page }) => {
  test.setTimeout(60_000);
  await launchByKeyboard(page, 'balanta-lui-martinel', 'bal-01');
  await tabTo(page, 'item-T1');
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('item-T1')).toHaveAttribute('data-state', 'selected');
  await act(page, () => page.keyboard.press('ArrowRight'));
  await success(page);
  // the dialog takes focus, never a button on its own (D-122); Tab reaches „Mai departe” first
  await expect(page.getByTestId('success-overlay')).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(page.getByTestId('success-primary')).toBeFocused();
});
