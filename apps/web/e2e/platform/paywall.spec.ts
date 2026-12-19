import { test, expect, type Page } from '@playwright/test';
import { fromNetwork, identity, passGate, platformOnly, signIn, verifiedAdult } from './support';

/**
 * Doc 13 Phase 17 §12 (doc 14 §8.3 `paywall.spec.ts`): children never see a price, a plan's name or a way to buy, in
 * either language; the trial starts from the plans page behind the gate; signing out removes the statement and the
 * pack. The games and their level locks are being rebuilt; their checks come back with them.
 */
platformOnly();

const settled = (page: Page) => page.addInitScript(() => {
  if (!localStorage.getItem('poiana.settings.v1')) {
    localStorage.setItem('poiana.settings.v1', JSON.stringify({ state: { welcomed: true, classroomPromptSeen: true }, version: 1 }));
  }
});
const setSettings = (page: Page, patch: Record<string, unknown>) => page.evaluate((p) => {
  const s = JSON.parse(localStorage.getItem('poiana.settings.v1') ?? '{"state":{},"version":1}') as { state: Record<string, unknown> };
  localStorage.setItem('poiana.settings.v1', JSON.stringify({ ...s, state: { ...s.state, ...p } }));
}, patch);

/** The visible text and the accessible names of the page. */
const pageText = (page: Page) => page.evaluate(() => [
  document.body.innerText,
  ...[...document.querySelectorAll('[aria-label],[title],[alt]')].map((e) => [e.getAttribute('aria-label'), e.getAttribute('title'), e.getAttribute('alt')].join(' ')),
].join('\n'));

// Currency, plan names (doc 18 §1 proposals) and the words for buying, in both languages. „Profesor”/„Școală” and
// „Pietre prețioase” (the games' gems: precious stones) is not „preț” (a price), hence `pre[țţt](?!io)`.
// „Teacher”/„School” are also ordinary words of a school product, and „plan” is a word of the games themselves
// („cei mari fac un plan”), so what is checked is the distinctive names and the words of the plans page.
const FORBIDDEN = /[€$£]|\b(lei|RON|EUR|USD)\b|\bpre[țţt](?!io)\w*|\bprice\w*|\bplanuri(le)?\b|\bplanul (tău|clasei)\b|\byour plan\b|\bplans\b|\babonament\w*|\bsubscri\w*|\bpremium\b|\bcump[ăa]r\w*|\bbuy\w*|\bpurchas\w*|\bpl[ăa]t[ăeiu]\w*|\bpay\w*|\bFamilie\b|\bFamily\b|\bGratuit\b|\bperioad[ăa] de încercare\b|\btrial\b/i;

test('children see no price or plan; the trial starts from /planuri; signing out removes the statement and the pack', async ({ browser, request }) => {
  test.setTimeout(240_000);
  const me = identity();
  await verifiedAdult(request, me);
  const ctx = await browser.newContext();
  const page = await ctx.newPage();
  await fromNetwork(page, me.forwarded);
  await settled(page);
  await signIn(page, me.email);
  await expect(page.getByTestId('account-hello')).toBeVisible();
  await expect.poll(() => page.evaluate(() => !!localStorage.getItem('poiana.entitlements.v1'))).toBe(true);

  // Children's screens, in both languages: no price, no plan, no way to buy.
  for (const locale of ['ro', 'en']) {
    await setSettings(page, { locale });
    await page.goto('/jocuri');
    await page.waitForLoadState('networkidle');
    expect(await pageText(page), `${locale} /jocuri`).not.toMatch(FORBIDDEN);
  }
  await setSettings(page, { locale: 'ro' });

  // The trial, from /planuri behind the gate.
  await page.goto('/planuri');
  await passGate(page);
  await expect(page).toHaveURL(/\/planuri$/);
  await expect(page.getByTestId('plan-family')).toContainText('Preț de stabilit');
  await page.getByTestId('start-trial').click();
  await expect(page.getByTestId('plans-current')).toContainText('Perioadă de încercare');

  // Signing out removes the statement and the pack.
  await page.goto('/cont');
  await passGate(page);
  await page.getByRole('button', { name: 'Ieși din cont' }).click();
  await expect(page).toHaveURL(/\/jocuri$/);
  await expect.poll(() => page.evaluate(async () => [
    localStorage.getItem('poiana.entitlements.v1'), localStorage.getItem('poiana.pack.v1'), await caches.has('poiana-plus-v1'),
  ])).toEqual([null, null, false]);
  await ctx.close();
});

test('the trial is once per account', async ({ request }) => {
  const me = identity();
  await verifiedAdult(request, me);
  const headers = { Origin: process.env.E2E_API_URL ?? '', 'Content-Type': 'application/json', ...me.forwarded };
  const signedIn = await request.post('/api/auth/sign-in/email', { headers, data: { email: me.email, password: 'o frază destul de lungă 42' } });
  expect(signedIn.status()).toBe(200);
  expect((await request.post('/api/v1/me/trial', { headers, data: {} })).status()).toBe(201);
  const again = await request.post('/api/v1/me/trial', { headers, data: {} });
  expect(again.status()).toBe(409);
  expect((await again.json() as { code: string }).code).toBe('limit.reached');
  const e = await (await request.get('/api/v1/me/entitlements', { headers })).json() as { capabilities: string[]; trial: { available: boolean } };
  expect(e.capabilities).toContain('content.plus');
  expect(e.trial.available).toBe(false);
});
