import { test, expect } from '@playwright/test';
import { API, PASSWORD, fromNetwork, identity, linkIn, mailTo, passGate, platformOnly, signIn, verifiedAdult } from './support';

/** Doc 13 Phase 14: an adult creates an account, confirms it, signs in and out, resets the password. */
platformOnly();

test('create an account, confirm it from the e-mail and land in the account', async ({ page, request }) => {
  const me = identity();
  await fromNetwork(page, me.forwarded);
  await page.goto('/cont/creare');
  await passGate(page);
  await page.getByRole('button', { name: 'Creează contul' }).click();
  await expect(page.getByText('Bifează pentru a continua.')).toHaveCount(2);              // both acknowledgements asked
  await page.getByLabel('Numele afișat').fill('Ana Test');
  await page.getByLabel('Adresa de e-mail').fill(me.email);
  await page.getByLabel('Parola').fill(PASSWORD);
  await page.getByText('Am citit și accept termenii de utilizare.').click();
  await page.getByText('Am citit informarea privind datele personale.').click();
  await page.getByRole('button', { name: 'Creează contul' }).click();
  await expect(page.getByRole('heading', { name: 'Verifică-ți e-mailul' })).toBeVisible();

  const mail = await mailTo(request, me.email, /Confirmă adresa/);
  await page.goto(linkIn(mail));
  await expect(page.getByTestId('account-hello')).toHaveText('Bună, Ana Test!');
  await expect(page.getByTestId('adult-gate')).toHaveCount(0);                              // came from the inbox
  const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('poiana.session.v1') ?? 'null'));
  expect(stored).toMatchObject({ v: 1, user: { name: 'Ana Test', emailVerified: true } });
  expect(JSON.stringify(stored)).not.toContain(me.email);                                   // the profile only, no address
  const cookies = await page.context().cookies();
  expect(cookies.find((c) => /session_token/.test(c.name))).toMatchObject({ httpOnly: true, sameSite: 'Lax' });
});

test('the same address cannot tell whether an account exists', async ({ request }) => {
  const me = identity();
  await verifiedAdult(request, me);
  const again = await request.post(`${API}/api/auth/sign-up/email`, {
    headers: { Origin: API, ...me.forwarded },
    data: { name: 'Altcineva', email: me.email, password: PASSWORD, locale: 'ro', accept: { terms: true, privacy: true } },
  });
  expect(again.status()).toBe(200);
});

test('sign in, reload offline, sign out: the local class stays, the account data goes', async ({ page, request, context }) => {
  const me = identity();
  await verifiedAdult(request, { ...me, name: 'Ion Test' });
  await fromNetwork(page, me.forwarded);
  await page.addInitScript(() => { if (!localStorage.getItem('poiana.progress.v1')) localStorage.setItem('poiana.progress.v1', '{"state":{},"version":1}'); });
  await signIn(page, me.email);
  await expect(page.getByTestId('account-hello')).toHaveText('Bună, Ion Test!');

  // Offline, the service worker serves the app (doc 11 §A.2): wait until it controls the page.
  await page.evaluate(() => navigator.serviceWorker.ready);
  if (!(await page.evaluate(() => !!navigator.serviceWorker.controller))) { await page.reload(); await passGate(page); }
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);
  await context.setOffline(true);
  await page.reload();
  await passGate(page);
  await expect(page.getByTestId('account-hello')).toHaveText('Bună, Ion Test!');
  await context.setOffline(false);

  await page.getByRole('button', { name: 'Ieși din cont' }).click();
  await expect(page).toHaveURL(/\/jocuri$/);
  expect(await page.evaluate(() => [localStorage.getItem('poiana.session.v1'), !!localStorage.getItem('poiana.progress.v1')])).toEqual([null, true]);
  expect((await context.cookies()).filter((c) => /session_token/.test(c.name))).toEqual([]);
});

test('a wrong password says so; five lock the account until a reset', async ({ page, request }) => {
  const me = identity();
  const first = await verifiedAdult(request, me);
  await fromNetwork(page, me.forwarded);
  await page.goto('/cont/autentificare');
  await passGate(page);
  await page.getByLabel('Adresa de e-mail').fill(me.email);
  const banner = page.getByTestId('error-banner');
  for (let i = 0; i < 5; i++) {
    await page.getByLabel('Parola').fill(`greșită-${i}-dar-lungă`);
    await page.getByRole('button', { name: 'Intră în cont', exact: true }).click();
    await expect(banner).toHaveText('Adresa de e-mail sau parola nu sunt corecte.');
  }
  await page.getByLabel('Parola').fill(PASSWORD);
  await page.getByRole('button', { name: 'Intră în cont', exact: true }).click();
  await expect(banner).toHaveText(/Prea multe parole greșite pentru acest cont/);

  await page.getByRole('link', { name: 'Am uitat parola' }).click();
  await expect(page.getByRole('heading', { name: 'Resetează parola' })).toBeVisible();
  await expect(page.getByLabel('Adresa de e-mail')).toHaveValue(me.email);                  // carried from the sign-in page
  await page.getByRole('button', { name: 'Trimite linkul' }).click();
  await expect(page.getByText(/Dacă există un cont cu această adresă/)).toBeVisible();
  const reset = await mailTo(request, me.email, /Resetează parola/, [first.ID]);
  await page.goto(linkIn(reset));
  await page.getByLabel('Parola nouă').fill('o parolă nouă și lungă');
  await page.getByRole('button', { name: 'Salvează parola' }).click();
  await expect(page.getByText(/Parola a fost schimbată/)).toBeVisible();
  await mailTo(request, me.email, /a fost schimbată/);

  await signIn(page, me.email, 'o parolă nouă și lungă');
  await expect(page.getByTestId('account-hello')).toBeVisible();
});

test('the language chosen in the account follows the adult to a new device', async ({ browser, request }) => {
  const me = identity();
  await verifiedAdult(request, me);
  const first = await browser.newPage({ baseURL: API, extraHTTPHeaders: me.forwarded });
  await signIn(first, me.email);
  await expect(first.getByTestId('account-hello')).toBeVisible();
  await first.getByRole('radio', { name: 'English' }).click();
  await expect(first.getByTestId('account-hello')).toHaveText('Hello, Ana Test!');
  await expect.poll(async () => (await first.request.get(`${API}/api/v1/me`, { headers: { 'X-Client-Version': 'e2e' } })).json().then((m: { locale: string }) => m.locale)).toBe('en');
  await first.close();

  const other = await browser.newPage({ baseURL: API, extraHTTPHeaders: me.forwarded, locale: 'en-US' });
  await other.goto('/cont');
  await expect(other.locator('html')).toHaveAttribute('lang', 'ro');                       // never guessed from the browser
  await signIn(other, me.email);
  await expect(other.getByTestId('account-hello')).toHaveText('Hello, Ana Test!');
  await expect(other.locator('html')).toHaveAttribute('lang', 'en');
  await other.close();
});

test('the second factor: turn it on, then it is asked at sign-in', async ({ page, request, browser }) => {
  const me = identity();
  await verifiedAdult(request, me);
  await fromNetwork(page, me.forwarded);
  await signIn(page, me.email);
  await expect(page.getByTestId('account-hello')).toBeVisible();
  await page.getByRole('link', { name: 'Al doilea factor și sesiunile active' }).click();
  await page.getByRole('button', { name: 'Pornește al doilea factor' }).click();
  await page.getByLabel('Parola').fill(PASSWORD);
  await page.getByRole('button', { name: 'Pornește al doilea factor' }).click();
  const secret = (await page.getByTestId('totp-secret').textContent())!;
  await page.getByLabel('Codul din aplicația de autentificare').fill(await totp(secret));
  await page.getByRole('button', { name: 'Verifică și pornește' }).click();
  await expect(page.getByText('Codurile de rezervă')).toBeVisible();
  await expect(page.getByTestId('two-factor-state')).toHaveText('Este pornit.');

  const other = await browser.newPage({ baseURL: API, extraHTTPHeaders: me.forwarded });
  await signIn(other, me.email);
  await other.getByLabel('Codul din aplicația de autentificare').fill('000000');
  await other.getByRole('button', { name: 'Confirmă' }).click();
  await expect(other.getByTestId('error-banner')).toHaveText('Codul nu este corect.');
  await other.getByLabel('Codul din aplicația de autentificare').fill(await totp(secret));
  await other.getByRole('button', { name: 'Confirmă' }).click();
  await expect(other.getByTestId('account-hello')).toBeVisible();
  await other.close();
});

/** RFC 6238 with SHA-1 and 30-second steps, as authenticator apps compute it. */
async function totp(secret: string, offsetSeconds = 0) {
  const { createHmac } = await import('node:crypto');
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  const bits = [...secret.replace(/=+$/, '').toUpperCase()].map((c) => alphabet.indexOf(c).toString(2).padStart(5, '0')).join('');
  const key = Buffer.from(bits.match(/.{8}/g)!.map((b) => parseInt(b, 2)));
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(Math.floor((Date.now() / 1000 + offsetSeconds) / 30)));
  const h = createHmac('sha1', key).update(counter).digest();
  const o = h[19]! & 15;
  return String((h.readUInt32BE(o) & 0x7fffffff) % 1_000_000).padStart(6, '0');
}
