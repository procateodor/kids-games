import { test, expect, type Browser, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { strFromU8, unzipSync } from 'fflate';
import { API, fromNetwork, identity, mailTo, passGate, platformOnly, signIn, verifiedAdult } from './support';

/**
 * Doc 13 Phase 19 §12 (`privacy.spec`, doc 14 §8.3): an adult downloads their data from their own account and asks
 * for, then cancels, the account's deletion, without writing to anyone. The erasure after the grace period, table by
 * table, is checked in the API's tests (`test/privacy.test.ts`), where the clock can move 14 days.
 */
platformOnly();

const welcomed = (page: Page) => page.addInitScript(() => {
  if (!localStorage.getItem('poiana.settings.v1')) {
    localStorage.setItem('poiana.settings.v1', JSON.stringify({ state: { welcomed: true, classroomPromptSeen: true }, version: 1 }));
  }
});
async function adult(browser: Browser, me: ReturnType<typeof identity>) {
  const ctx = await browser.newContext({ baseURL: API, acceptDownloads: true });
  const page = await ctx.newPage();
  await fromNetwork(page, me.forwarded);
  await welcomed(page);
  await signIn(page, me.email);
  await expect(page.getByTestId('account-hello')).toBeVisible();
  return { ctx, page };
}

test('an export is prepared, announced by e-mail and downloaded only by its owner', async ({ browser, request }) => {
  test.setTimeout(120_000);
  const ana = { ...identity(), name: 'Ana Export' };
  const dan = { ...identity(), name: 'Dan Altul' };
  await verifiedAdult(request, ana);
  await verifiedAdult(request, dan);
  const a = await adult(browser, ana);
  await a.page.getByRole('link', { name: 'Clasele mele' }).click();
  await a.page.getByLabel('Numele clasei').fill('Grupa Albinuțelor');
  await a.page.getByRole('button', { name: 'Creează clasa' }).click();
  await expect(a.page.getByText('Clasa «Grupa Albinuțelor» a fost creată.')).toBeVisible();

  await a.page.goto('/cont/date');
  await passGate(a.page);
  await a.page.getByTestId('request-export').click();
  await expect(a.page.getByText('Pregătim fișierul. Îți scriem când e gata.')).toBeVisible();
  await expect(a.page.getByTestId('request-export')).toBeDisabled();
  const mail = await mailTo(request, ana.email, /Datele contului tău sunt pregătite/);
  expect(mail.Text).toContain('/cont/date');
  const link = a.page.getByTestId('export-download');
  await expect(link).toBeVisible({ timeout: 20_000 });

  const [download] = await Promise.all([a.page.waitForEvent('download'), link.click()]);
  expect(download.suggestedFilename()).toMatch(/^poiana-\d{4}-\d{2}-\d{2}\.zip$/);
  const files = unzipSync(new Uint8Array(readFileSync((await download.path())!)));
  const account = JSON.parse(strFromU8(files['account.json']!)) as { email: string; name: string };
  expect(account).toMatchObject({ email: ana.email, name: 'Ana Export' });
  const classes = JSON.parse(strFromU8(files['classes.json']!)) as { name: string }[];
  expect(classes.map((c) => c.name)).toEqual(['Grupa Albinuțelor']);
  const all = Object.values(files).map((f) => strFromU8(f)).join('\n');
  expect(all).not.toContain(dan.email);

  // Another adult, signed in, is told the file does not exist.
  const d = await adult(browser, dan);
  const href = (await link.getAttribute('href'))!;
  expect((await d.page.request.get(href)).status()).toBe(404);
  const nobody = await browser.newContext({ baseURL: API });
  expect((await nobody.request.get(href)).status()).toBe(401);
  await nobody.close();
  await a.ctx.close(); await d.ctx.close();
});

test('deletion: the address typed to confirm, the date announced, then cancelled', async ({ browser, request }) => {
  test.setTimeout(90_000);
  const me = { ...identity(), name: 'Ana Ștergere' };
  await verifiedAdult(request, me);
  const a = await adult(browser, me);
  await a.page.getByTestId('my-data-link').click();
  await expect(a.page).toHaveURL(/\/cont\/date$/);
  const zone = a.page.getByTestId('danger-zone');
  await expect(zone).toContainText('Ștergerea are loc după 14 zile.');
  await zone.getByRole('button', { name: 'Șterge contul…' }).click();
  const dialog = a.page.getByRole('alertdialog');
  await dialog.getByLabel(/^Adresa contului/).fill('altcineva@example.test');
  await dialog.getByTestId('confirm-delete').click();
  await expect(dialog.getByText('Adresa nu este cea a contului.')).toBeVisible();
  await dialog.getByLabel(/^Adresa contului/).fill(me.email.toUpperCase());
  await dialog.getByTestId('confirm-delete').click();
  await expect(a.page.getByText('Ștergerea este programată. Ți-am trimis un e-mail.')).toBeVisible();
  await expect(a.page.getByTestId('deletion-scheduled')).toContainText('vor fi șterse pe');
  await expect(a.page.getByTestId('danger-zone')).toHaveCount(0);
  const scheduled = await mailTo(request, me.email, /Contul tău va fi șters/);
  expect(scheduled.Text).toMatch(/vor fi șterse pe \d{1,2} \p{L}+ \d{4}/u);

  await a.page.getByTestId('cancel-deletion').click();
  await expect(a.page.getByText('Ștergerea a fost anulată. Contul rămâne.')).toBeVisible();
  await expect(a.page.getByTestId('deletion-scheduled')).toHaveCount(0);
  await mailTo(request, me.email, /Ștergerea contului a fost anulată/);
  await expect(a.page.getByTestId('danger-zone')).toBeVisible();
  await a.ctx.close();
});
