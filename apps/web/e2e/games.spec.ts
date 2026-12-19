import { test, expect } from '@playwright/test';
import { seriousViolations as axe } from './support/axe';
import { returningVisit } from './support/visit';

// The games hub and Snake's page (D-128). Kept seen, so the classroom-mode offer never covers the page; a returning
// visit, so the first visit's offline notice never slides in during a scan.
test.beforeEach(async ({ page }) => {
  await returningVisit(page);
  await page.addInitScript(() => {
    if (!localStorage.getItem('poiana.settings.v1')) localStorage.setItem('poiana.settings.v1', JSON.stringify({ state: { classroomPromptSeen: true }, version: 1 }));
  });
});

test('the hub shows Snake as a card that opens its page, with the progress and the path', async ({ page }) => {
  await page.goto('/jocuri/');
  const list = page.getByRole('list', { name: 'Toate jocurile' });
  await expect(list.getByRole('heading', { name: 'Șarpele' })).toBeVisible();
  await expect(list.getByText('Mai multe, în curând')).toBeVisible();
  await list.getByRole('link', { name: 'Începe Șarpele' }).click();
  await expect(page).toHaveURL(/\/jocuri\/sarpele\/?$/);
  await expect(page.getByRole('heading', { name: 'Șarpele', level: 1 })).toBeVisible();
  await expect(page.getByText('0/24')).toBeVisible();
  // one header over the levels, pinned while they scroll; each unit named between the levels
  await expect(page.locator('[data-slot="unit-banner"]').locator('..')).toHaveCSS('position', 'sticky');
  await expect(page.locator('[data-slot="unit-divider"]')).toHaveCount(3);
  // the header's „Ghid” lists the unit's levels
  await page.getByRole('button', { name: 'Ghid' }).click();
  const guide = page.getByRole('dialog', { name: 'Primii pași' });
  await expect(guide.getByText('Nivelurile unității')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(guide).toBeHidden();
  expect(await axe(page)).toEqual([]);
  await page.getByRole('link', { name: 'Toate jocurile' }).click();
  await expect(page.getByRole('heading', { name: 'Jocuri', exact: true })).toBeVisible();
});

test('the filters narrow the games, live in the address, and an empty choice offers to clear them', async ({ page }) => {
  await page.goto('/jocuri/');
  const list = page.getByRole('list', { name: 'Toate jocurile' });
  await page.getByRole('radiogroup', { name: 'Vârstă' }).getByRole('radio', { name: '3–6 ani' }).click();
  await expect(page).toHaveURL(/varsta=3-6/);
  await expect(list.getByRole('heading', { name: 'Șarpele' })).toBeVisible();
  // the domains wait in a drawer behind „Mai multe filtre”
  await page.getByRole('button', { name: 'Mai multe filtre' }).click();
  const drawer = page.getByRole('dialog', { name: 'Filtre' });
  await drawer.getByRole('radiogroup', { name: 'Domeniu' }).getByRole('radio', { name: 'Matematică' }).click();
  await expect(page).toHaveURL(/domeniu=matematica/);
  expect(await axe(page)).toEqual([]);
  await drawer.getByRole('button', { name: 'Arată jocurile' }).click();
  await expect(drawer).toBeHidden();
  await expect(page.getByRole('button', { name: 'Mai multe filtre 1' })).toBeVisible();
  await expect(list.getByRole('heading', { name: 'Șarpele' })).toBeHidden();
  await expect(list.getByRole('heading', { name: 'Încă nu avem un joc aici' })).toBeVisible();
  expect(await axe(page)).toEqual([]);
  await list.getByRole('button', { name: 'Șterge filtrele' }).click();
  await expect(page).toHaveURL(/\/jocuri\/$/);
  await expect(list.getByRole('heading', { name: 'Șarpele' })).toBeVisible();
});

test('the tabs in the bar lead to the league and to the quests, each a page of its own', async ({ page }) => {
  await page.goto('/jocuri/');
  const sections = page.getByRole('navigation', { name: 'Principal' });
  await expect(sections.getByRole('link', { name: 'Jocuri' })).toHaveAttribute('aria-current', 'page');
  await sections.getByRole('link', { name: 'Clasament' }).click();
  await expect(page).toHaveURL(/\/jocuri\/clasament\/?$/);
  await expect(page.getByRole('heading', { name: /^Liga /, level: 1 })).toBeVisible();
  await expect(page.locator('[data-slot="league-table"]')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Ce este clasamentul?' })).toBeVisible();
  await expect(sections.getByRole('link', { name: 'Clasament' })).toHaveAttribute('aria-current', 'page');
  await sections.getByRole('link', { name: 'Misiuni' }).click();
  await expect(page).toHaveURL(/\/jocuri\/misiuni\/?$/);
  await expect(page.getByRole('heading', { name: 'Misiuni', level: 1 })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Realizări', level: 2 })).toBeVisible();
});

test('Bronze has no way down; from Silver the bottom of the table is marked as the zone that moves down', async ({ page }) => {
  await page.goto('/jocuri/clasament/');
  await expect(page.getByRole('heading', { name: 'Liga Bronz', level: 1 })).toBeVisible();
  await expect(page.getByText('Coboară în liga dinainte', { exact: true })).toHaveCount(0);
  await expect(page.getByText(/Din liga aceasta nu coboară nimeni/)).toBeVisible();
  await page.evaluate(() => {
    const key = 'poiana.gamification.v1';
    const saved = JSON.parse(localStorage.getItem(key)!);
    saved.state.data.league.tier = 1;
    localStorage.setItem(key, JSON.stringify(saved));
  });
  await page.reload();
  await expect(page.getByRole('heading', { name: /^Liga (de )?Argint/, level: 1 })).toBeVisible();
  await expect(page.getByText('Coboară în liga dinainte', { exact: true })).toBeVisible();
  await expect(page.getByText(/ultimii 5 coboară în liga dinainte/)).toBeVisible();
});

test('a claimed quest chest opens a dialog that says what it held', async ({ page }) => {
  await page.goto('/jocuri/');
  await expect(page.getByRole('heading', { name: 'Jocuri', exact: true })).toBeVisible();
  // finish today's quests on this device's record, as games would (the day's three are drawn from the pool, so all of it)
  await page.evaluate(() => {
    const key = 'poiana.gamification.v1';
    const saved = JSON.parse(localStorage.getItem(key)!);
    for (const id of ['xp-30', 'xp-50', 'perfect-2', 'wins-3', 'food-50', 'food-100', 'powerups-3', 'play-10', 'combo-5', 'length-25']) {
      saved.state.data.quests.progress[id] = 1e9;
    }
    localStorage.setItem(key, JSON.stringify(saved));
  });
  await page.reload();
  const claim = page.getByRole('button', { name: 'Ia cufărul' }).first();
  await claim.click();
  const dialog = page.getByRole('dialog', { name: 'Cufărul s-a deschis!' });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByText(/Ai primit \d+ (de )?pietre prețioase\./)).toBeVisible();
  await dialog.getByRole('button', { name: 'Continuă' }).click();
  await expect(dialog).toBeHidden();
  await expect(page.getByText('Primit').first()).toBeVisible();
});
