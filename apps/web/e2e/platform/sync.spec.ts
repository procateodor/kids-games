import { test, expect, type Browser, type Page } from '@playwright/test';
import { API, fromNetwork, identity, passGate, platformOnly, signIn, verifiedAdult } from './support';

/**
 * Doc 13 Phase 15: classes and progress sync. A class chosen on one device is there on another device of the same
 * account; sign-out removes the synced class and keeps the anonymous one. The checks that played a level to produce an
 * attempt (offline play, a lost answer stored once) went with the games; they come back with the new ones.
 */
platformOnly();

const welcomed = (page: Page) => page.addInitScript(() => {
  if (!localStorage.getItem('poiana.settings.v1')) {
    localStorage.setItem('poiana.settings.v1', JSON.stringify({ state: { welcomed: true, classroomPromptSeen: true }, version: 1 }));
  }
});
const stored = (page: Page, key: string) => page.evaluate((k) => JSON.parse(localStorage.getItem(k) ?? 'null') as unknown, key);

/** A signed-in device on its own browser context. */
async function device(browser: Browser, me: ReturnType<typeof identity>) {
  const context = await browser.newContext({ baseURL: API });
  const page = await context.newPage();
  await fromNetwork(page, me.forwarded);
  await welcomed(page);
  await signIn(page, me.email);
  await expect(page.getByTestId('account-hello')).toBeVisible();
  return { context, page };
}

async function createClass(page: Page, name: string) {
  await page.goto('/cont/clase');
  await passGate(page);
  await page.getByLabel('Numele clasei').fill(name);
  await page.getByRole('button', { name: 'Creează clasa' }).click();
  await expect(page.getByText(`Clasa «${name}» a fost creată.`)).toBeVisible();
}

async function chooseClass(page: Page, name: string) {
  if (!page.url().endsWith('/cont/clase')) { await page.goto('/cont/clase'); await passGate(page); }
  await page.getByTestId('class-row').filter({ hasText: name }).getByRole('button', { name: 'Joacă aici' }).click();
}

const classId = async (page: Page) => (await stored(page, 'poiana.settings.v1') as { state: { activeClassId: string } }).state.activeClassId;

test('a class chosen on device A can be chosen on device B; the sync badge shows, and hides in classroom mode', async ({ browser, request }) => {
  test.setTimeout(120_000);
  const me = identity();
  await verifiedAdult(request, me);
  const a = await device(browser, me);
  await createClass(a.page, 'Grupa mare');
  await chooseClass(a.page, 'Grupa mare');
  await expect(a.page.getByTestId('device-class')).toContainText('Grupa mare');
  const id = await classId(a.page);
  expect(id).toMatch(/^[0-9a-f-]{36}$/);

  // Device B chooses the same class.
  const b = await device(browser, me);
  await chooseClass(b.page, 'Grupa mare');
  expect(await classId(b.page)).toBe(id);
  // In classroom mode the badge is hidden.
  await b.page.goto('/jocuri');
  await expect(b.page.getByTestId('sync-status')).toBeVisible();
  await b.page.evaluate(() => {
    const s = JSON.parse(localStorage.getItem('poiana.settings.v1')!) as { state: Record<string, unknown> };
    s.state.classroomMode = true; localStorage.setItem('poiana.settings.v1', JSON.stringify(s));
  });
  await b.page.reload();
  await expect(b.page.getByRole('navigation').first()).toBeVisible();
  await expect(b.page.getByTestId('sync-status')).toHaveCount(0);
  await a.context.close(); await b.context.close();
});

test('sign-out removes the synced class and keeps the anonymous one', async ({ browser, request }) => {
  test.setTimeout(120_000);
  const me = identity();
  await verifiedAdult(request, me);
  const a = await device(browser, me);
  await createClass(a.page, 'Clasa I A');
  await chooseClass(a.page, 'Clasa I A');
  await a.page.goto('/cont');
  await passGate(a.page);
  await a.page.getByRole('button', { name: 'Ieși din cont' }).last().click();
  await expect(a.page).toHaveURL(/\/jocuri$/);
  const keys = await a.page.evaluate(() => Object.keys(localStorage));
  expect(keys.filter((k) => k.startsWith('poiana.progress.v1:'))).toEqual([]);
  for (const k of ['poiana.outbox.v1', 'poiana.sync.v1', 'poiana.classes.v1', 'poiana.session.v1']) expect(keys).not.toContain(k);
  expect((await stored(a.page, 'poiana.settings.v1') as { state: { activeClassId: string } }).state.activeClassId).toBe('local');
  await expect(a.page.getByTestId('sync-status')).toHaveCount(0);
  await a.context.close();
});
