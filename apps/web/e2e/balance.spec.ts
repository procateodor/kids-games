import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { act, idle, openLevel, success, tapMove } from './support/play';

const G = 'balanta-lui-martinel';
const ribbonSign = (page: Page) => page.getByTestId('ribbon');

test('bal-01 by touch: one apple on the empty pan balances the scale', async ({ browser }) => {
  const ctx = await browser.newContext({ hasTouch: true, viewport: { width: 1280, height: 800 } });
  const page = await ctx.newPage();
  await openLevel(page, G, 'bal-01');
  await idle(page);
  const item = (await page.getByTestId('item-T1').boundingBox())!;
  await page.touchscreen.tap(item.x + item.width / 2, item.y + item.height / 2);
  await expect(page.getByTestId('item-T1')).toHaveAttribute('data-state', 'selected');
  await act(page, () => page.getByTestId('zone-pan:right').getByRole('button').evaluate((b: HTMLElement) => b.click()));
  await success(page);
  await ctx.close();
});

test('bal-04 by dragging two apples off the pan', async ({ page }) => {
  await openLevel(page, G, 'bal-04');
  for (const id of ['R5', 'R4']) {
    await idle(page);
    const a = (await page.getByTestId(`item-${id}`).boundingBox())!;
    const tray = (await page.getByTestId('zone-tray').boundingBox())!;
    await act(page, async () => {
      await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2);
      await page.mouse.down();
      await page.mouse.move(a.x + a.width / 2 + 20, a.y + a.height / 2 + 20, { steps: 4 });
      await page.mouse.move(tray.x + 120, tray.y + 40, { steps: 10 });
      await page.mouse.up();
    });
  }
  await success(page);
});

test('bal-08: a failed weighing keeps the blocks, then a correct one wins', async ({ page }) => {
  await openLevel(page, G, 'bal-08');
  await tapMove(page, 'T1', 'pan:right');
  await tapMove(page, 'T2', 'pan:right');
  await act(page, () => page.getByTestId('weigh-button').click());
  await expect(page.getByTestId('retry-nudge')).toBeVisible();
  await idle(page);
  await expect(page.getByTestId('host-state')).toHaveAttribute('data-phase', 'playing');
  await expect(page.getByTestId('item-T2').locator('[data-place]')).toHaveAttribute('data-place', 'right');
  await tapMove(page, 'T2', 'tray');
  await tapMove(page, 'T4', 'pan:right');
  await act(page, () => page.getByTestId('weigh-button').click());
  await success(page);
});

test('bal-10 by keyboard: select a block, ← puts it on the left pan, Enter on „Cântărește”', async ({ page }) => {
  await openLevel(page, G, 'bal-10');
  await idle(page);
  await page.getByTestId('item-T4').focus();
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('item-T4')).toHaveAttribute('data-state', 'selected');
  await act(page, () => page.keyboard.press('ArrowLeft'));
  await page.getByTestId('weigh-button').focus();
  await act(page, () => page.keyboard.press('Enter'));
  await expect(ribbonSign(page)).toHaveAttribute('data-sign', 'tilt-right');
  await idle(page);
  await page.getByTestId('item-T4').focus();
  await page.keyboard.press('Enter');
  await act(page, () => page.keyboard.press('ArrowDown'));
  await page.getByTestId('item-T5').focus();
  await page.keyboard.press('Enter');
  await act(page, () => page.keyboard.press('ArrowLeft'));
  await page.getByTestId('weigh-button').focus();
  await act(page, () => page.keyboard.press('Enter'));
  await success(page);
  await expect(ribbonSign(page)).toHaveAttribute('data-sign', '=');
});

test('bal-11: three pairs make ten; a repeat is noticed and not counted', async ({ page }) => {
  test.setTimeout(60_000);   // four weighings with their motion take about 27 s alone; parallel runs passed the 30 s default
  await openLevel(page, G, 'bal-11');
  const pair = async (a: string, b: string) => {
    await tapMove(page, a, 'pan:right');
    await tapMove(page, b, 'pan:right');
    await act(page, () => page.getByTestId('weigh-button').click());
  };
  await pair('T4', 'T6');
  await expect(page.getByTestId('chip-1')).toHaveText('4 + 6');
  await pair('T6', 'T4');
  await expect(page.getByTestId('chip-2')).toHaveText('');
  await expect(page.getByTestId('chip-1')).toHaveText('4 + 6');
  // the repeat stays on the pans: take it off before the next pair
  await tapMove(page, 'T6', 'tray');
  await tapMove(page, 'T4', 'tray');
  await pair('T3', 'T7');
  await expect(page.getByTestId('chip-2')).toHaveText('3 + 7');
  await pair('T2', 'T8');
  await success(page);
  await expect(page.getByTestId('chip-3')).toHaveText('2 + 8');
});

test('bal-14: six apples balance the sack, which shows its number', async ({ page }) => {
  await openLevel(page, G, 'bal-14');
  for (let i = 1; i <= 6; i++) await tapMove(page, `T${i}`, 'pan:right');
  await expect(page.getByTestId('item-M1')).toContainText('6');
  await success(page);
  await expect(page.getByTestId('ribbon-left')).toHaveText('6');
});

// Games design P1 #1: in the dark theme the ribbon's numbers were dark ink on a dark plate. Every term, sign and chip
// now uses semantic tokens: axe on the ribbon and a measured contrast of its numbers, in all three themes.
const luminance = (rgb: string) => {
  const [r, g, b] = rgb.match(/[\d.]+/g)!.slice(0, 3).map((n) => { const c = Number(n) / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
};
for (const theme of ['light', 'dark', 'contrast'] as const) {
  test(`bal-10: the equation ribbon reads in the ${theme} theme`, async ({ page }) => {
    await page.addInitScript((t) => localStorage.setItem('poiana.settings.v1', JSON.stringify({ state: { welcomed: true, classroomPromptSeen: true, theme: t }, version: 1 })), theme);
    await openLevel(page, G, 'bal-10');
    await idle(page);
    await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
    const r = await new AxeBuilder({ page }).include('[data-testid="ribbon"]').withTags(['wcag2a', 'wcag2aa']).analyze();
    expect(r.violations.map((v) => v.id)).toEqual([]);
    const { ink, plate } = await page.getByTestId('ribbon-left').evaluate((el) => ({
      ink: getComputedStyle(el.querySelector(':scope > span > span')!).color,
      plate: getComputedStyle(el.closest('[data-testid="ribbon"]')!).backgroundColor,
    }));
    const [a, b] = [luminance(ink), luminance(plate)].sort((x, y) => y - x);
    expect((a! + 0.05) / (b! + 0.05)).toBeGreaterThanOrEqual(4.5);
  });
}
