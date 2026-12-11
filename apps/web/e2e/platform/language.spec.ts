import { test, expect } from '@playwright/test';
import { API, PASSWORD, fromNetwork, identity, passGate, platformOnly, signIn, verifiedAdult } from './support';

/** Doc 19 §7 and §6: the account keeps the adult's language; the browser's language is never used to guess it. */
platformOnly();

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

test("signing in on a device set to English takes the account's Romanian", async ({ page, request }) => {
  const me = identity();
  await verifiedAdult(request, { ...me, locale: 'ro' });
  await fromNetwork(page, me.forwarded);
  await page.addInitScript(() => { if (!localStorage.getItem('poiana.settings.v1')) localStorage.setItem('poiana.settings.v1', JSON.stringify({ state: { locale: 'en', welcomed: true, classroomPromptSeen: true }, version: 1 })); });
  await page.goto('/cont/autentificare');
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await passGate(page);
  await page.getByLabel('E-mail address').fill(me.email);
  await page.getByLabel('Password').fill(PASSWORD);
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page.getByTestId('account-hello')).toHaveText('Bună, Ana Test!');
  await expect(page.locator('html')).toHaveAttribute('lang', 'ro');
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('lang', 'ro');                       // kept on this device
});

for (const browserLocale of ['en-US', 'de-DE', 'ro-RO']) {
  test(`a browser set to ${browserLocale} opens the adult area in Romanian`, async ({ browser }) => {
    const page = await browser.newPage({ baseURL: API, locale: browserLocale });
    await page.goto('/cont');
    await expect(page.locator('html')).toHaveAttribute('lang', 'ro');
    await expect(page.getByRole('heading', { name: 'Pentru adulți', level: 1 })).toBeVisible();
    await page.close();
  });
}
