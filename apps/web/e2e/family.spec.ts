import { test, expect, type Page } from '@playwright/test';
import { seriousViolations as axe } from './support/axe';
import { controlsPastPadding, textOverflows } from './support/overflow';
import { returningVisit } from './support/visit';

/**
 * The adults' corner of the static site and „Cine se joacă?”: the whole way, from the settings to a second child who
 * plays with a record of their own, with nothing typed kept anywhere and nothing sent. Then every page of it: axe in the
 * three looks, and no text cut or run over at the sizes people hold. Desktop project only; sizes are set per test.
 */
test.skip(() => test.info().project.name !== 'desktop', 'runs on the desktop project');
test.beforeEach(async ({ page }) => { await returningVisit(page); });

/** Made for this run: no password is written down here. */
const password = Array.from(crypto.getRandomValues(new Uint8Array(16)), (n) => 'abcdefghjkmnpqrstuvwxyz'[n % 23]).join('');
const seed = (page: Page, state: Record<string, unknown> = {}) => page.addInitScript((s) => {
  if (!localStorage.getItem('poiana.settings.v1')) localStorage.setItem('poiana.settings.v1', JSON.stringify({ state: { welcomed: true, classroomPromptSeen: true, ...s }, version: 1 }));
}, state);
async function passGate(page: Page) {
  const q = page.getByTestId('gate-question');
  await expect(q).toBeVisible();
  for (const d of String(Number(await q.getAttribute('data-a')) * Number(await q.getAttribute('data-b')))) await page.getByRole('button', { name: d, exact: true }).click();
  await page.getByRole('button', { name: /^(Continuă|Continue)$/ }).click();
}
const runs = (page: Page, key: string) => page.evaluate((k) => (JSON.parse(localStorage.getItem(k) ?? 'null') as { state?: { data?: { stats?: { runs?: number } } } } | null)?.state?.data?.stats?.runs ?? 0, key);

test('from the settings to a second child: an account of this device, a face, a record of their own', async ({ page, context, baseURL }) => {
  test.setTimeout(120_000);
  const sent: string[] = [];
  context.on('request', (r) => { const u = new URL(r.url()); if (u.protocol.startsWith('http') && (u.origin !== new URL(baseURL!).origin || r.method() === 'POST' || r.url().includes(password))) sent.push(r.url()); });
  await seed(page);
  await page.addInitScript(() => {
    if (!localStorage.getItem('poiana.gamification.v1')) localStorage.setItem('poiana.gamification.v1', JSON.stringify({ state: { data: { stats: { bestLength: 5, bestCombo: 0, foodTotal: 3, powerUpsTotal: 0, playMs: 30_000, runs: 7, wins: 0 } } }, version: 2 }));
  });
  await page.goto('/jocuri');
  await expect(page.getByTestId('who-key')).toHaveCount(0);                                 // one child: nothing in the way
  await page.getByTestId('header-settings').click();
  await page.getByTestId('settings-sheet').getByRole('button', { name: 'Pentru adulți' }).click();
  await expect(page.getByRole('textbox')).toHaveCount(0);
  await passGate(page);
  await page.getByRole('link', { name: 'Fă-ți un cont' }).click();
  await page.getByLabel('Un nume sau adresa de e-mail').fill('ana@example.test');
  await page.getByLabel('Parola').fill(password);
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { name: 'Cine se joacă aici' })).toBeVisible();
  await page.getByRole('button', { name: 'Adaugă un copil' }).click();
  await page.getByRole('group', { name: 'Alege o față' }).getByRole('button', { name: 'Mimi' }).click();
  await expect(page.getByText('Mimi se poate juca de acum aici.')).toBeVisible();
  await page.getByRole('link', { name: 'Cine se joacă?' }).click();

  await page.getByRole('button', { name: 'Mimi', exact: true }).click();
  await expect(page).toHaveURL(/\/jocuri\/$/);
  await expect(page.getByRole('heading', { name: 'Bun venit! Hai să ne jucăm!' })).toBeVisible();   // their first day
  await expect(page.getByTestId('who-key')).toHaveAccessibleName('Cine se joacă? Acum: Mimi');
  expect(await runs(page, 'poiana.gamification.v1')).toBe(7);

  // back to the first child, whose things are all there; then the account is left, and the faces stay
  await page.getByTestId('who-key').click();
  await page.getByRole('button', { name: 'Țup', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Jocuri', level: 1 })).toBeVisible();
  await page.locator('[data-slot="foot"]').getByRole('link', { name: 'Pentru adulți' }).click();
  await passGate(page);
  await page.getByRole('button', { name: 'Ieși din cont' }).click();
  await expect(page).toHaveURL(/\/jocuri\/?$/);
  await expect(page.getByTestId('who-key')).toBeVisible();

  const kept = await page.evaluate(() => JSON.stringify({ ...localStorage, ...sessionStorage, cookie: document.cookie }));
  expect(kept.includes(password), 'the password is kept somewhere').toBe(false);
  expect(kept).not.toContain('ana@example.test');
  expect(sent).toEqual([]);
});

test('a switch works offline once the app is saved on the device', async ({ page, context }) => {
  test.setTimeout(120_000);
  await seed(page);
  await page.addInitScript(() => { if (!localStorage.getItem('poiana.who.v1')) localStorage.setItem('poiana.who.v1', JSON.stringify({ v: 1, now: '', kids: [{ id: '', face: 'tup' }, { id: 'abc234', face: 'oac' }] })); });
  await page.goto('/jocuri');
  await expect(page.getByTestId('offline-badge')).toHaveAttribute('data-state', 'ready', { timeout: 60_000 });
  await page.evaluate(() => navigator.serviceWorker.ready);
  await context.setOffline(true);
  await page.goto('/jocuri');                                                               // (served by the saved copy from here on)
  await page.getByTestId('who-key').click();
  await page.getByRole('button', { name: 'Oac', exact: true }).click();
  await expect(page.getByTestId('who-key')).toHaveAccessibleName('Cine se joacă? Acum: Oac');
});

/* ---------- every page of it ---------- */
const KIDS = JSON.stringify({ v: 1, now: '', kids: ['tup', 'mimi', 'oac', 'nori', 'ilinca', 'martinel'].map((face, i) => ({ id: i ? `abc23${i}` : '', face })) });
const TRIAL = '{"v":1,"trial":true,"in":true}';
/** An account whose password nobody knows, not even this file. */
const LOCKED = JSON.stringify({ v: 1, lock: { salt: Buffer.alloc(16, 7).toString('base64'), rounds: 100_000, hash: Buffer.alloc(32, 9).toString('base64') } });
const PAGES: Array<[name: string, path: string, account: string | null]> = [
  ['faces', '/cine/', null], ['gate', '/cont', null], ['start', '/cont', null], ['sign up', '/cont/creare', null], ['sign in', '/cont', LOCKED], ['forgot', '/cont/resetare', LOCKED],
  ['change the password', '/cont/parola-noua', LOCKED], ['home', '/cont', TRIAL], ['home, taking a child off', '/cont', TRIAL], ['home, deleting the account', '/cont', TRIAL],
];
async function open(page: Page, [name, path, account]: (typeof PAGES)[number], state: Record<string, unknown>) {
  await seed(page, state);
  await page.addInitScript(([kids, acc]) => { localStorage.setItem('poiana.who.v1', kids!); if (acc) localStorage.setItem('poiana.account.v1', acc); }, [KIDS, account]);
  await page.goto(path);
  if (name !== 'faces' && name !== 'gate') await passGate(page);
  await expect(page.locator('main h1')).toBeVisible();
  if (name.startsWith('sign') || name === 'change the password') await page.locator('form button[type=submit]').click();   // with its errors
  if (name === 'home, taking a child off') await page.locator('[data-kid="mimi"] button').last().click();
  if (name === 'home, deleting the account') await page.getByRole('button', { name: /^(Șterge contul|Delete the account)$/ }).click();
  await page.waitForTimeout(name.includes(',') ? 600 : 250);
}
for (const theme of ['light', 'dark', 'contrast'] as const) {
  test(`axe: every page (${theme})`, async ({ page }) => {
    test.setTimeout(120_000);
    for (const p of PAGES) {
      await open(page, p, { theme, locale: theme === 'dark' ? 'en' : 'ro' });
      expect(await axe(page), p[0]).toEqual([]);
      await page.evaluate(() => localStorage.clear());
    }
  });
}
for (const locale of ['ro', 'en'] as const) {
  for (const [w, h, text] of [[320, 568, 16], [320, 568, 32], [568, 320, 16], [390, 844, 16], [768, 1024, 16], [1280, 800, 32]] as const) {
    test(`nothing is cut or runs over (${locale}, ${w}×${h}${text > 16 ? ', text at 200%' : ''})`, async ({ page }) => {
      test.setTimeout(120_000);
      await page.setViewportSize({ width: w, height: h });
      for (const p of PAGES) {
        await open(page, p, { locale });
        if (text > 16) { await page.addStyleTag({ content: `html { font-size: ${text}px !important }` }); await page.waitForTimeout(150); }
        expect(await textOverflows(page), p[0]).toEqual([]);
        expect(await controlsPastPadding(page), p[0]).toEqual([]);
        // a question holds all its parts: what is taller than the screen scrolls inside it
        expect(await page.evaluate(() => { const d = document.querySelector('[role="alertdialog"]'); return !d || d.scrollHeight <= d.clientHeight + 1 || getComputedStyle(d).overflowY === 'auto'; }), p[0]).toBe(true);
        expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), p[0]).toBeLessThanOrEqual(0);
        if (locale === 'en') expect(await page.locator('main').innerText(), p[0]).not.toMatch(/[ăâîșĂÂÎȘ]/);
        await page.evaluate(() => localStorage.clear());
      }
    });
  }
}
