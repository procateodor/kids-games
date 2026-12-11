import { expect, test, type APIRequestContext, type Page } from '@playwright/test';

/**
 * The platform specs (doc 13 Phase 14) run against the API process serving the platform build, with a mail catcher:
 *   E2E_API_URL=http://localhost:8787 E2E_MAIL_URL=http://localhost:8025 npm run e2e:platform
 * The API must trust one proxy hop (TRUSTED_PROXY_HOPS=1, as behind the production proxy): each test then comes from
 * its own network through X-Forwarded-For, so the per-network limits of doc 17 §2 apply per test, as for real schools.
 */
export const API = process.env.E2E_API_URL ?? '';
export const MAIL = process.env.E2E_MAIL_URL ?? 'http://localhost:8025';
export const PASSWORD = 'o frază destul de lungă 42';

export function platformOnly() {
  test.skip(() => !API || test.info().project.name !== 'desktop', 'needs E2E_API_URL; desktop project only');
  test.use({ baseURL: API });
}

let seq = 0;
/** A network of its own for this test (10.x.y.0/24) and an address nobody else uses. */
export function identity() {
  const n = (Date.now() % 50_000) * 7 + seq++;
  const network = `10.${(n >> 8) & 255}.${n & 255}.${1 + (process.pid % 250)}`;
  return { forwarded: { 'X-Forwarded-For': network }, email: `e2e-${Date.now().toString(36)}-${seq}-${process.pid}@example.test` };
}

export async function fromNetwork(page: Page, headers: Record<string, string>) { await page.setExtraHTTPHeaders(headers); }

/** Answers the adult gate on the current page. */
export async function passGate(page: Page) {
  const q = page.getByTestId('gate-question');
  await expect(q).toBeVisible();
  const value = Number(await q.getAttribute('data-a')) * Number(await q.getAttribute('data-b'));
  for (const d of String(value)) await page.getByRole('button', { name: d, exact: true }).click();
  await page.getByRole('button', { name: /^(Continuă|Continue)$/ }).click();
}

export interface Mail { ID: string; Subject: string; Text: string; HTML: string; To: { Address: string }[] }

/** The newest message to `to` whose subject matches, waiting for the queue to send it. */
export async function mailTo(request: APIRequestContext, to: string, subject: RegExp, after: string[] = []): Promise<Mail> {
  let found: Mail | undefined;
  await expect.poll(async () => {
    const list = await (await request.get(`${MAIL}/api/v1/search`, { params: { query: `to:"${to}"` } })).json() as { messages: { ID: string; Subject: string }[] };
    const hit = list.messages.find((m) => subject.test(m.Subject) && !after.includes(m.ID));
    if (hit) found = await (await request.get(`${MAIL}/api/v1/message/${hit.ID}`)).json() as Mail;
    return !!found;
  }, { timeout: 20_000 }).toBe(true);
  return found!;
}

export const linkIn = (mail: Mail) => {
  const url = mail.Text.match(/https?:\/\/\S+/)?.[0];
  expect(url, 'a link in the message').toBeTruthy();
  return url!;
};

/** An adult account created and confirmed through the API, as if by the sign-up form. */
export async function verifiedAdult(request: APIRequestContext, o: { email: string; forwarded: Record<string, string>; locale?: 'ro' | 'en'; name?: string }) {
  const res = await request.post(`${API}/api/auth/sign-up/email`, {
    headers: { Origin: API, ...o.forwarded },
    data: { name: o.name ?? 'Ana Test', email: o.email, password: PASSWORD, locale: o.locale ?? 'ro', accept: { terms: true, privacy: true }, callbackURL: '/cont?verificat=1' },
  });
  expect(res.status()).toBe(200);
  const mail = await mailTo(request, o.email, /./);
  expect((await request.get(linkIn(mail), { maxRedirects: 0, headers: o.forwarded })).status()).toBeLessThan(400);
  return mail;
}

/** Signs in through the adult area's form; the gate is answered first. */
export async function signIn(page: Page, email: string, password = PASSWORD) {
  await page.goto('/cont/autentificare');
  await passGate(page);
  await page.getByLabel(/^(Adresa de e-mail|E-mail address)$/).fill(email);
  await page.getByLabel(/^(Parola|Password)$/).fill(password);
  await page.getByRole('button', { name: /^(Intră în cont|Sign in)$/ }).click();
}

/** RFC 6238 with SHA-1 and 30-second steps, as authenticator apps compute it. */
export async function totp(secret: string, offsetSeconds = 0) {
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
