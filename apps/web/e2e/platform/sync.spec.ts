import { test, expect, type Browser, type Page } from '@playwright/test';
import { level, openLevel, playNavScript, success } from '../support/play';
import { API, fromNetwork, identity, passGate, platformOnly, signIn, verifiedAdult } from './support';

/**
 * Doc 13 Phase 15: classes and progress sync. A level played offline on one device reaches another device of the same
 * class; sign-out removes the synced class and keeps the anonymous one; an attempt whose answer was lost is stored once.
 */
platformOnly();

const NAV = 'drumul-lui-tup';
const navScript = (id: string) => (level(NAV, id).verified.example as string[]).map((k) => {
  const [dir, t] = k.split('*'); return { type: 'move', command: { dir: dir!, times: Number(t ?? 1) } };
});
const welcomed = (page: Page) => page.addInitScript(() => {
  if (!localStorage.getItem('poiana.settings.v1')) {
    localStorage.setItem('poiana.settings.v1', JSON.stringify({ state: { welcomed: true, classroomPromptSeen: true }, version: 1 }));
  }
});
const stored = (page: Page, key: string) => page.evaluate((k) => JSON.parse(localStorage.getItem(k) ?? 'null') as unknown, key);
const outbox = async (page: Page) => ((await stored(page, 'poiana.outbox.v1')) as unknown[] | null) ?? [];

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
const serverProgress = async (page: Page, id: string) =>
  (await page.request.get(`/api/v1/classes/${id}/progress`)).json() as Promise<{ levels: { levelId: string; completions: number }[]; history: { id: string }[] }>;

test('a level played offline on device A is seen on device B once A is online', async ({ browser, request }) => {
  test.setTimeout(120_000);
  const me = identity();
  await verifiedAdult(request, me);
  const a = await device(browser, me);
  await createClass(a.page, 'Grupa mare');
  await chooseClass(a.page, 'Grupa mare');
  await expect(a.page.getByTestId('device-class')).toContainText('Grupa mare');
  const id = await classId(a.page);
  expect(id).toMatch(/^[0-9a-f-]{36}$/);

  // The level opens online, then the network goes; the attempt waits in the outbox.
  await openLevel(a.page, NAV, 'nav-01');
  await a.context.setOffline(true);
  await playNavScript(a.page, navScript('nav-01'));
  await success(a.page);
  await expect.poll(() => outbox(a.page)).toHaveLength(1);
  expect(JSON.stringify(await outbox(a.page))).toContain('"levelId":"nav-01"');

  // The network returns: the outbox empties without a reload, and the header says the progress is in the account.
  await a.context.setOffline(false);
  await expect.poll(() => outbox(a.page), { timeout: 20_000 }).toHaveLength(0);
  expect((await serverProgress(a.page, id)).levels).toEqual([expect.objectContaining({ levelId: 'nav-01', completions: 1 })]);
  await a.page.goto('/jocuri');
  await expect(a.page.getByTestId('sync-status')).toHaveAttribute('data-state', 'synced');

  // Device B chooses the same class and sees the level done; its own local class is untouched.
  const b = await device(browser, me);
  await chooseClass(b.page, 'Grupa mare');
  await b.page.goto('/progres');
  await expect(b.page.getByTestId('synced-class-name')).toContainText('Grupa mare');
  await expect(b.page.getByText('Progresul acestei clase este salvat pe acest dispozitiv și în contul dumneavoastră.')).toBeVisible();
  await expect(b.page.getByTestId('report-row-nav-01')).toBeVisible();
  await expect(b.page.getByTestId('report-reset')).toHaveCount(0);                  // „Șterge progresul” only for the local class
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

test('local progress is added only when asked; sign-out removes the synced class and keeps the anonymous one', async ({ browser, request }) => {
  test.setTimeout(120_000);
  const me = identity();
  await verifiedAdult(request, me);
  const a = await device(browser, me);
  // Some progress in the local class first.
  await openLevel(a.page, NAV, 'nav-01');
  await playNavScript(a.page, navScript('nav-01'));
  await success(a.page);
  const local = await stored(a.page, 'poiana.progress.v1') as { state: { history: { id: string }[] } };
  expect(local.state.history).toHaveLength(1);

  await createClass(a.page, 'Clasa I A');
  await chooseClass(a.page, 'Clasa I A');
  await expect(a.page.getByTestId('add-offer')).toContainText('Vrei să adaugi progresul de pe acest dispozitiv la clasa «Clasa I A»?');
  await a.page.getByRole('button', { name: 'Adaugă', exact: true }).click();
  await expect(a.page.getByText('Am adăugat o încercare la clasa «Clasa I A».')).toBeVisible();
  const id = await classId(a.page);
  await expect.poll(async () => (await serverProgress(a.page, id)).history.map((h) => h.id)).toEqual([local.state.history[0]!.id]);

  // Choosing the class again does not ask again.
  await a.page.getByRole('button', { name: 'Joacă pentru clasa locală' }).click();
  await chooseClass(a.page, 'Clasa I A');
  await expect(a.page.getByTestId('add-offer')).toHaveCount(0);

  await a.page.goto('/cont');
  await passGate(a.page);
  await a.page.getByRole('button', { name: 'Ieși din cont' }).last().click();
  await expect(a.page).toHaveURL(/\/jocuri$/);
  const keys = await a.page.evaluate(() => Object.keys(localStorage));
  expect(keys.filter((k) => k.startsWith('poiana.progress.v1:'))).toEqual([]);
  for (const k of ['poiana.outbox.v1', 'poiana.sync.v1', 'poiana.classes.v1', 'poiana.session.v1']) expect(keys).not.toContain(k);
  expect((await stored(a.page, 'poiana.settings.v1') as { state: { activeClassId: string } }).state.activeClassId).toBe('local');
  expect((await stored(a.page, 'poiana.progress.v1') as { state: { history: { id: string }[] } }).state.history.map((h) => h.id))
    .toEqual(local.state.history.map((h) => h.id));
  await expect(a.page.getByTestId('sync-status')).toHaveCount(0);
  await a.context.close();
});

test('acceptance: the network is cut mid-level and the attempt is stored once', async ({ browser, request }) => {
  test.setTimeout(120_000);
  const me = identity();
  await verifiedAdult(request, me);
  const a = await device(browser, me);
  await createClass(a.page, 'Grupa mică');
  await chooseClass(a.page, 'Grupa mică');
  const id = await classId(a.page);
  // The first send reaches the server but its answer is lost; the device sends the same event again.
  let lost = 0;
  await a.page.route('**/api/v1/sync', async (route) => {
    const body = route.request().postDataJSON() as { events: unknown[] };
    if (!lost && body.events.length) { lost++; await route.fetch(); await route.abort('connectionreset'); return; }
    await route.continue();
  });

  await openLevel(a.page, NAV, 'nav-01');
  const script = navScript('nav-01');
  await playNavScript(a.page, script.slice(0, 1));
  await a.context.setOffline(true);                                                 // mid-level
  await playNavScript(a.page, script.slice(1));
  await success(a.page);
  await a.context.setOffline(false);
  await expect.poll(() => outbox(a.page), { timeout: 60_000 }).toHaveLength(0);
  expect(lost).toBe(1);
  const p = await serverProgress(a.page, id);
  expect(p.history).toHaveLength(1);
  expect(p.levels).toEqual([expect.objectContaining({ levelId: 'nav-01', completions: 1 })]);
  await a.context.close();
});
