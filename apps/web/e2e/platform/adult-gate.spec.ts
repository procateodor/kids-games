import { test, expect } from '@playwright/test';
import { fromNetwork, identity, passGate, platformOnly } from './support';

/** Doc 22 §2, doc 11 B.2: the adult gate in front of the adult area. */
platformOnly();

test('the settings sheet leads to the gate, which has no text field and says what it is', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('poiana.settings.v1', JSON.stringify({ state: { welcomed: true, classroomPromptSeen: true }, version: 1 })));
  await page.goto('/jocuri');
  await page.getByRole('button', { name: /Setări/ }).click();
  // Doc 13 Phase 14 §13: nothing reachable before the gate mentions an account.
  const ACCOUNT_WORDS = /\b(cont|contul|conturi|conturile|autentificare|e-mail|parol[aă])\b/i;
  // (the settings are a drawer since D-128, with „Pentru adulți” a key in it, no longer an item of a menu)
  const sheet = page.getByTestId('settings-sheet');
  await expect(sheet).toBeVisible();
  expect(await sheet.innerText()).not.toMatch(ACCOUNT_WORDS);
  await sheet.getByRole('button', { name: 'Pentru adulți' }).click();
  await expect(page).toHaveURL(/\/cont$/);
  await expect(page.getByTestId('adult-gate')).toBeVisible();
  await expect(page.getByRole('textbox')).toHaveCount(0);
  await expect(page.getByText('Nu verifică vârsta nimănui.', { exact: false })).toBeVisible();
  expect(await page.locator('body').innerText()).not.toMatch(ACCOUNT_WORDS);
});

test('the welcome screen and the library say nothing of accounts', async ({ page }) => {
  const ACCOUNT_WORDS = /\b(cont|contul|conturi|conturile|autentificare|e-mail|parol[aă])\b/i;
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  expect(await page.locator('body').innerText()).not.toMatch(ACCOUNT_WORDS);
  await page.getByRole('button', { name: 'Intră în poiană' }).click();
  await expect(page.getByRole('heading', { name: 'Jocuri' })).toBeVisible();
  expect(await page.locator('body').innerText()).not.toMatch(ACCOUNT_WORDS);
});

test('three wrong answers lock the gate for 30 seconds, announced as an alert', async ({ page }) => {
  await page.clock.install();
  await page.goto('/cont');
  const q = page.getByTestId('gate-question');
  const wrong = String(Number(await q.getAttribute('data-a')) * Number(await q.getAttribute('data-b')) + 1);
  for (let i = 0; i < 3; i++) {
    for (const d of wrong) await page.getByRole('button', { name: d, exact: true }).click();
    await page.getByRole('button', { name: 'Continuă' }).click();
  }
  const said = page.getByTestId('gate-announcement');
  await expect(said).toHaveAttribute('role', 'alert');
  await expect(said).toHaveText('Prea multe încercări. Poți încerca din nou peste 30 de secunde.');
  await expect(page.getByRole('button', { name: '1', exact: true })).toBeDisabled();
  await page.clock.runFor(31_000);
  await expect(said).toHaveText('Poți încerca din nou. Iată o întrebare nouă.');
  await passGate(page);
  await expect(page).toHaveURL(/\/cont\/autentificare$/);
});

test('leaving the adult area closes the gate behind the adult', async ({ page }) => {
  await fromNetwork(page, identity().forwarded);
  await page.goto('/cont/autentificare');
  await passGate(page);
  await expect(page.getByRole('heading', { name: 'Intră în cont' })).toBeVisible();
  await page.getByRole('link', { name: 'Înapoi la jocuri' }).first().click();
  await expect(page.getByRole('heading', { name: 'Jocuri' })).toBeVisible();   // the games page is on screen: the area has closed
  await page.goBack();
  await expect(page.getByTestId('adult-gate')).toBeVisible();
});

test('a link from an e-mail opens without the gate; a plain visit does not', async ({ page }) => {
  await page.goto('/cont/parola-noua?token=nevalid');
  await expect(page.getByRole('heading', { name: 'Alege o parolă nouă' })).toBeVisible();
  await expect(page.getByTestId('adult-gate')).toHaveCount(0);
  await page.goto('/cont/securitate');
  await expect(page.getByTestId('adult-gate')).toBeVisible();
});
