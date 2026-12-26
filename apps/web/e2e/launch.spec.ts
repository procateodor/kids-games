import { test, expect } from '@playwright/test';
import { seriousViolations as axe } from './support/axe';
import { passGate } from './support/gate';
import { playedBefore, returningVisit } from './support/visit';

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

test('a child who has played here is welcomed back on `/`; a parent finds the answers there, and the steps for the Home Screen by their own address', async ({ page }) => {
  await playedBefore(page);
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1, name: 'Bine ai revenit în Poiana!' })).toBeVisible();
  await page.getByRole('group').filter({ hasText: 'Ce date adună despre copil?' }).locator('summary').click();
  await expect(page.getByText('Niciuna.')).toBeVisible();
  await page.goto('/jocuri/');
  await page.goto('/#ecran');
  await expect(page.locator('details[open]#ecran')).toBeInViewport();
  await expect(page.locator('#ecran summary')).toBeFocused();
  expect(await axe(page)).toEqual([]);
  // the installed app opens on the games, held either way
  const manifest = await (await page.request.get(new URL('manifest.webmanifest', page.url()).href)).json() as { start_url: string; orientation?: string };
  expect([manifest.start_url, manifest.orientation]).toEqual(['/jocuri/', undefined]);
});

test('the landing: Snake’s whole card opens its page, „Vezi toate jocurile” sits under it, the footer has no links', async ({ page }) => {
  await page.goto('/');
  const games = page.getByRole('region', { name: 'La ce te joci azi?' });
  await expect(games.getByRole('link', { name: 'Vezi toate jocurile' })).toBeVisible();
  await expect(page.getByRole('contentinfo').getByRole('link')).toHaveCount(0);
  // a grid of cards: the games there are, then the place kept for those to come (D-130, D-132; one card that fills the last row, D-154)
  await expect(games.getByRole('heading', { level: 3 })).toHaveText(['Șarpele', 'Autostrada', 'Racheta', 'Dealuri', 'Bolidul', 'Norișor', 'Perechile', 'Goana', 'Peticele', 'Coșurile', 'Zidul', 'Cârtițele', 'Culesul', 'Livada', 'Turnul', 'Bulele', 'Baia', 'Cămara', 'Isteții', 'Paznicii Cerului', 'Turnirul', 'Poteca Stropilor', 'Eroii Poienii', 'Câte sunt?', 'Bucățele', 'Trosc!', 'Cuvințel', 'Mai multe, în curând']);
  // a tap on the card's picture (not on its words) follows its link to the game's page
  const tile = games.locator('article').filter({ has: page.getByRole('heading', { name: 'Șarpele' }) });
  await tile.scrollIntoViewIfNeeded();
  const box = (await tile.boundingBox())!;
  await page.mouse.click(box.x + box.width / 2, box.y + box.height * 0.25);
  await expect(page).toHaveURL(/\/jocuri\/sarpele\/?$/);
});

test('switching to English changes every string and <html lang>, and survives a reload', async ({ page }) => {
  await playedBefore(page);
  await page.goto('/jocuri');
  // The bar's RO/EN switch (D-127, D-128).
  await page.getByRole('radio', { name: 'English' }).click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(page.getByRole('heading', { name: 'Games', exact: true })).toBeVisible();
  // the „ready offline” notice arrives a moment later: axe measures it once it has slid in, not half-way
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
  // the look is in the bar (D-127); the sheet holds „Mod clasă” (D-128), sound, offline and updates
  await page.getByRole('button', { name: 'Întunecat' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  // the settings are one panel (D-132): every setting is in it at once, in groups, nothing nested
  await page.getByRole('button', { name: 'Setări' }).click();
  const sheet = page.getByRole('dialog', { name: 'Setări' });
  await sheet.getByRole('switch', { name: /Mod clasă/ }).click();
  await expect(page.locator('html')).toHaveAttribute('data-classroom', 'true');
  // offline and updates live here (D-147; the bar's chip before): the state in words, and a key that looks for a newer version
  await expect(sheet.getByTestId('offline-status')).toBeVisible();
  await expect(sheet.getByRole('button', { name: 'Caută actualizări' })).toBeVisible();
  // the help-and-motion group is gone (D-147): motion follows the system
  await expect(sheet.getByRole('switch', { name: 'Animații mai lente' })).toHaveCount(0);
  // a volume is three steps side by side; the test starts silent, so they wait greyed out until the sound is on
  const sound = sheet.getByRole('switch', { name: 'Sunet', exact: true });
  const quiet = sheet.getByRole('radiogroup', { name: 'Volum efecte' }).getByRole('radio', { name: 'Încet' });
  await expect(quiet).toBeDisabled();
  await sound.click();
  await expect(sound).toHaveAttribute('aria-checked', 'true');
  await quiet.click();
  await expect(quiet).toHaveAttribute('aria-checked', 'true');
  expect(await axe(page)).toEqual([]);
  await page.keyboard.press('Escape');
  await expect(sheet).toBeHidden();
  // closing hands the focus back to the gear
  await expect(page.getByRole('button', { name: 'Setări' })).toBeFocused();
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await expect(page.getByRole('heading', { name: 'Jocuri', exact: true })).toBeVisible();
  expect(await axe(page)).toEqual([]);
});

test('the first load on a slow net: the leaf and a bar on the page’s own ground, not a blank cream sheet', async ({ page }) => {
  await page.route('**/assets/index-*.js', () => {}); // the script never comes while we look
  await page.goto('/jocuri/', { waitUntil: 'commit' });
  await expect.poll(() => page.evaluate(() => {
    const root = document.getElementById('root');
    const sign = root && getComputedStyle(root, '::before');
    return { ground: getComputedStyle(document.documentElement).backgroundColor, leaf: sign?.content === '""' && sign.opacity === '1' };
  })).toEqual({ ground: 'rgb(255, 255, 255)', leaf: true });
});

test('Ctrl K over the open settings leaves the page alive', async ({ page }) => {
  await returningVisit(page);
  await page.goto('/jocuri');
  const gear = page.getByRole('button', { name: 'Setări' });
  const sheet = page.getByRole('dialog', { name: 'Setări' });
  await gear.click();
  await expect(sheet).toBeFocused();
  // (the palette came up over the sheet, Escape closed the sheet under it, and nothing could be pressed any more)
  await page.keyboard.press('Control+k');
  await page.waitForTimeout(400);
  await page.keyboard.press('Escape');
  await page.keyboard.press('Escape');
  await expect(sheet).toHaveCount(0);
  await gear.click({ timeout: 1500 });
  await expect(sheet).toBeVisible();
});

test('the reset waits behind the adults’ gate, its question comes with nothing under it, and the page answers after it', async ({ page }) => {
  await returningVisit(page);
  await page.goto('/jocuri');
  const gear = page.getByRole('button', { name: 'Setări' });
  await gear.click();
  await page.evaluate(() => {
    const seen = window as unknown as { both?: boolean };
    new MutationObserver(() => { seen.both ||= !!document.querySelector('[data-slot="sheet-content"]') && !!document.querySelector('[role="alertdialog"]'); }).observe(document.body, { childList: true, subtree: true });
  });
  await page.getByRole('dialog', { name: 'Setări' }).getByRole('button', { name: 'Șterge progresul' }).click();
  await passGate(page);
  await page.getByRole('button', { name: /^Șterge progresul: / }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Păstrează' }).click();
  await expect(page.getByRole('alertdialog')).toHaveCount(0);
  expect(await page.evaluate(() => !!(window as unknown as { both?: boolean }).both)).toBe(false);
  await page.goBack();
  await expect(page.getByRole('heading', { name: 'Jocuri', level: 1 })).toBeVisible();
  await gear.click({ timeout: 1500 });
  await expect(page.getByRole('dialog', { name: 'Setări' })).toBeVisible();
});

test('an unknown route shows the not-found panel', async ({ page }) => {
  await page.goto('/nu-exista');
  await expect(page.getByText('Pagina aceasta nu există.')).toBeVisible();
});

test('on a first visit the news that Poiana works offline waits for the way out of the game: it came down over the pause key', async ({ page }) => {
  test.setTimeout(90_000);
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto('/joaca/sarpele/nivel/u1-1');
  await page.getByRole('button', { name: 'Start', exact: true }).click();
  // (the precache ends at no fixed moment; the notice is sent as this is written)
  await page.waitForFunction(() => !!localStorage.getItem('poiana.offline.v1'), undefined, { timeout: 60_000 });
  const notice = page.getByTestId('toast');
  await page.waitForTimeout(600);
  await expect(notice).toHaveCount(0);
  await page.getByRole('button', { name: 'Pauză', exact: true }).last().click();
  await page.getByRole('dialog', { name: 'Pauză' }).getByRole('button', { name: 'Ieși', exact: true }).click();
  await expect(page).toHaveURL(/\/jocuri\/sarpele\/?$/);
  await expect(notice).toBeVisible();
});
