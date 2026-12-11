import { test, expect } from '@playwright/test';
import { createServer, type Server } from 'node:http';
import { API, fromNetwork, identity, platformOnly, signIn, verifiedAdult } from './support';

/**
 * Doc 13 Phase 20 §5.4, doc 21 §5.3, doc 19 §7: error reports leave only in account mode, only through the API's relay,
 * scrubbed. Needs the run's API started with SENTRY_DSN_WEB=http://e2epublic@127.0.0.1:<E2E_INGEST_PORT>/42 and the
 * errorReporting switch on, and the web build made with the same VITE_SENTRY_DSN_WEB; skipped otherwise. The stand-in
 * for the provider's ingest is this file's own HTTP server.
 */
platformOnly();
const PORT = Number(process.env.E2E_INGEST_PORT ?? 0);
test.skip(!PORT, 'E2E_INGEST_PORT is not set');

const received: string[] = [];
let server: Server;
test.beforeAll(async () => {
  server = createServer((req, res) => {
    let body = '';
    req.on('data', (c) => { body += c; });
    req.on('end', () => { received.push(`${req.url}\n${body}`); res.writeHead(200).end('{}'); });
  });
  await new Promise<void>((r) => server.listen(PORT, '127.0.0.1', r));
});
test.afterAll(() => new Promise<void>((r) => server.close(() => r())));

const welcomed = { state: { welcomed: true, classroomPromptSeen: true }, version: 1 };

test('anonymous play reports nothing; a signed-in adult\'s error reaches the provider scrubbed, through our origin only', async ({ browser, request }) => {
  // Anonymous: the error event is announced, nobody sends it.
  const anon = await browser.newContext({ baseURL: API });
  const a = await anon.newPage();
  await a.addInitScript((s) => localStorage.setItem('poiana.settings.v1', JSON.stringify(s)), welcomed);
  const anonRequests: string[] = [];
  a.on('request', (r) => anonRequests.push(r.url()));
  await a.goto('/jocuri');
  await a.waitForLoadState('networkidle');
  await a.evaluate(() => window.dispatchEvent(new CustomEvent('poiana:error', { detail: new Error('anonymous fault') })));
  await a.waitForTimeout(1500);
  expect(anonRequests.filter((u) => u.includes('/telemetry/'))).toEqual([]);
  expect(received).toEqual([]);
  await anon.close();

  // Account mode.
  const me = identity();
  await verifiedAdult(request, me);
  const ctx = await browser.newContext({ baseURL: API });
  const page = await ctx.newPage();
  await fromNetwork(page, me.forwarded);
  await page.addInitScript((s) => { if (!localStorage.getItem('poiana.settings.v1')) localStorage.setItem('poiana.settings.v1', JSON.stringify(s)); }, welcomed);
  const foreign: string[] = [];
  page.on('request', (r) => { if (!r.url().startsWith(API) && !r.url().startsWith('data:') && !r.url().startsWith('blob:')) foreign.push(r.url()); });
  await signIn(page, me.email);
  await expect(page.getByTestId('account-hello')).toBeVisible();
  await page.goto('/jocuri');
  const relayed = page.waitForRequest((r) => r.url().endsWith('/api/v1/telemetry/errors'));
  // Reporting starts once bootstrap has answered; announce until the relay is called.
  await expect.poll(async () => {
    await page.evaluate((email) => window.dispatchEvent(new CustomEvent('poiana:error', { detail: new Error(`save failed for ${email}`) })), me.email);
    return received.length;
  }, { timeout: 20_000 }).toBeGreaterThan(0);
  await relayed;
  expect(foreign).toEqual([]);
  const report = received.join('\n');
  expect(report).toContain('/api/42/envelope/');
  expect(report).toContain('save failed for [email]');
  expect(report).not.toContain(me.email);
  expect(report).not.toMatch(/"user"|"request"|"breadcrumbs"|"cookies"/);
  await ctx.close();
});
