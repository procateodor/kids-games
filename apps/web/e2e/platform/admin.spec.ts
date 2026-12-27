import { test, expect, type Browser, type Page } from '@playwright/test';
import { seriousViolations as axe } from '../support/axe';
import { API, PASSWORD, fromNetwork, identity, passGate, platformOnly, signIn, totp, verifiedAdult } from './support';

/**
 * Doc 13 Phase 19 §12 (`admin.spec`, doc 14 §8.2): the back office answers 404 to anyone who is not staff, a paired
 * board included, is never in the precache, masks addresses until an audited reveal; no child-facing screen ever
 * renders an e-mail address. Marking an adult as staff needs the API's database: E2E_DATABASE_URL.
 */
platformOnly();

const DATABASE = process.env.E2E_DATABASE_URL ?? '';
const welcomed = (page: Page) => page.addInitScript(() => {
  if (!localStorage.getItem('poiana.settings.v1')) {
    localStorage.setItem('poiana.settings.v1', JSON.stringify({ state: { welcomed: true, classroomPromptSeen: true }, version: 1 }));
  }
});
async function adult(browser: Browser, me: ReturnType<typeof identity>) {
  const ctx = await browser.newContext({ baseURL: API });
  const page = await ctx.newPage();
  await fromNetwork(page, me.forwarded);
  await welcomed(page);
  await signIn(page, me.email);
  await expect(page.getByTestId('account-hello')).toBeVisible();
  return { ctx, page };
}
const open = async (page: Page, path: string) => { await page.goto(path); await passGate(page); };

const ADMIN_API = ['/api/v1/admin/users?q=ab', '/api/v1/admin/schools', '/api/v1/admin/audit', '/api/v1/admin/webhooks', '/api/v1/admin/switches',
  '/api/v1/admin/privacy-requests', '/api/v1/admin/school-requests', '/api/v1/admin/licences', '/api/v1/admin/grants'];

test('not staff: every back-office endpoint is 404, the pages say so, and the service worker never holds them', async ({ browser, request }) => {
  const me = identity();
  await verifiedAdult(request, me);
  const a = await adult(browser, me);
  for (const path of ADMIN_API) expect([path, (await a.page.request.get(path)).status()]).toEqual([path, 404]);
  for (const path of ADMIN_API) expect([path, (await request.get(path)).status()]).toEqual([path, 404]);
  await open(a.page, '/admin/utilizatori');
  await expect(a.page.getByTestId('not-staff')).toBeVisible();
  // the worker knows no version (D-279): what it keeps is told by the build's list, and neither names the back office
  const kept = await request.get('/offline.json');
  expect(kept.status()).toBe(200);
  const files = Object.keys((await kept.json() as { files: Record<string, string> }).files);
  expect(files).toContain('index.html');
  expect(files.filter((f) => /admin-|reporting-/.test(f))).toEqual([]);
  expect(await (await request.get('/sw.js')).text()).not.toMatch(/admin-/);
  await a.ctx.close();
});

test('no child-facing screen renders an e-mail address, even with an adult signed in on the device', async ({ browser, request }) => {
  const me = identity();
  await verifiedAdult(request, me);
  const a = await adult(browser, me);
  for (const path of ['/jocuri']) {
    await a.page.goto(path);
    await a.page.waitForLoadState('networkidle');
    const text = await a.page.evaluate(() => [document.body.innerText, ...[...document.querySelectorAll('[aria-label],[title],[alt]')]
      .map((e) => `${e.getAttribute('aria-label')} ${e.getAttribute('title')} ${e.getAttribute('alt')}`)].join('\n'));
    expect([path, /[\w.+-]+@[\w-]+\.[\w.]+/.test(text)]).toEqual([path, false]);
  }
  await a.ctx.close();
});

test('staff with a second factor: a user found with the address masked, revealed once, and both in the audit log', async ({ browser, request }) => {
  test.skip(!DATABASE, 'needs E2E_DATABASE_URL to mark an adult as staff');
  test.setTimeout(150_000);
  const user = { ...identity(), name: 'Ioana Căutată' };
  const staff = { ...identity(), name: 'Echipa Poiana' };
  await verifiedAdult(request, user);
  await verifiedAdult(request, staff);
  const { default: pg } = await import('pg');
  const db = new pg.Client({ connectionString: DATABASE });
  await db.connect();
  try { await db.query('update "user" set staff = true where email = $1', [staff.email]); } finally { await db.end(); }

  const s = await adult(browser, staff);
  await open(s.page, '/cont/securitate');
  await s.page.getByRole('button', { name: 'Pornește al doilea factor' }).click();
  await s.page.getByLabel('Parola').fill(PASSWORD);
  await s.page.getByRole('button', { name: 'Pornește al doilea factor' }).click();
  const secret = (await s.page.getByTestId('totp-secret').textContent())!;
  await s.page.getByLabel('Codul din aplicația de autentificare').fill(await totp(secret));
  await s.page.getByRole('button', { name: 'Verifică și pornește' }).click();
  await expect(s.page.getByTestId('two-factor-state')).toHaveText('Este pornit.');

  await open(s.page, '/admin/utilizatori');
  await s.page.getByRole('searchbox', { name: 'Caută după adresă sau nume' }).fill(user.email);
  await s.page.getByRole('button', { name: 'Caută', exact: true }).click();
  const row = s.page.getByTestId('admin-user');
  await expect(row).toHaveCount(1);
  await expect(row).toContainText(`${user.email[0]}***@example.test`);
  await expect(row).not.toContainText(user.email);
  await row.getByRole('button', { name: 'Deschide' }).click();
  const detail = s.page.getByTestId('admin-user-detail');
  await expect(detail).toContainText('Ioana Căutată');
  expect(await axe(s.page), 'users').toEqual([]);
  await detail.getByRole('button', { name: 'Arată adresa' }).click();
  await expect(detail.getByTestId('revealed-email')).toHaveText(user.email);

  await s.page.getByRole('link', { name: 'Jurnal', exact: true }).click();
  const entries = s.page.getByTestId('audit-entry');
  await expect(entries.nth(0)).toContainText('email.reveal');
  await expect(entries.nth(1)).toContainText('user.view');
  await expect(entries.nth(0)).toContainText('Echipa Poiana');
  expect(await axe(s.page), 'audit').toEqual([]);

  for (const [link, name] of [['Școli', 'schools'], ['Cereri privind datele', 'data requests'], ['Evenimente de plată', 'webhooks'], ['Comutatoare', 'switches']] as const) {
    await s.page.getByRole('link', { name: link, exact: true }).click();
    await expect(s.page.getByRole('heading', { level: 1, name: link })).toBeVisible();
    expect(await axe(s.page), name).toEqual([]);
  }
  await expect(s.page.getByTestId('switch-maintenance')).toHaveAttribute('data-on', 'false');
  await s.ctx.close();
});
