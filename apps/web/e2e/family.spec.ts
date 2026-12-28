import { CHILD_KEYS, DEVICE_KEYS } from '../src/platform/storage/keys';
import { test, expect, type Page } from '@playwright/test';
import { seriousViolations as axe } from './support/axe';
import { passGate } from './support/gate';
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
  await expect(page.getByTestId('header-settings')).toBeVisible();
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
  const plain = [...CHILD_KEYS, ...DEVICE_KEYS] as string[];
  expect(Object.keys(JSON.parse(kept) as object).filter((k) => k !== 'cookie' && !plain.includes(k.replace(/@[\w-]+$/, '')))).toEqual([]);
  expect(kept.includes(password), 'the password is kept somewhere').toBe(false);
  expect(kept).not.toContain('ana@example.test');
  expect(sent).toEqual([]);
});

/** One child who has played seven times. */
const SEVEN = JSON.stringify({ state: { data: { stats: { bestLength: 5, bestCombo: 0, foodTotal: 3, powerUpsTotal: 0, playMs: 30_000, runs: 7, wins: 0 } } }, version: 2 });
const one = (page: Page) => page.addInitScript((r) => { if (!localStorage.getItem('poiana.gamification.v1')) localStorage.setItem('poiana.gamification.v1', r); }, SEVEN);
const listed = (page: Page) => page.evaluate(() => (JSON.parse(localStorage.getItem('poiana.who.v1') ?? '{"kids":[]}') as { kids: Array<{ id: string; face: string }> }).kids);
const plus = (page: Page) => page.getByRole('link', { name: 'Copil nou' });
const go = (page: Page) => page.getByRole('button', { name: 'Hai la joacă!' });

test('a second child without an account: a face, a key, a game of their own; and an account made later takes both along', async ({ page, context, baseURL }) => {
  test.setTimeout(120_000);
  const sent: string[] = [];
  context.on('request', (r) => { const u = new URL(r.url()); if (u.protocol.startsWith('http') && (u.origin !== new URL(baseURL!).origin || r.method() === 'POST')) sent.push(r.url()); });
  await seed(page, { muted: true });
  await one(page);
  await page.goto('/jocuri/profil/');
  await page.locator('[data-slot="foot"]').getByRole('link', { name: 'Cine se joacă?' }).click();
  await plus(page).click();
  await expect(page.getByRole('heading', { name: 'Copil nou' })).toBeFocused();
  await expect(page.getByRole('textbox')).toHaveCount(0);
  await page.getByRole('button', { name: 'Mimi' }).click();
  expect(await listed(page)).toEqual([]);                                                   // (nobody yet: only the key adds one)
  await go(page).click();
  await expect(page).toHaveURL(/\/jocuri\/$/);
  await expect(page.getByRole('heading', { name: 'Bun venit! Hai să ne jucăm!' })).toBeVisible();
  await expect(page.getByTestId('who-key')).toHaveAccessibleName('Cine se joacă? Acum: Mimi');
  const [, mimi] = await listed(page);
  // a run of their own, counted for them alone
  await page.goto('/joaca/sarpele/nivel/u1-1');
  await page.getByRole('button', { name: 'Start', exact: true }).click();
  await expect(async () => { await page.keyboard.press('ArrowUp'); await expect(page.getByRole('button', { name: 'Mai încearcă' })).toBeVisible({ timeout: 1000 }); }).toPass({ timeout: 60_000 });
  const both = async () => [await runs(page, 'poiana.gamification.v1'), await runs(page, `poiana.gamification.v1@${mimi!.id}`)];
  expect(await both()).toEqual([7, 1]);
  // back to the first child, and an account: nobody is lost by making it, nor by leaving it
  await page.goto('/cine/');
  await page.getByRole('button', { name: 'Țup', exact: true }).click();
  await expect(page.getByTestId('who-key')).toHaveAccessibleName('Cine se joacă? Acum: Țup');
  await page.goto('/cont/creare');
  await passGate(page);
  await page.getByLabel('Un nume sau adresa de e-mail').fill('ana@example.test');
  await page.getByLabel('Parola').fill(password);
  await page.keyboard.press('Enter');
  await expect(page.getByRole('button', { name: 'Ieși din cont' })).toBeVisible();
  await expect(page.locator('main [data-kid]')).toHaveCount(2);
  await page.getByRole('button', { name: 'Ieși din cont' }).click();
  await expect(page.getByTestId('who-key')).toHaveAccessibleName('Cine se joacă? Acum: Țup');
  expect([await both(), (await listed(page)).map((k) => k.face)]).toEqual([[7, 1], ['tup', 'mimi']]);
  expect(sent).toEqual([]);
});

test('pressing everything twice adds one child and no more: the plus leads to the one nobody has played as yet', async ({ page }) => {
  await seed(page);
  await one(page);
  await page.goto('/cine/');
  await plus(page).dblclick();
  await expect(page.getByRole('heading', { name: 'Copil nou' })).toBeVisible();
  await expect(page.locator('[data-face][aria-pressed="true"]')).toHaveCount(0);            // (the second half of a double tap chose nobody)
  await page.getByRole('button', { name: 'Nori' }).dblclick();
  await go(page).dblclick();
  await expect(page.getByTestId('who-key')).toHaveAccessibleName('Cine se joacă? Acum: Nori');
  await page.getByTestId('who-key').click();
  await plus(page).dblclick();
  await expect(page.getByText('Cu Nori nu s-a jucat încă nimeni. Vrei să începi tu?')).toBeVisible();
  await go(page).dblclick();
  await expect(page.getByRole('heading', { name: 'Bun venit! Hai să ne jucăm!' })).toBeVisible();
  // by the browser's own way back the step is left, and nothing is made
  await page.goto('/cine/');
  await plus(page).click();
  await page.getByRole('button', { name: 'Alt copil nou' }).click();
  await page.getByRole('button', { name: 'Sori' }).click();
  await page.goBack();
  await expect(page.getByRole('heading', { name: 'Cine se joacă?' })).toBeVisible();
  expect((await listed(page)).map((k) => k.face)).toEqual(['tup', 'nori']);
});

test('six are full, by keyboard; without an account a child is taken off behind the gate, after the question, and there is room again', async ({ page }) => {
  await seed(page);
  await one(page);
  await page.addInitScript((r) => {
    if (localStorage.getItem('poiana.who.v1')) return;
    const kids = ['tup', 'mimi', 'oac', 'nori', 'ilinca'].map((face, i) => ({ id: i ? `abc23${i}` : '', face }));
    localStorage.setItem('poiana.who.v1', JSON.stringify({ v: 1, now: '', at: Date.now(), kids }));
    for (const { id } of kids.slice(1)) localStorage.setItem(`poiana.gamification.v1@${id}`, r);
  }, SEVEN);
  await page.goto('/cine/');
  await expect(page.getByRole('heading', { name: 'Cine se joacă?' })).toBeFocused();
  await page.keyboard.press('Tab');
  for (let i = 0; i < 5; i++) await page.keyboard.press('Tab');
  await expect(plus(page)).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { name: 'Copil nou' })).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(page.getByRole('button', { name: 'Martinel' })).toBeFocused();
  await page.keyboard.press('Space');
  await page.keyboard.press('Tab'); await page.keyboard.press('Tab');
  await expect(go(page)).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('who-key')).toHaveAccessibleName('Cine se joacă? Acum: Martinel');
  await page.getByTestId('who-key').click();
  await expect(page.locator('[data-kid]')).toHaveCount(6);
  await expect(plus(page)).toHaveCount(0);
  await page.getByRole('link', { name: 'Pentru adulți' }).click();
  await passGate(page);
  await page.getByRole('button', { name: 'Șterge copilul: Mimi' }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Păstrează' }).click();
  expect(await listed(page)).toHaveLength(6);
  await page.getByRole('button', { name: 'Șterge copilul: Mimi' }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Șterge copilul' }).click();
  await expect(page.getByText('Copilul „Mimi” a fost șters de aici.')).toBeVisible();
  expect(await page.evaluate(() => Object.keys(localStorage).filter((k) => k.endsWith('@abc231')))).toEqual([]);
  expect([await runs(page, 'poiana.gamification.v1'), await runs(page, 'poiana.gamification.v1@abc232')]).toEqual([7, 7]);
  await page.getByRole('link', { name: 'Cine se joacă?' }).click();
  await expect(page.locator('[data-kid]')).toHaveCount(5);
  await expect(plus(page)).toBeVisible();
});

test('a switch works offline once the app is saved on the device', async ({ page, context }) => {
  test.setTimeout(120_000);
  await seed(page);
  await page.addInitScript(() => { if (!localStorage.getItem('poiana.who.v1')) localStorage.setItem('poiana.who.v1', JSON.stringify({ v: 1, now: '', at: Date.now(), kids: [{ id: '', face: 'tup' }, { id: 'abc234', face: 'oac' }] })); });
  await page.goto('/jocuri');
  await expect(page.getByTestId('offline-badge')).toHaveAttribute('data-state', 'ready', { timeout: 60_000 });
  await page.evaluate(() => navigator.serviceWorker.ready);
  await context.setOffline(true);
  await page.goto('/jocuri');                                                               // (served by the saved copy from here on)
  await page.getByTestId('who-key').click();
  await page.getByRole('button', { name: 'Oac', exact: true }).click();
  await expect(page.getByTestId('who-key')).toHaveAccessibleName('Cine se joacă? Acum: Oac');
  // the next day, still without the internet: asked first, and the other child's page comes from the saved copy
  await page.evaluate(() => { localStorage.setItem('poiana.who.v1', JSON.stringify({ ...JSON.parse(localStorage.getItem('poiana.who.v1')!), at: Date.now() - 20 * 3_600_000 })); });
  await page.goto('/jocuri/misiuni/');
  await page.getByRole('button', { name: 'Țup', exact: true }).click();
  await expect(page).toHaveURL(/\/jocuri\/misiuni\/$/);
  await expect(page.getByTestId('who-key')).toHaveAccessibleName('Cine se joacă? Acum: Țup');
});

/** Leaves the storage of this origin without room for one more character. */
const fill = (page: Page) => page.evaluate(() => {
  let v = '';
  for (let n = 1 << 23; n >= 1; n >>= 1) { try { localStorage.setItem('filler', v + 'x'.repeat(n)); v += 'x'.repeat(n); } catch { /* half as much, then */ } }
});
const KIDS2 = [{ id: '', face: 'tup' }, { id: 'abc234', face: 'oac' }];
const TWO = JSON.stringify({ v: 1, now: '', at: Date.now(), kids: KIDS2 });

test('with the storage full a switch waits, says so, and loses nothing', async ({ page }) => {
  await seed(page);
  await page.addInitScript((two) => { if (!localStorage.getItem('poiana.who.v1')) localStorage.setItem('poiana.who.v1', two); }, TWO);
  await page.goto('/jocuri');
  await expect(page.getByTestId('who-key')).toBeVisible();
  await fill(page);
  await page.locator('[data-favourite][aria-pressed="false"]').first().click();               // a favourite, kept only by the page
  const kept = () => page.evaluate(() => (JSON.parse(localStorage.getItem('poiana.hub.v1') ?? 'null') as { state: { favourites: string[] } } | null)?.state.favourites ?? []);
  expect(await kept()).toEqual([]);
  await page.getByTestId('who-key').click();
  await page.getByRole('button', { name: 'Oac', exact: true }).click();
  await expect(page.getByText('Rămânem aici, ca să nu se piardă nimic.')).toBeVisible();
  await expect(page).toHaveURL(/\/cine\/?$/);
  await page.evaluate(() => localStorage.removeItem('filler'));
  await page.getByRole('button', { name: 'Oac', exact: true }).click();
  await expect(page.getByTestId('who-key')).toHaveAccessibleName('Cine se joacă? Acum: Oac');
  expect(await kept()).toHaveLength(1);
});

/** Two children; somebody was last here `away` hours ago. All that a page draws is noted from its first moment. */
const family2 = (page: Page, away: number) => page.addInitScript(([kids, hours]) => {
  if (!localStorage.getItem('poiana.who.v1')) localStorage.setItem('poiana.who.v1', JSON.stringify({ v: 1, now: '', at: Date.now() - Number(hours) * 3_600_000, kids }));
  const seen = ((window as unknown as { seen: string[] }).seen = []) as string[];
  const look = () => { for (const h of document.querySelectorAll('h1, [data-slot="tab-bar"]')) { const w = h.tagName === 'H1' ? h.textContent! : 'tabs'; if (seen.at(-1) !== w) seen.push(w); } };
  new MutationObserver(look).observe(document, { childList: true, subtree: true });
}, [KIDS2, away] as const);
const seen = (page: Page) => page.evaluate(() => (window as unknown as { seen: string[] }).seen);
const asks = (page: Page) => expect(page.getByRole('heading', { name: 'Cine se joacă?' })).toBeVisible();

test('the next day begins with „Cine se joacă?”: nothing of the last child’s page before it, then on to the page asked for', async ({ page }) => {
  await seed(page);
  await family2(page, 20);
  await page.goto('/jocuri/clasament/');
  await asks(page);
  expect(await seen(page)).toEqual(['Cine se joacă?']);
  expect(await axe(page)).toEqual([]);
  // by keyboard: from the heading, the first key is the first face
  await expect(page.getByRole('heading', { name: 'Cine se joacă?' })).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(page.getByRole('button', { name: 'Țup, a jucat ultima dată' })).toBeFocused();
  await page.keyboard.press('Tab');
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/jocuri\/clasament\/$/);
  await expect(page.getByTestId('who-key')).toHaveAccessibleName('Cine se joacă? Acum: Oac');
  // once: not on a reload, nor on the next page
  await page.reload();
  await expect(page.getByTestId('who-key')).toBeVisible();
  await page.goto('/jocuri/');
  await expect(page.getByTestId('who-key')).toBeVisible();
  expect(await seen(page)).not.toContain('Cine se joacă?');
});

test('a page left open asks when it comes back to the front; a run is left alone until it is left', async ({ page }) => {
  await page.clock.install();
  await seed(page);
  await family2(page, 0);
  await page.goto('/jocuri/');
  await expect(page.getByTestId('who-key')).toBeVisible();
  const back = async () => {
    await page.clock.setSystemTime(await page.evaluate(() => Date.now() + 20 * 3_600_000));
    await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange', { bubbles: true })));
  };
  await back();
  await asks(page);
  expect(await page.locator('#root').evaluate((r) => getComputedStyle(r).visibility)).toBe('visible');
  await page.getByRole('button', { name: /^Țup/ }).click();
  await page.clock.runFor(1000);
  await expect(page.getByTestId('who-key')).toBeVisible();
  await page.goto('/joaca/sarpele/nivel/u1-1');
  await page.getByRole('button', { name: 'Start', exact: true }).click();
  await expect(page.locator('[data-rest]')).toHaveCount(0);
  await page.clock.runFor(1000);
  await back();
  await page.clock.runFor(1000);
  await expect(page).toHaveURL(/\/joaca\/sarpele\/nivel\/u1-1$/);
  await page.goBack();
  await asks(page);
});

/** The page's own clock goes on by five hours. */
const hoursLater = async (page: Page) => page.clock.setSystemTime(await page.evaluate(() => Date.now() + 5 * 3_600_000));
const wake = (page: Page) => page.evaluate(() => document.dispatchEvent(new Event('visibilitychange', { bubbles: true })));

test('a tablet left on a lost level: woken, or at „Mai încearcă”, it asks first; the paused run stays the child’s who began it', async ({ page }) => {
  test.setTimeout(120_000);
  await page.clock.install();
  await seed(page, { muted: true });
  await family2(page, 0);
  await page.goto('/joaca/sarpele/nivel/u1-1');
  await page.getByRole('button', { name: 'Start', exact: true }).click();
  // paused for hours: nobody is asked, and it goes on
  await page.waitForTimeout(3000);
  await page.keyboard.press('Escape');
  await expect(page.getByRole('button', { name: 'Continuă' })).toBeVisible();
  await hoursLater(page);
  await wake(page);
  await page.getByRole('button', { name: 'Continuă' }).click();
  // (up, and nothing more: the snake meets the hedge)
  const again = page.getByRole('button', { name: 'Mai încearcă' });
  const lose = () => expect(async () => { await page.keyboard.press('ArrowUp'); await expect(again).toBeVisible({ timeout: 1000 }); }).toPass({ timeout: 60_000 });
  await lose();
  expect(await runs(page, 'poiana.gamification.v1')).toBe(1);
  await page.waitForTimeout(1600);
  // pressed on the card that was in sight all the while: no new run, the question
  await again.click();
  await asks(page);
  await expect(page).toHaveURL(/\/cine\/\?spre=%2Fjoaca%2Fsarpele%2Fnivel%2Fu1-1$/);
  await page.waitForTimeout(1600);
  await page.getByRole('button', { name: /^Țup/ }).click();
  // the start panel, woken hours later: the other child goes on to the same level, with a record of their own
  await expect(page.getByRole('button', { name: 'Start', exact: true })).toBeVisible();
  await hoursLater(page);
  await wake(page);
  await asks(page);
  await page.getByRole('button', { name: 'Oac', exact: true }).click();
  await page.getByRole('button', { name: 'Start', exact: true }).click();
  await lose();
  expect([await runs(page, 'poiana.gamification.v1'), await runs(page, 'poiana.gamification.v1@abc234')]).toEqual([1, 1]);
});

test('another child chosen in another tab: the level that is open is the old child’s to its end, and the next page is the new one’s', async ({ page, context }) => {
  await seed(page);
  await family2(page, 0);
  await page.goto('/joaca/sarpele/nivel/u1-1');
  await page.getByRole('button', { name: 'Start', exact: true }).click();
  await expect(page.locator('[data-rest]')).toHaveCount(0);
  const other = await context.newPage();
  await other.goto('/cine/');
  await other.getByRole('button', { name: 'Oac', exact: true }).click();
  await expect(other.getByTestId('who-key')).toHaveAccessibleName('Cine se joacă? Acum: Oac');
  await page.bringToFront();
  await wake(page);
  await expect(page).toHaveURL(/nivel\/u1-1$/);
  // (out by the game's own key: a step inside the app, not a page loaded anew)
  await page.keyboard.press('Escape');
  await page.getByRole('dialog').getByRole('button', { name: 'Ieși', exact: true }).click();
  await expect(page.getByTestId('who-key')).toHaveAccessibleName('Cine se joacă? Acum: Oac');
  await expect(page).toHaveURL(/\/jocuri\/sarpele\/$/);
});

test('everything of a child deleted in one tab does not come back from another', async ({ page, context }) => {
  await seed(page);
  await page.goto('/jocuri');
  await page.evaluate(() => { localStorage.setItem('poiana.gamification.v1', JSON.stringify({ state: { data: { stats: { bestLength: 5, bestCombo: 0, foodTotal: 3, powerUpsTotal: 0, playMs: 30_000, runs: 7, wins: 0 } } }, version: 2 })); });
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Jocuri', level: 1 })).toBeVisible();
  const adult = await context.newPage();
  await adult.goto('/jocuri');
  await adult.getByTestId('header-settings').click();
  await adult.getByTestId('settings-sheet').getByRole('button', { name: 'Șterge progresul' }).click();
  await passGate(adult);
  await adult.getByRole('button', { name: 'Șterge progresul: Țup' }).click();
  const again = page.waitForEvent('load');
  const ask = adult.getByRole('alertdialog');
  await ask.getByRole('checkbox').click();
  await ask.getByRole('button', { name: 'Șterge tot' }).click();
  await expect(adult).toHaveURL(/\/jocuri\/$/);
  await again;                                                                               // (the page of the child who is gone made way)
  await expect(page.getByRole('heading', { name: 'Bun venit! Hai să ne jucăm!' })).toBeVisible();
  await page.reload(); await adult.reload();
  const { now } = await page.evaluate(() => JSON.parse(localStorage.getItem('poiana.who.v1')!) as { now: string });
  expect(now).toMatch(/^[a-z2-9]{6}$/);
  expect(await runs(page, 'poiana.gamification.v1')).toBe(0);
  expect(await runs(page, `poiana.gamification.v1@${now}`)).toBe(0);
  expect(await page.evaluate(() => Object.keys(localStorage).filter((k) => /^poiana\.(gamification|hub|avatar|progress|album)\.v1$/.test(k)))).toEqual([]);
});

/* ---------- every page of it ---------- */
/** Two of the six have made a character. */
const LOOK = JSON.stringify({ state: { look: { pieces: { kind: 'fox', eyes: 'dots', mouth: 'smile', scene: 'meadow' }, tints: {}, stance: 'idle' }, name: { noun: 'fox', word: 'brave' }, past: [], future: [], won: [] }, version: 1 });
const KIDS = JSON.stringify({ v: 1, now: '', kids: ['tup', 'mimi', 'oac', 'nori', 'ilinca', 'martinel'].map((face, i) => ({ id: i ? `abc23${i}` : '', face })) });
/** The first child's turn, just now, who has no character yet: the friend who was chosen for them stands in. */
const NOW = JSON.stringify({ ...(JSON.parse(KIDS) as object), at: Date.now() });
const TRIAL = '{"v":1,"trial":true,"in":true}';
/** An account whose password nobody knows, not even this file. */
const LOCKED = JSON.stringify({ v: 1, lock: { salt: Buffer.alloc(16, 7).toString('base64'), rounds: 100_000, hash: Buffer.alloc(32, 9).toString('base64') } });
const PAGES: Array<[name: string, path: string, account: string | null]> = [
  ['faces', '/cine/', null], ['faces: with room', '/cine/', null], ['faces: one child', '/cine/', null], ['new: a face', '/cine/nou/', null], ['new: somebody waits', '/cine/nou/', null], ['gate', '/cont', null], ['start', '/cont', null], ['sign up', '/cont/creare', null], ['sign in', '/cont', LOCKED], ['forgot', '/cont/resetare', LOCKED],
  ['change the password', '/cont/parola-noua', LOCKED], ['home', '/cont', TRIAL], ['home, taking a child off', '/cont', TRIAL], ['home, deleting the account', '/cont', TRIAL],
  ['progress', '/cont/progres', null], ['progress, the question', '/cont/progres', null], ['progress, everything', '/cont/progres', null],
  ['the question before the games', '/jocuri/', null], ['the friend for a character', '/jocuri/profil/', null],
];
async function open(page: Page, [name, path, account]: (typeof PAGES)[number], state: Record<string, unknown>) {
  const standin = name === 'the friend for a character';
  await seed(page, state);
  await page.addInitScript(([kids, acc, look, made]) => { localStorage.setItem('poiana.who.v1', kids!); localStorage.removeItem('poiana.avatar.v1'); for (const k of made!.split(',')) localStorage.setItem(`poiana.avatar.v1${k}`, look!); if (acc) localStorage.setItem('poiana.account.v1', acc); }, [standin ? NOW : KIDS, account, LOOK, standin ? '@abc232' : ',@abc232'] as const);
  // (those with room: one child, or the first three, of whom one has a character)
  const some = name === 'faces: one child' || name === 'new: a face' ? 1 : name.includes(': ') ? 3 : 0;
  if (some) await page.addInitScript(([all, n]) => { const list = JSON.parse(String(all)) as { kids: unknown[] }; localStorage.setItem('poiana.who.v1', JSON.stringify({ ...list, kids: list.kids.slice(0, Number(n)) })); for (const k of Object.keys(localStorage)) if (k.includes('@') && !list.kids.slice(0, Number(n)).some((x) => k.endsWith(`@${(x as { id: string }).id}`))) localStorage.removeItem(k); }, [KIDS, some] as const);
  await page.goto(path);
  if (name === 'new: a face') await page.locator('[data-face]').first().click();
  if (path.startsWith('/cont') && name !== 'gate') await passGate(page);
  await expect(page.locator('main h1')).toBeVisible();
  if (path.startsWith('/jocuri')) await expect(page.locator(standin ? '[data-standin]' : '[data-kid]').first()).toBeVisible();
  if (name.startsWith('sign') || name === 'change the password') await page.locator('form button[type=submit]').click();   // with its errors
  if (name === 'home, taking a child off') await page.locator('[data-kid="mimi"] button').last().click();
  if (name === 'home, deleting the account') await page.getByRole('button', { name: /^(Șterge contul|Delete the account)$/ }).click();
  if (name.startsWith('progress,')) await page.locator('[data-kid="mimi"] button').click();
  if (name === 'progress, everything') await page.getByRole('alertdialog').getByRole('checkbox').click();
  await page.waitForTimeout(name.includes(',') ? 600 : 250);
}
test('what is wrong with a field does not push the key that sends the form', async ({ page }) => {
  await seed(page, {});
  await page.goto('/cont/creare');
  await passGate(page);
  const send = page.locator('form button[type=submit]');
  const at = async () => { const b = (await send.boundingBox())!; return Math.round(b.y + await page.evaluate(() => window.scrollY)); };
  await expect(send).toBeVisible();
  const before = await at();
  await send.click();
  await expect(page.locator('[data-slot=field-message]')).toHaveCount(2);
  await page.waitForTimeout(400);
  expect(await at()).toBe(before);
});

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
        // (the pages of the games take their size from the browser's own text size: their bar goes by it too)
        const own = text > 16 && p[1].startsWith('/jocuri');
        if (own) await (await page.context().newCDPSession(page)).send('Page.setFontSizes', { fontSizes: { standard: text, fixed: text } });
        await open(page, p, { locale });
        if (text > 16 && !own) { await page.addStyleTag({ content: `html { font-size: ${text}px !important }` }); await page.waitForTimeout(150); }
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
test('the keys of a question about deleting keep their words on one line', async ({ page }) => {
  await page.setViewportSize({ width: 768, height: 1024 });
  for (const locale of ['ro', 'en']) for (const p of PAGES.filter(([name]) => /^(home|progress), /.test(name))) {
    await open(page, p, { locale });
    const lines = await page.getByRole('alertdialog').getByRole('button').evaluateAll((keys) => keys.map((key) => {
      const words = document.createRange();
      words.selectNodeContents(key);
      return `${key.textContent}: ${new Set([...words.getClientRects()].map((r) => Math.round(r.top))).size}`;
    }));
    expect(lines.filter((x) => !x.endsWith(': 1')), `${p[0]}, ${locale}`).toEqual([]);
    await page.evaluate(() => localStorage.clear());
  }
});
