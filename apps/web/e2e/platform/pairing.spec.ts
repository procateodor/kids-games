import { test, expect, type Browser, type BrowserContext, type Page } from '@playwright/test';
import { level, openLevel, playNavScript, success } from '../support/play';
import { API, fromNetwork, identity, linkIn, mailTo, passGate, platformOnly, signIn, verifiedAdult } from './support';

/**
 * Doc 13 Phase 16: a classroom board is paired from a teacher's phone. The board plays for the class with no adult
 * signed in on it, shows nothing of the teacher, and stops syncing once the teacher disconnects it.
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
/** The board's session cookie: `__Secure-` prefixed where the API runs with secure cookies (staging, production). */
const hasDeviceCookie = async (ctx: BrowserContext) => (await ctx.cookies()).some((c) => /^(__Secure-)?poiana\.device$/.test(c.name));
const allStorage = (page: Page) => page.evaluate(() => JSON.stringify({ ...localStorage }));

async function context(browser: Browser, forwarded: Record<string, string>) {
  const ctx = await browser.newContext({ baseURL: API });
  const page = await ctx.newPage();
  await fromNetwork(page, forwarded);
  await welcomed(page);
  return { ctx, page };
}

test('a board paired from a phone plays for the class, shows nothing of the teacher, and stops when disconnected', async ({ browser, request }) => {
  test.setTimeout(150_000);
  const me = { ...identity(), name: 'Ioana Profesoara' };
  await verifiedAdult(request, me);

  const phone = await context(browser, me.forwarded);
  await signIn(phone.page, me.email);
  await expect(phone.page.getByTestId('account-hello')).toBeVisible();
  await phone.page.goto('/cont/clase');
  await passGate(phone.page);
  await phone.page.getByLabel('Numele clasei').fill('Clasa a II-a B');
  await phone.page.getByRole('button', { name: 'Creează clasa' }).click();
  await expect(phone.page.getByText('Clasa «Clasa a II-a B» a fost creată.')).toBeVisible();

  // The board: no account; the adult area's entry leads to the connection page, which shows a code and a QR code.
  const board = await context(browser, me.forwarded);
  await board.page.goto('/cont/autentificare');
  await passGate(board.page);
  await board.page.getByRole('link', { name: 'Conectează tabla' }).click();
  await expect(board.page).toHaveURL(/\/conecteaza$/);
  await board.page.getByRole('button', { name: 'Afișează codul' }).click();
  await expect(board.page.getByTestId('pairing-qr')).toBeVisible();
  const code = (await board.page.getByTestId('pairing-code').innerText()).replace(/\s/g, '');
  expect(code).toMatch(/^[23456789ABCDEFGHJKMNPQRSTUVWXYZ]{6}$/);

  // A wrong code is refused on the phone without saying more.
  await phone.page.goto('/cont/asociaza?cod=ZZZZZZ');
  await passGate(phone.page);
  await phone.page.getByRole('radio', { name: /Clasa a II-a B/ }).check();
  await phone.page.getByLabel('Numele dispozitivului').fill('Tabla din clasă');
  await phone.page.getByRole('button', { name: 'Aprobă' }).click();
  await expect(phone.page.getByText(/Codul nu este corect sau a expirat/)).toBeVisible();

  // The phone approves the code from the QR code's address.
  await phone.page.goto(`/cont/asociaza?cod=${code}`);
  await passGate(phone.page);
  await expect(phone.page.getByLabel('Codul de pe tablă')).toHaveValue(code);
  await phone.page.getByRole('radio', { name: /Clasa a II-a B/ }).check();
  await phone.page.getByLabel('Numele dispozitivului').fill('Tabla din clasă');
  await phone.page.getByRole('button', { name: 'Aprobă' }).click();
  await expect(phone.page.getByText('«Tabla din clasă» joacă acum pentru «Clasa a II-a B».')).toBeVisible();

  // The board notices on its own and goes to the games, playing for the class.
  await expect(board.page).toHaveURL(/\/jocuri$/, { timeout: 15_000 });
  const settings = await stored(board.page, 'poiana.settings.v1') as { state: { activeClassId: string } };
  expect(settings.state.activeClassId).toMatch(/^[0-9a-f-]{36}$/);
  expect(await stored(board.page, 'poiana.device.v1')).toMatchObject({ className: 'Clasa a II-a B' });
  expect(await hasDeviceCookie(board.ctx)).toBe(true);

  // The teacher hears about it by e-mail.
  const mail = await mailTo(request, me.email, /tablă a fost conectată/);
  expect(mail.Text).toContain('Tabla din clasă');
  expect(linkIn(mail)).toContain('/cont/dispozitive');

  // A level played on the board reaches the class in the account.
  await openLevel(board.page, NAV, 'nav-01');
  await playNavScript(board.page, navScript('nav-01'));
  await success(board.page);
  await expect.poll(async () => {
    const r = await phone.page.request.get(`/api/v1/classes/${settings.state.activeClassId}/progress`);
    return ((await r.json()) as { levels: { levelId: string }[] }).levels.map((l) => l.levelId);
  }, { timeout: 20_000 }).toContain('nav-01');

  // Nothing a child can reach on the board names the teacher or their address; the board's adult area is its own page.
  for (const path of ['/jocuri', '/progres', '/album']) {
    await board.page.goto(path);
    await expect(board.page.locator('main')).toBeVisible();
    const text = await board.page.locator('body').innerText();
    expect(text).not.toContain(me.name);
    expect(text).not.toContain(me.email);
  }
  await board.page.goto('/cont');
  await passGate(board.page);
  await expect(board.page).toHaveURL(/\/conecteaza$/);
  await expect(board.page.getByTestId('paired-class')).toContainText('Clasa a II-a B');
  const page = await board.page.locator('body').innerText();
  expect(page).not.toContain(me.name);
  expect(page).not.toContain(me.email);
  const storage = await allStorage(board.page);
  expect(storage).not.toContain(me.name);
  expect(storage).not.toContain(me.email);
  expect((await board.page.request.get('/api/v1/me')).status()).toBe(401);

  // The teacher disconnects the board; at its next sync it forgets the class and plays locally again.
  await phone.page.goto('/cont/dispozitive');
  await passGate(phone.page);
  await expect(phone.page.getByTestId('device-row')).toHaveCount(1);
  await phone.page.getByRole('button', { name: 'Deconectează «Tabla din clasă»' }).click();
  await phone.page.getByRole('alertdialog').getByRole('button', { name: 'Deconectează' }).click();
  await expect(phone.page.getByText('«Tabla din clasă» a fost deconectat.')).toBeVisible();
  await expect(phone.page.getByTestId('device-row')).toHaveCount(0);

  await board.page.goto('/jocuri');
  await expect.poll(() => stored(board.page, 'poiana.device.v1'), { timeout: 20_000 }).toBeNull();
  expect((await stored(board.page, 'poiana.settings.v1') as { state: { activeClassId: string } }).state.activeClassId).toBe('local');
  expect(await stored(board.page, `poiana.progress.v1:${settings.state.activeClassId}`)).toBeNull();
  await board.ctx.close(); await phone.ctx.close();
});

test('a board disconnects itself; an expired code offers a new one', async ({ browser, request }) => {
  test.setTimeout(90_000);
  const me = identity();
  await verifiedAdult(request, me);
  const phone = await context(browser, me.forwarded);
  await signIn(phone.page, me.email);
  await expect(phone.page.getByTestId('account-hello')).toBeVisible();
  await phone.page.goto('/cont/clase');
  await passGate(phone.page);
  await phone.page.getByLabel('Numele clasei').fill('Grupa mică');
  await phone.page.getByRole('button', { name: 'Creează clasa' }).click();
  await expect(phone.page.getByText('Clasa «Grupa mică» a fost creată.')).toBeVisible();

  const board = await context(browser, me.forwarded);
  // A code whose time has run out: the board says so and offers a new one.
  await board.page.clock.install();
  await board.page.goto('/conecteaza');
  await passGate(board.page);
  await board.page.getByRole('button', { name: 'Afișează codul' }).click();
  await expect(board.page.getByTestId('pairing-code')).toBeVisible();
  await board.page.clock.fastForward('11:00');
  await expect(board.page.getByText('Codul a expirat.')).toBeVisible();
  await board.page.getByRole('button', { name: 'Afișează un cod nou' }).click();
  const code = (await board.page.getByTestId('pairing-code').innerText()).replace(/\s/g, '');
  await board.page.clock.resume();

  await phone.page.goto(`/cont/asociaza?cod=${code.toLowerCase()}`);
  await passGate(phone.page);
  await phone.page.getByRole('radio', { name: /Grupa mică/ }).check();
  await phone.page.getByLabel('Numele dispozitivului').fill('Tableta 1');
  await phone.page.getByRole('button', { name: 'Aprobă' }).click();
  await expect(phone.page.getByText('«Tableta 1» joacă acum pentru «Grupa mică».')).toBeVisible();
  await expect(board.page).toHaveURL(/\/jocuri$/, { timeout: 15_000 });

  await board.page.goto('/conecteaza');
  await passGate(board.page);
  await board.page.getByRole('button', { name: 'Deconectează tabla' }).click();
  await board.page.getByRole('alertdialog').getByRole('button', { name: 'Deconectează tabla' }).click();
  await expect(board.page.getByText('Tabla a fost deconectată.')).toBeVisible();
  expect(await stored(board.page, 'poiana.device.v1')).toBeNull();
  expect(await hasDeviceCookie(board.ctx)).toBe(false);
  await phone.page.goto('/cont/dispozitive');
  await passGate(phone.page);
  await expect(phone.page.getByText('Niciun dispozitiv conectat.')).toBeVisible();
  await board.ctx.close(); await phone.ctx.close();
});
