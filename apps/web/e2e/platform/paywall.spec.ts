import { test, expect, type Page } from '@playwright/test';
import { openLevel } from '../support/play';
import { LEVELS } from '../support/catalog';
import { fromNetwork, identity, passGate, platformOnly, signIn, verifiedAdult } from './support';

/**
 * Doc 13 Phase 17 §12 (doc 14 §8.3 `paywall.spec.ts`): a free account sees 16 levels open and 14 closed; a trial opens
 * all 30; plus levels play offline from the pack while the statement is valid; signing out removes the pack. Children
 * never see a price, a plan's name or a way to buy, in either language.
 */
platformOnly();

const GAMES = ['drumul-lui-tup', 'balanta-lui-martinel'];
// The offline pack holds every plus level of every game, not only the two games counted on screen.
const PLUS_LEVELS = LEVELS.filter((l) => l.access === 'plus').length;

const settled = (page: Page) => page.addInitScript(() => {
  if (!localStorage.getItem('poiana.settings.v1')) {
    localStorage.setItem('poiana.settings.v1', JSON.stringify({ state: { welcomed: true, classroomPromptSeen: true }, version: 1 }));
  }
});
const setSettings = (page: Page, patch: Record<string, unknown>) => page.evaluate((p) => {
  const s = JSON.parse(localStorage.getItem('poiana.settings.v1') ?? '{"state":{},"version":1}') as { state: Record<string, unknown> };
  localStorage.setItem('poiana.settings.v1', JSON.stringify({ ...s, state: { ...s.state, ...p } }));
}, patch);

/** Every level node of both games, band by band: how many are open and how many show the lock. */
async function census(page: Page) {
  let open = 0; let locked = 0;
  for (const game of GAMES) {
    await page.goto(`/jocuri/${game}`);
    const tabs = page.getByRole('tab');
    await expect(tabs.first()).toBeVisible();
    for (let i = 0; i < await tabs.count(); i++) {
      await tabs.nth(i).click();
      const nodes = page.locator('#band-panel [data-testid^="level-node-"]');
      await expect(nodes.first()).toBeVisible();
      const n = await nodes.count();
      const l = await page.locator('#band-panel [data-testid^="level-node-"]:has([data-testid="lock-badge"])').count();
      open += n - l; locked += l;
    }
  }
  return { open, locked };
}

/** A plus level reached anyway: the sheet with its one sentence, and the level does not start. */
async function expectLockedSheet(page: Page, id: string, reason = 'no-plan') {
  await page.goto(`/joaca/drumul-lui-tup/${id}`);
  await expect(page.getByTestId('locked-sheet')).toHaveAttribute('data-reason', reason);
  await expect(page.getByTestId('host-state')).toHaveCount(0);
}

/** The visible text and the accessible names of the page. */
const pageText = (page: Page) => page.evaluate(() => [
  document.body.innerText,
  ...[...document.querySelectorAll('[aria-label],[title],[alt]')].map((e) => [e.getAttribute('aria-label'), e.getAttribute('title'), e.getAttribute('alt')].join(' ')),
].join('\n'));

// Currency, plan names (doc 18 §1 proposals) and the words for buying, in both languages. „Profesor”/„Școală” and
// „Teacher”/„School” are also ordinary words of a school product, and „plan” is a word of the games themselves
// („cei mari fac un plan”), so what is checked is the distinctive names and the words of the plans page.
const FORBIDDEN = /[€$£]|\b(lei|RON|EUR|USD)\b|\bpre[țţt]\w*|\bprice\w*|\bplanuri(le)?\b|\bplanul (tău|clasei)\b|\byour plan\b|\bplans\b|\babonament\w*|\bsubscri\w*|\bpremium\b|\bcump[ăa]r\w*|\bbuy\w*|\bpurchas\w*|\bpl[ăa]t[ăeiu]\w*|\bpay\w*|\bFamilie\b|\bFamily\b|\bGratuit\b|\bperioad[ăa] de încercare\b|\btrial\b/i;

test('free: 16 open and 14 locked; the trial opens all 30; the pack plays offline; signing out removes it', async ({ browser, request }) => {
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

  // Free account: the plus levels show the lock; a tap says one sentence and opens nothing.
  expect(await census(page)).toEqual({ open: 16, locked: 14 });
  await page.goto('/jocuri/drumul-lui-tup');
  await page.getByRole('tab').last().click();
  const lockedNode = page.locator('#band-panel [data-testid^="level-node-"]:has([data-testid="lock-badge"])').first();
  await lockedNode.click();
  await expect(page.getByTestId('locked-plate')).toHaveText('Nivelul acesta se deschide cu un adult.');
  await expect(page).toHaveURL(/\/jocuri\/drumul-lui-tup$/);
  await expectLockedSheet(page, 'nav-13');
  await expect(page.getByTestId('locked-sheet')).toContainText('Nivelul acesta se deschide cu un adult.');
  // The server refuses too: the lock in the interface is presentation only.
  expect((await page.request.get('/api/v1/content/levels/drumul-lui-tup/nav-13', { headers: me.forwarded })).status()).toBe(403);

  // Children's screens, in both languages: no price, no plan, no way to buy.
  for (const locale of ['ro', 'en']) {
    await setSettings(page, { locale });
    for (const path of ['/jocuri', ...GAMES.map((g) => `/jocuri/${g}`), '/album', '/progres', '/joaca/drumul-lui-tup/nav-13']) {
      await page.goto(path);
      await page.waitForLoadState('networkidle');
      const text = await pageText(page);
      expect(text, `${locale} ${path}`).not.toMatch(FORBIDDEN);
    }
    await page.goto('/jocuri/drumul-lui-tup');
    await page.getByRole('tab').last().click();
    await page.locator('#band-panel [data-testid^="level-node-"]:has([data-testid="lock-badge"])').first().click();
    expect(await pageText(page), `${locale} locked plate`).not.toMatch(FORBIDDEN);
  }
  await setSettings(page, { locale: 'ro' });

  // Classroom mode hides the locked levels and the way to the adult area.
  await setSettings(page, { classroomMode: true });
  expect(await census(page)).toEqual({ open: 16, locked: 0 });
  await expectLockedSheet(page, 'nav-13');
  await expect(page.getByTestId('locked-adults')).toHaveCount(0);
  await setSettings(page, { classroomMode: false });
  await page.goto('/jocuri');

  // The trial, from /planuri behind the gate: every level opens.
  await expectLockedSheet(page, 'nav-13');
  await page.getByTestId('locked-adults').click();
  await passGate(page);
  await expect(page).toHaveURL(/\/planuri$/);
  await expect(page.getByTestId('plan-family')).toContainText('Preț de stabilit');
  await page.getByTestId('start-trial').click();
  await expect(page.getByTestId('plans-current')).toContainText('Perioadă de încercare');
  expect(await census(page)).toEqual({ open: 30, locked: 0 });
  await openLevel(page, 'drumul-lui-tup', 'nav-13');

  // „Descarcă pentru offline”, then without a network a plus level never opened before plays from the pack.
  await page.goto('/planuri');
  await passGate(page);
  await page.getByRole('button', { name: 'Descarcă pentru offline' }).click();
  await expect(page.getByTestId('pack-saved')).toContainText(`${PLUS_LEVELS} niveluri salvate`);
  await ctx.setOffline(true);
  await openLevel(page, 'drumul-lui-tup', 'nav-15');
  await openLevel(page, 'balanta-lui-martinel', 'bal-14');
  await ctx.setOffline(false);

  // Signing out removes the statement and the pack; the plus levels are locked again.
  await page.goto('/cont');
  await passGate(page);
  await page.getByRole('button', { name: 'Ieși din cont' }).click();
  await expect(page).toHaveURL(/\/jocuri$/);
  await expect.poll(() => page.evaluate(async () => [
    localStorage.getItem('poiana.entitlements.v1'), localStorage.getItem('poiana.pack.v1'), await caches.has('poiana-plus-v1'),
  ])).toEqual([null, null, false]);
  await ctx.setOffline(true);
  await expectLockedSheet(page, 'nav-15');
  await ctx.setOffline(false);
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
