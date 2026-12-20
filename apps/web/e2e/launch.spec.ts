import { test, expect } from '@playwright/test';
import { seriousViolations as axe } from './support/axe';
import { returningVisit } from './support/visit';

// Kept seen, so the classroom-mode offer (Phase 8) never covers the page.
test.beforeEach(({ page }) => page.addInitScript(() => {
  if (!localStorage.getItem('poiana.settings.v1')) localStorage.setItem('poiana.settings.v1', JSON.stringify({ state: { classroomPromptSeen: true }, version: 1 }));
}));

test('first visit: Welcome → the games page; `/` stays the landing on a later visit and a reload', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Bun venit în Poiana!' })).toBeVisible();
  expect(await axe(page)).toEqual([]);
  const enter = page.getByRole('button', { name: 'Intră în poiană' });
  await expect(enter).not.toBeFocused();                       // the page does not move focus on load (D-101)
  await enter.focus();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/jocuri\/?$/);
  await expect(page.getByRole('heading', { name: 'Jocuri', exact: true })).toBeVisible();
  // a returning visitor who opens `/` (or reloads it) stays on the landing (D-118, product owner)
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Bun venit în Poiana!' })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Bun venit în Poiana!' })).toBeVisible();
  await expect(page).not.toHaveURL(/\/jocuri\/?$/);
  // and the bar's logo brings them there from anywhere
  await page.goto('/jocuri/');
  await page.getByRole('link', { name: 'Poiana — jocuri' }).click();
  await expect(page.getByRole('heading', { name: 'Bun venit în Poiana!' })).toBeVisible();
  await expect(page).not.toHaveURL(/\/jocuri\/?$/);
});

test('the landing: a whole game tile opens the games page, „Vezi toate jocurile” sits under them, the footer has no links', async ({ page }) => {
  await page.goto('/');
  const games = page.getByRole('region', { name: 'La ce te joci azi?' });
  await expect(games.getByRole('link', { name: 'Vezi toate jocurile' })).toBeVisible();
  await expect(page.getByRole('contentinfo').getByRole('link')).toHaveCount(0);
  // a tap on a tile's picture (not on its words) follows its link (the games page, while the games are rebuilt)
  const tile = games.locator('article').filter({ has: page.getByRole('heading', { name: 'Balanța lui Martinel' }) });
  await tile.scrollIntoViewIfNeeded();
  const box = (await tile.boundingBox())!;
  await page.mouse.click(box.x + box.width / 2, box.y + box.height * 0.25);
  await expect(page).toHaveURL(/\/jocuri\/?$/);
});

test('switching to English changes every string and <html lang>, and survives a reload', async ({ page }) => {
  await page.goto('/jocuri');
  // The bar's RO/EN switch (D-127, D-128).
  await page.getByRole('radio', { name: 'English' }).click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(page.getByRole('heading', { name: 'Games', exact: true })).toBeVisible();
  // the first visit's „ready offline” notice arrives a moment later: axe measures it once it has slid in, not half-way
  await expect(page.getByTestId('offline-badge')).toHaveAttribute('data-state', 'ready', { timeout: 60_000 });
  await expect(page.getByRole('region', { name: /Notifications/ }).getByRole('listitem')).toBeVisible();
  await page.waitForTimeout(600);
  expect(await axe(page)).toEqual([]);
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Games', exact: true })).toBeVisible();
});

test('the header and the settings sheet apply changes at once; dark theme passes axe', async ({ page }) => {
  await returningVisit(page); // the offline notice would slide in at no fixed moment, maybe mid-scan
  await page.goto('/jocuri');
  // the look is in the bar (D-127); the sheet holds „Mod clasă” (D-128), sound, hints and motion
  await page.getByRole('button', { name: 'Întunecat' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  // the settings are a menu with nested menus (D-128): each row opens its own small menu
  await page.getByRole('button', { name: 'Setări' }).click();
  const sheet = page.getByRole('menu', { name: 'Setări' });
  await sheet.getByRole('menuitem', { name: 'Clasă' }).click();
  await page.getByRole('menuitemcheckbox', { name: /Mod clasă/ }).click();
  await expect(page.locator('html')).toHaveAttribute('data-classroom', 'true');
  await sheet.getByRole('menuitem', { name: 'Ajutor și mișcare' }).click();
  const slow = page.getByRole('menuitemcheckbox', { name: 'Animații mai lente' });
  await slow.click();
  await expect(slow).toHaveAttribute('aria-checked', 'true');
  // a volume is three steps in a menu one level deeper
  await sheet.getByRole('menuitem', { name: 'Sunet' }).click();
  // the test starts silent, so the volume waits greyed out until the sound is on
  const sound = page.getByRole('menuitemcheckbox', { name: 'Sunet' });
  await expect(page.getByRole('menuitem', { name: 'Volum efecte' })).toBeDisabled();
  await sound.click();
  await expect(sound).toHaveAttribute('aria-checked', 'true');
  await page.getByRole('menuitem', { name: 'Volum efecte' }).click();
  const quiet = page.getByRole('menuitemradio', { name: 'Încet' });
  await quiet.click();
  await expect(quiet).toHaveAttribute('aria-checked', 'true');
  expect(await axe(page)).toEqual([]);
  await page.keyboard.press('Escape');
  await page.keyboard.press('Escape');
  await page.keyboard.press('Escape');
  await expect(sheet).toBeHidden();
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await expect(page.getByRole('heading', { name: 'Jocuri', exact: true })).toBeVisible();
  expect(await axe(page)).toEqual([]);
});

test('an unknown route shows the not-found panel', async ({ page }) => {
  await page.goto('/nu-exista');
  await expect(page.getByText('Pagina aceasta nu există.')).toBeVisible();
});
