import { test, expect } from '@playwright/test';
import { act, idle, level, openLevel, playNavScript, success, tapOn } from './support/play';

const G = 'drumul-lui-tup';

test('nav-01 by touch: two taps on the right arrow reach the carrot', async ({ browser }) => {
  const ctx = await browser.newContext({ hasTouch: true, viewport: { width: 1280, height: 800 } });
  const page = await ctx.newPage();
  await openLevel(page, G, 'nav-01');
  for (let i = 0; i < 2; i++) {
    const b = (await page.getByTestId('command-block-right').boundingBox())!;
    await act(page, () => page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2));
  }
  await success(page);
  await expect(page.getByTestId('success-overlay')).toContainText('Bravo!');
  await ctx.close();
});

test('nav-07 by keyboard: arrow keys go around the rock', async ({ page }) => {
  await openLevel(page, G, 'nav-07');
  for (const k of ['ArrowRight', 'ArrowDown', 'ArrowRight', 'ArrowRight', 'ArrowUp']) await act(page, () => page.keyboard.press(k));
  await success(page);
});

test('nav-09 by drag into the plan, then Run', async ({ page }) => {
  await openLevel(page, G, 'nav-09');
  const from = page.getByTestId('item-command:right');
  for (let i = 0; i < 3; i++) {
    await idle(page);
    const a = (await from.boundingBox())!;
    const slot = (await page.locator(`[data-testid="zone-slot:${i}"]`).boundingBox())!;
    await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2);
    await page.mouse.down();
    await page.mouse.move(a.x + a.width / 2 + 20, a.y + a.height / 2 - 20, { steps: 4 });
    await page.mouse.move(slot.x + slot.width / 2, slot.y + slot.height / 2, { steps: 8 });
    await page.mouse.up();
    await expect(page.getByTestId(`track-block-${i}`)).toBeVisible();
  }
  await idle(page);
  await page.getByTestId('run-button').click();
  await success(page);
});

test('nav-11: a failing plan keeps the plan, marks the arrow, then a fixed plan wins', async ({ page }) => {
  await openLevel(page, G, 'nav-11');
  const tap = (k: string) => tapOn(page, page.getByTestId(`item-command:${k}`));
  await tap('right'); await tap('right');
  await idle(page);
  await page.getByTestId('run-button').click();
  await expect(page.getByTestId('retry-nudge')).toBeVisible();
  await idle(page);
  await expect(page.getByTestId('track-block-1')).toBeVisible();
  await expect(page.getByTestId('tup')).toHaveAttribute('data-cell', '0,0');
  // remove both, then the correct plan
  await tapOn(page, page.getByTestId('track-block-1'));
  await tapOn(page, page.getByTestId('track-block-0'));
  for (const k of ['down', 'down', 'right', 'right', 'right', 'up']) await tap(k);
  await idle(page);
  await page.getByTestId('run-button').click();
  await success(page);
});

for (let n = 1; n <= 15; n++) {
  const id = `nav-${String(n).padStart(2, '0')}`;
  test(`all-levels: ${id} solved through the interface by the solver's script`, async ({ page }) => {
    test.setTimeout(60_000);
    const l = level(G, id);
    // the solver's script from the verified example
    const commands = (l.verified.example as string[]).map((k) => { const [dir, t] = k.split('*'); return { dir: dir!, times: Number(t ?? 1) }; });
    const script = l.config.control.mode === 'direct'
      ? commands.map((command) => ({ type: 'move', command }))
      : [...commands.map((command) => ({ type: 'append', command })), { type: 'run' }];
    await openLevel(page, G, id);
    await playNavScript(page, script);
    await success(page);
  });
}
