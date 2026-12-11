import { test, expect, type Browser, type Page } from '@playwright/test';
import { createHmac, randomUUID } from 'node:crypto';
import { API, PASSWORD, fromNetwork, identity, passGate, platformOnly, signIn, totp, verifiedAdult } from './support';

/**
 * Doc 13 Phase 18 §12 without the provider's test mode (no test keys: D-089). The API runs in webhook-only mode with a
 * secret made for the run, and the spec signs events as the provider does:
 *   STRIPE_WEBHOOK_SECRET=$S (API) and E2E_WEBHOOK_SECRET=$S (spec)
 * The back-office test marks its adult as staff in the database: E2E_DATABASE_URL, the API's own database.
 */
platformOnly();

const SECRET = process.env.E2E_WEBHOOK_SECRET ?? '';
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
  return { ctx, page };
}
const entitlements = async (page: Page) => (await (await page.request.get('/api/v1/me/entitlements')).json()) as { plan: string; capabilities: string[] };
/** A full load of an adult page: the gate is asked again, as after any reload. */
async function open(page: Page, path?: string) {
  if (path) await page.goto(path); else await page.reload();
  await passGate(page);
}
const day = (offset: number) => new Date(Date.now() + offset * 86_400_000).toISOString().slice(0, 10);

/** The provider's signature header (`t=…,v1=…`: HMAC-SHA256 of `t.payload`). */
const sign = (payload: string, secret = SECRET, t = Math.floor(Date.now() / 1000)) =>
  `t=${t},v1=${createHmac('sha256', secret).update(`${t}.${payload}`).digest('hex')}`;

test('a school asks for an offer; staff create its licence; its owner gets the school plan', async ({ browser, request }) => {
  test.skip(!DATABASE, 'needs E2E_DATABASE_URL to mark an adult as staff');
  test.setTimeout(150_000);
  const owner = { ...identity(), name: 'Maria Directoare' };
  const staff = { ...identity(), name: 'Echipa Poiana' };
  await verifiedAdult(request, owner);
  await verifiedAdult(request, staff);
  const school = `Școala Gimnazială ${randomUUID().slice(0, 6)}`;

  // The owner creates the school, then asks for an offer.
  const o = await adult(browser, owner);
  await signIn(o.page, owner.email);
  await expect(o.page.getByTestId('account-hello')).toBeVisible();
  await o.page.getByRole('link', { name: 'Școala mea' }).click();
  await o.page.getByLabel('Numele școlii').fill(school);
  await o.page.getByRole('button', { name: 'Creează școala' }).click();
  await expect(o.page.getByRole('heading', { level: 1, name: school })).toBeVisible();
  expect((await entitlements(o.page)).plan).toBe('free');

  await open(o.page, '/planuri');
  await o.page.getByTestId('school-request-link').click();
  await expect(o.page).toHaveURL(/\/planuri\/scoala$/);
  await o.page.getByLabel('Numele școlii').fill(school);
  await o.page.getByLabel('Localitatea').fill('Cluj-Napoca');
  await o.page.getByLabel('Numele tău').fill(owner.name);
  await o.page.getByRole('radio', { name: 'Director' }).check();
  await o.page.getByLabel('Câți profesori ar folosi Poiana').fill('12');
  await o.page.getByRole('button', { name: 'Trimite cererea' }).click();
  await expect(o.page.getByText('Cererea a fost trimisă. Îți scriem la adresa contului.')).toBeVisible();

  // An adult who is not staff is refused by the server and told so by the page.
  await open(o.page, '/admin/cereri');
  await expect(o.page.getByTestId('not-staff')).toBeVisible();
  expect((await o.page.request.get('/api/v1/admin/school-requests')).status()).toBe(404);

  // Staff: marked in the database, then a second factor, which the back office requires.
  const { default: pg } = await import('pg');
  const db = new pg.Client({ connectionString: DATABASE });
  await db.connect();
  try { await db.query('update "user" set staff = true where email = $1', [staff.email]); } finally { await db.end(); }
  const s = await adult(browser, staff);
  await signIn(s.page, staff.email);
  await expect(s.page.getByTestId('account-hello')).toBeVisible();
  await open(s.page, '/admin/cereri');
  await expect(s.page.getByText('Activează al doilea factor ca să folosești administrarea.')).toBeVisible();
  await open(s.page, '/cont/securitate');
  await s.page.getByRole('button', { name: 'Pornește al doilea factor' }).click();
  await s.page.getByLabel('Parola').fill(PASSWORD);
  await s.page.getByRole('button', { name: 'Pornește al doilea factor' }).click();
  const secret = (await s.page.getByTestId('totp-secret').textContent())!;
  await s.page.getByLabel('Codul din aplicația de autentificare').fill(await totp(secret));
  await s.page.getByRole('button', { name: 'Verifică și pornește' }).click();
  await expect(s.page.getByTestId('two-factor-state')).toHaveText('Este pornit.');

  await open(s.page, '/admin/cereri');
  const item = s.page.getByTestId('school-request').filter({ hasText: school });
  await expect(item).toContainText('12 profesori');
  // The address is masked until revealed (Phase 19); the reveal goes to the audit log.
  await expect(item).not.toContainText(owner.email);
  await item.getByRole('button', { name: 'Arată adresa' }).click();
  await expect(item.getByTestId('revealed-email')).toHaveText(owner.email);
  await item.getByRole('button', { name: 'Creează licența' }).click();
  await expect(s.page).toHaveURL(/\/admin\/licente\?cerere=/);
  await s.page.getByRole('button', { name: 'Caută', exact: true }).click();
  await s.page.getByRole('radio', { name: school }).check();
  await s.page.getByLabel('Prima zi').fill(day(-1));
  await s.page.getByLabel('Ultima zi').fill('2020-01-01');
  await s.page.getByLabel('Numărul facturii sau al contractului').fill('F-2026-001');
  await s.page.getByRole('button', { name: 'Creează licența' }).click();
  await expect(s.page.getByText('Ultima zi este după prima.')).toBeVisible();
  await s.page.getByLabel('Ultima zi').fill(day(365));
  await s.page.getByRole('button', { name: 'Creează licența' }).click();
  await expect(s.page.getByText(`Licența pentru „${school}” a fost creată.`)).toBeVisible();

  // The owner has the school plan at the next refresh; the request is marked as licensed.
  await expect.poll(async () => (await entitlements(o.page)).plan).toBe('school');
  expect((await entitlements(o.page)).capabilities).toContain('content.plus');
  await open(s.page, '/admin/cereri');
  await s.page.getByRole('radio', { name: 'Licență creată' }).check();
  await expect(s.page.getByTestId('school-request').filter({ hasText: school })).toBeVisible();
  await o.ctx.close(); await s.ctx.close();
});

test('a subscription through signed events: active, cancelled until the period ends, a failed renewal, ended', async ({ browser, request }) => {
  test.skip(!SECRET, 'needs E2E_WEBHOOK_SECRET (the API started with the same STRIPE_WEBHOOK_SECRET)');
  test.setTimeout(90_000);
  const me = identity();
  await verifiedAdult(request, me);
  const a = await adult(browser, me);
  await signIn(a.page, me.email);
  await expect(a.page.getByTestId('account-hello')).toBeVisible();
  const { id: userId } = (await (await a.page.request.get('/api/v1/me')).json()) as { id: string };

  await open(a.page, '/cont/abonament');
  await expect(a.page.getByText('Nu ai un abonament.')).toBeVisible();

  const sub = `sub_e2e_${randomUUID().slice(0, 8)}`;
  const periodEnd = Math.floor(Date.now() / 1000) + 30 * 86_400;
  let n = 0;
  const deliver = (type: string, o: { status: string; cancel?: boolean; ended?: boolean }, secret = SECRET) => {
    const object = {
      id: sub, object: 'subscription', status: o.status, cancel_at_period_end: o.cancel ?? false, ended_at: o.ended ? Math.floor(Date.now() / 1000) : null,
      customer: `cus_${sub}`, metadata: { userId },
      items: { object: 'list', data: [{ id: 'si_1', current_period_end: periodEnd, price: { id: 'price_1', lookup_key: 'poiana_family_monthly' } }] },
    };
    const payload = JSON.stringify({ id: `evt_${sub}_${++n}`, object: 'event', type, created: Math.floor(Date.now() / 1000) + n, livemode: false, pending_webhooks: 0, request: null, api_version: '2026-11-18.endive', data: { object } });
    return request.post('/api/v1/billing/webhook', { headers: { 'Content-Type': 'application/json', 'Stripe-Signature': sign(payload, secret) }, data: payload });
  };

  // A forged event changes nothing.
  expect((await deliver('customer.subscription.created', { status: 'active' }, 'whsec_not_the_secret')).status()).toBe(403);
  expect((await entitlements(a.page)).plan).toBe('free');

  expect((await deliver('customer.subscription.created', { status: 'active' })).status()).toBe(200);
  await expect.poll(async () => (await entitlements(a.page)).plan).toBe('family');
  await open(a.page);
  await expect(a.page.getByTestId('subscription')).toHaveAttribute('data-state', 'active');
  await expect(a.page.getByTestId('subscription-state')).toHaveText('Activ.');
  await expect(a.page.getByText(/^Se reînnoiește pe /)).toBeVisible();

  expect((await deliver('customer.subscription.updated', { status: 'active', cancel: true })).status()).toBe(200);
  await open(a.page);
  await expect(a.page.getByTestId('subscription')).toHaveAttribute('data-state', 'canceling');
  await expect(a.page.getByTestId('subscription-state')).toContainText('Nivelurile rămân deschise până pe');
  expect((await entitlements(a.page)).plan).toBe('family');

  expect((await deliver('customer.subscription.updated', { status: 'past_due' })).status()).toBe(200);
  await open(a.page);
  await expect(a.page.getByTestId('subscription')).toHaveAttribute('data-state', 'past_due');
  expect((await entitlements(a.page)).plan).toBe('family');

  expect((await deliver('customer.subscription.deleted', { status: 'canceled', ended: true })).status()).toBe(200);
  await open(a.page);
  await expect(a.page.getByTestId('subscription')).toHaveAttribute('data-state', 'ended');
  await expect.poll(async () => (await entitlements(a.page)).plan).toBe('free');

  // Ended is final: a late event for the same subscription does not bring the plan back.
  expect((await deliver('customer.subscription.updated', { status: 'active' })).status()).toBe(200);
  expect((await entitlements(a.page)).plan).toBe('free');
  await a.ctx.close();
});
