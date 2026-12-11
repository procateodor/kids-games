import { test, expect } from '@playwright/test';
import { API, identity, mailTo, platformOnly, verifiedAdult } from './support';

/** Doc 13 Phase 14: the messages, in the account's language, plain text alongside HTML, nothing loaded from elsewhere. */
platformOnly();

for (const [locale, subject, body] of [['ro', /Confirmă adresa/, /24 de ore/], ['en', /Confirm/, /24 hours/]] as const) {
  test(`the confirmation message in ${locale}`, async ({ request }) => {
    const me = identity();
    const mail = await verifiedAdult(request, { ...me, locale });
    expect(mail.Subject).toMatch(subject);
    expect(mail.Text).toMatch(body);
    const origin = new URL(API).origin;
    const links = [...mail.HTML.matchAll(/href="([^"]+)"/g)].map((m) => m[1]!);
    expect(links.length).toBeGreaterThan(0);
    for (const l of links) expect(new URL(l).origin).toBe(origin);                         // links to the app only
    expect(mail.HTML).not.toMatch(/<img|src="http|url\(http/i);                             // nothing to fetch: no tracking
    expect(mail.HTML).toMatch(new RegExp(`lang="${locale}"`));
  });
}

test('a reset for an unknown address sends nothing and answers the same', async ({ request }) => {
  const me = identity();
  const res = await request.post(`${API}/api/auth/request-password-reset`, { headers: { Origin: API, ...me.forwarded }, data: { email: me.email, redirectTo: '/cont/parola-noua' } });
  expect(res.status()).toBe(200);
  await new Promise((r) => setTimeout(r, 2000));
  await expect(mailTo(request, me.email, /./)).rejects.toThrow();
});
