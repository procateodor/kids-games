import { test, expect } from '@playwright/test';
import { fromNetwork, identity, passGate, platformOnly } from './support';

/** Doc 22 §2, doc 11 B.2: the adult gate in front of the adult area. */
platformOnly();

test('the settings sheet leads to the gate, which has no text field and says what it is', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('poiana.settings.v1', JSON.stringify({ state: { welcomed: true, classroomPromptSeen: true }, version: 1 })));
  await page.goto('/jocuri');
  await page.getByRole('button', { name: /Setări/ }).click();
  await page.getByRole('button', { name: 'Pentru adulți' }).click();
  await expect(page).toHaveURL(/\/cont$/);
  await expect(page.getByTestId('adult-gate')).toBeVisible();
  await expect(page.getByRole('textbox')).toHaveCount(0);
  await expect(page.getByText('Nu verifică vârsta nimănui.', { exact: false })).toBeVisible();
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
  await expect(page.getByRole('heading', { name: 'Jocuri' })).toBeVisible();   // the library is on screen: the area has closed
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
