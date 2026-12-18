import { test, expect } from '@playwright/test';
import { seriousViolations as axe } from './support/axe';
import { LEVELS, expectLibrarySummary, librarySummary } from './support/catalog';

// The classroom-mode offer (Phase 8) opens on wide touch screens; it has its own test in classroom.spec.ts.
test.beforeEach(({ page }) => page.addInitScript(() => {
  if (!localStorage.getItem('poiana.settings.v1')) localStorage.setItem('poiana.settings.v1', JSON.stringify({ state: { classroomPromptSeen: true }, version: 1 }));
}));

test('first visit: Welcome → Library; `/` stays the landing on a later visit and a reload', async ({ page }) => {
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
  // and the header's logo brings them there from anywhere
  await page.goto('/jocuri/');
  await page.getByRole('link', { name: 'Poiana — jocuri' }).click();
  await expect(page.getByRole('heading', { name: 'Bun venit în Poiana!' })).toBeVisible();
  await expect(page).not.toHaveURL(/\/jocuri\/?$/);
});

test('the landing: whole game tiles open their game, „Vezi toate jocurile” sits under them, the footer has no links', async ({ page }) => {
  await page.goto('/');
  const games = page.getByRole('region', { name: 'La ce te joci azi?' });
  await expect(games.getByRole('link', { name: 'Vezi toate jocurile' })).toBeVisible();
  await expect(page.getByRole('contentinfo').getByRole('link')).toHaveCount(0);
  // a tap on a tile's picture (not on its words) opens the game
  const tile = games.locator('article').filter({ has: page.getByRole('heading', { name: 'Balanța lui Martinel' }) });
  await tile.scrollIntoViewIfNeeded();
  const box = (await tile.boundingBox())!;
  await page.mouse.click(box.x + box.width / 2, box.y + box.height * 0.25);
  await expect(page).toHaveURL(/\/jocuri\/balanta-lui-martinel\/?$/);
});

test('filter by „3–6 ani”, then one tap launches the first level', async ({ page }) => {
  await page.goto('/jocuri');
  // The counts follow the catalogue (every game and level the content ships), so a new game changes no assertion.
  await expectLibrarySummary(page, librarySummary('ro'));
  expect(await axe(page)).toEqual([]);
  await page.getByRole('radio', { name: /3–6 ani/ }).click();
  await expect(page).toHaveURL(/varsta=3-6/);
  await expectLibrarySummary(page, librarySummary('ro', LEVELS.filter((l) => l.ageBand === '3-6')));
  await page.getByRole('button', { name: 'Pornește Drumul lui Țup, nivelul 1' }).click();
  await expect(page).toHaveURL(/\/joaca\/drumul-lui-tup\/nav-01$/);
});

test('„3–6 ani” with „Clasa a II-a” gives the empty state; clearing restores the grid', async ({ page }) => {
  await page.goto('/jocuri?varsta=3-6&clasa=clasa-2');
  await expect(page.getByText('Niciun joc nu se potrivește cu filtrele alese.')).toBeVisible();
  await page.getByRole('button', { name: 'Șterge filtrele' }).last().click();
  await expect(page.getByTestId('game-card-drumul-lui-tup')).toBeVisible();
});

test('game details: age tabs, the adventure map and competences; a node launches its level', async ({ page }) => {
  await page.goto('/jocuri/balanta-lui-martinel');
  await expect(page.getByRole('heading', { name: 'Balanța lui Martinel', level: 1 })).toBeVisible();
  expect(await axe(page)).toEqual([]);
  await page.getByRole('tab', { name: /7–10 ani/ }).click();
  await expect(page.getByRole('heading', { level: 2, name: 'Zona 3: Livada după-amiaza' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Nivelul 13, Două cuburi fac cinci, următorul recomandat' })).toBeVisible();
  expect(await axe(page)).toEqual([]);
  await expect(page.getByRole('heading', { name: 'Ce exersează copiii' })).toBeVisible();
  await page.getByTestId('level-node-bal-10').click();
  await expect(page).toHaveURL(/\/joaca\/balanta-lui-martinel\/bal-10$/);
});

test('switching to English changes every string and <html lang>, and survives a reload', async ({ page }) => {
  await page.goto('/jocuri');
  // From 1100 px the language is the header's pill (D-111); Settings repeats it only on narrower screens.
  await page.getByRole('button', { name: 'EN · English' }).click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(page.getByRole('heading', { name: 'Games', exact: true })).toBeVisible();
  await expectLibrarySummary(page, librarySummary('en'));
  expect(await axe(page)).toEqual([]);
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Games', exact: true })).toBeVisible();
});

test('the header and the settings sheet apply changes at once; dark theme passes axe', async ({ page }) => {
  await page.goto('/jocuri');
  // the look and „Mod clasă” are in the header at this width (D-111); the sheet holds sound, hints and motion
  await page.getByRole('button', { name: 'Întunecat' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.getByRole('switch', { name: /Mod clasă/ }).click();
  await expect(page.locator('html')).toHaveAttribute('data-classroom', 'true');
  await page.getByRole('button', { name: 'Setări' }).click();
  const sheet = page.getByRole('dialog', { name: 'Setări' });
  await sheet.getByRole('switch', { name: 'Animații mai lente' }).click();
  await expect(sheet.getByRole('switch', { name: 'Animații mai lente' })).toHaveAttribute('aria-checked', 'true');
  expect(await axe(page)).toEqual([]);
  await page.keyboard.press('Escape');
  await expect(sheet).toBeHidden();
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  // The tiles render a moment after the reload and fade in: wait for them, so axe (which waits for running animations)
  // does not measure a tile half-way through its entrance.
  await expect(page.getByTestId('game-card-drumul-lui-tup')).toBeVisible();
  expect(await axe(page)).toEqual([]);
});

test('an unknown route shows the not-found panel', async ({ page }) => {
  await page.goto('/nu-exista');
  await expect(page.getByText('Pagina aceasta nu există.')).toBeVisible();
});
