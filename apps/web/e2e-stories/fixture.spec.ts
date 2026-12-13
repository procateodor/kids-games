import { test, expect, type Page } from '@playwright/test';

const open = async (page: Page, story = 'engine-kit-stage-sandbox--tap-three') => {
  await page.goto(`/iframe.html?id=${story}&viewMode=story`);
  await page.getByTestId('start-gate').click();
  await expect(page.getByTestId('fixture-tap')).toBeEnabled({ timeout: 5000 });
};
const done = (page: Page) => expect(page.getByTestId('success-overlay')).toBeVisible({ timeout: 5000 });

test('mouse: three taps and a check solve the fixture level', async ({ page }) => {
  await open(page);
  for (let i = 1; i <= 3; i++) {
    await page.getByTestId('fixture-tap').click();
    await expect(page.getByTestId('fixture-count')).toHaveText(String(i));
    await expect(page.getByTestId('fixture-tap')).toBeEnabled();
  }
  await page.getByTestId('fixture-check').click();
  await done(page);
  await expect(page.getByTestId('sandbox-log')).toContainText('completed');
});

test('touch: the same with taps, and a slow press still counts', async ({ browser }) => {
  const ctx = await browser.newContext({ hasTouch: true, viewport: { width: 1280, height: 800 } });
  const page = await ctx.newPage();
  await open(page);
  const box = await page.getByTestId('fixture-tap').boundingBox();
  for (let i = 1; i <= 3; i++) {
    await page.touchscreen.tap(box!.x + box!.width / 2, box!.y + box!.height / 2);
    await expect(page.getByTestId('fixture-count')).toHaveText(String(i));
    await expect(page.getByTestId('fixture-tap')).toBeEnabled();
  }
  // A slow press: pointerdown, 2 s, pointerup — still a tap (doc 05 §8.2).
  const c = await page.getByTestId('fixture-check').boundingBox();
  await page.mouse.move(c!.x + c!.width / 2, c!.y + c!.height / 2);
  await page.mouse.down();
  await page.waitForTimeout(2000);
  await page.mouse.up();
  await done(page);
  await ctx.close();
});

test('keyboard: Tab to the buttons, Enter to press; Escape opens the teacher bar while playing', async ({ page }) => {
  await open(page);
  // Escape toggles the teacher bar during play...
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('teacher-bar')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('teacher-bar')).toBeHidden();
  await page.getByTestId('fixture-tap').focus();
  for (let i = 1; i <= 3; i++) {
    await page.keyboard.press('Enter');
    await expect(page.getByTestId('fixture-count')).toHaveText(String(i));
    await expect(page.getByTestId('fixture-tap')).toBeEnabled();
  }
  await page.getByTestId('fixture-check').focus();
  await page.keyboard.press('Enter');
  await done(page);
  // ...but not under the success overlay, where the chrome is inert (GameHost).
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('teacher-bar')).toBeHidden();
});

test('a wrong check plays the retry feedback and the failedRuns hint', async ({ page }) => {
  await open(page);
  await page.getByTestId('fixture-tap').click();
  await expect(page.getByTestId('fixture-check')).toBeEnabled();
  await page.getByTestId('fixture-check').click();
  await expect(page.getByTestId('retry-nudge')).toBeVisible();
  await expect(page.getByTestId('hint-bubble')).toContainText('Numără apăsările.', { timeout: 4000 });
  await expect(page.getByTestId('fixture-count')).toHaveText('0');
});

test('the demo plays a ghost hand; a tap skips it', async ({ page }) => {
  await page.goto('/iframe.html?id=engine-kit-stage-sandbox--with-demo&viewMode=story');
  await page.getByTestId('start-gate').click();
  await expect(page.getByTestId('ghost-hand')).toBeVisible();
  await page.mouse.click(100, 700);
  await expect(page.getByTestId('ghost-hand')).toBeHidden();
  await expect(page.getByTestId('fixture-tap')).toBeEnabled();
});
