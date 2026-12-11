import { describe, expect, it } from 'vitest';
import { Hono } from 'hono';
import { hc, type InferResponseType } from 'hono/client';
import { RateLimiterMemory } from 'rate-limiter-flexible';
import { bootstrapResponse, problemDetails, type BootstrapResponse } from '@poiana/shared';
import type { AppType } from '../src/app';
import { AppError, problem } from '../src/lib/errors';
import { isOlder, maxBody } from '../src/lib/middleware';
import { createLimiters } from '../src/lib/rate-limit';
import { ipPrefix } from '../src/lib/security';
import { captureLog, json, ORIGIN, testApp } from './helpers';

const isProblem = async (res: Response, code: string, status: number) => {
  expect(res.status).toBe(status);
  expect(res.headers.get('Content-Type')).toBe('application/problem+json');
  const body = problemDetails.parse(await res.json());
  expect(body.code).toBe(code);
  expect(body.requestId).toBe(res.headers.get('X-Request-Id'));
  return body;
};

describe('request pipeline (doc 16 §1.3)', () => {
  it('gives every response our own request id and ignores a client one', async () => {
    const { app } = await testApp();
    for (const path of ['/api/healthz', '/api/v1/bootstrap', '/api/nope', '/', '/jocuri']) {
      const res = await app.request(path, { headers: { 'X-Request-Id': 'client-chosen' } });
      expect(res.headers.get('X-Request-Id')).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
    }
  });

  it('sets the security headers on success and on errors', async () => {
    const { app } = await testApp();
    for (const res of [await app.request('/api/healthz'), await app.request('/api/nope'), await app.request('/')]) {
      expect(res.headers.get('Content-Security-Policy-Report-Only')).toContain("frame-ancestors 'none'");
      expect(res.headers.get('Content-Security-Policy-Report-Only')).toContain("'sha256-test'");
      expect(res.headers.get('X-Content-Type-Options')).toBe('nosniff');
      expect(res.headers.get('Referrer-Policy')).toBe('no-referrer');
      expect(res.headers.get('Strict-Transport-Security')).toBeNull();   // test environment
    }
    const { app: prod } = await testApp({ env: { APP_ENV: 'production', CSP_REPORT_ONLY: 'false' } });
    const res = await prod.request('/api/healthz');
    expect(res.headers.get('Content-Security-Policy')).toContain("default-src 'self'");
    expect(res.headers.get('Strict-Transport-Security')).toBe('max-age=63072000; includeSubDomains');
  });

  it('answers an unknown /api path with 404 not_found as problem details', async () => {
    const { app } = await testApp();
    await isProblem(await app.request('/api/v1/nothing-here'), 'not_found', 404);
    await isProblem(await app.request('/api/whatever'), 'not_found', 404);
  });

  it('answers anything that is not an AppError with 500 internal and logs its stack, not the request', async () => {
    const { app, deps, logs } = await testApp();
    deps.switches.current = () => { throw new Error('boom'); };
    await isProblem(await app.request('/api/v1/bootstrap?x=1'), 'internal', 500);
    const line = logs.lines.find((l) => l.msg === 'unhandled') as { err: { stack: string } };
    expect(line.err.stack).toContain('boom');
  });
});

describe('health and bootstrap (doc 16 §1.5)', () => {
  it('healthz answers ok with the release; readyz 200 when every check passes, 503 with booleans otherwise', async () => {
    const { app } = await testApp();
    expect(await (await app.request('/api/healthz')).json()).toEqual({ ok: true, release: 'v2027.01.1' });
    expect((await app.request('/api/readyz')).status).toBe(200);
    const { app: behind } = await testApp({ ready: { migrations: async () => false } });
    const res = await behind.request('/api/readyz');
    expect(res.status).toBe(503);
    expect(await res.json()).toEqual({ ok: false, accepting: true, database: true, migrations: false, queue: true });
    const { app: down } = await testApp({ ready: { database: async () => { throw new Error('ECONNREFUSED'); } } });
    expect((await down.request('/api/readyz')).status).toBe(503);
  });

  it('bootstrap matches the shared contract and carries the switches', async () => {
    const { app, switches } = await testApp({ env: { MIN_CLIENT_VERSION: 'v2027.01.0' } });
    const res = await app.request('/api/v1/bootstrap');
    expect(res.headers.get('Cache-Control')).toBe('no-cache');
    const body = bootstrapResponse.parse(await res.json());
    expect(body).toEqual({
      apiVersion: 1, release: 'v2027.01.1', minClientVersion: 'v2027.01.0', serverTime: '2027-01-15T10:00:00.000Z',
      flags: { maintenance: false, errorReporting: false, trial: true, plusContent: true, checkout: false }, legal: { termsVersion: null, privacyVersion: null, withdrawalWaiverVersion: null },
      auth: { google: false },
    });
    await switches.set('errorReporting', true);
    expect(bootstrapResponse.parse(await (await app.request('/api/v1/bootstrap')).json()).flags.errorReporting).toBe(true);
  });

  it('rejects an unknown field with validation.failed, naming the path but not the value', async () => {
    const { app } = await testApp();
    const body = await isProblem(await app.request('/api/v1/bootstrap?email=someone%40example.com'), 'validation.failed', 400);
    expect(body.issues?.[0]?.code).toBe('unrecognized_keys');
    expect(JSON.stringify(body)).not.toContain('someone');
  });

  it('the typed client reaches bootstrap and its inferred type is the shared contract (doc 16 §11.3)', async () => {
    const { app } = await testApp();
    const api = hc<AppType>(`${ORIGIN}/api/v1`, { fetch: (input: RequestInfo | URL, init?: RequestInit) => app.request(input, init) });
    const res = await api.bootstrap.$get({ query: {} });
    const body: BootstrapResponse = await res.json();       // compiles only while the route's type is the contract
    type Inferred = InferResponseType<typeof api.bootstrap.$get, 200>;
    const back: Inferred = body;
    expect(bootstrapResponse.parse(back).apiVersion).toBe(1);
  });
});

describe('gates (doc 16 §1.3 steps 6, 8, 9)', () => {
  it('maintenance: 503 service.unavailable with Retry-After 600, bootstrap still answers', async () => {
    const { app, switches } = await testApp();
    await switches.set('maintenance', true);
    const res = await app.request('/api/v1/anything');
    const body = await isProblem(res, 'service.unavailable', 503);
    expect(res.headers.get('Retry-After')).toBe('600');
    expect(body.retryAfter).toBe(600);
    expect((await app.request('/api/v1/bootstrap')).status).toBe(200);
    expect((await app.request('/api/healthz')).status).toBe(200);
  });

  it('client version: an older client gets 426 client.outdated, except on bootstrap', async () => {
    const { app } = await testApp({ env: { MIN_CLIENT_VERSION: 'v2027.02.1' } });
    await isProblem(await app.request('/api/v1/other', { headers: { 'X-Client-Version': 'v2027.01.9' } }), 'client.outdated', 426);
    expect((await app.request('/api/v1/bootstrap', { headers: { 'X-Client-Version': 'v2027.01.9' } })).status).toBe(200);
    expect((await app.request('/api/v1/other', { headers: { 'X-Client-Version': 'v2027.02.1' } })).status).toBe(404);
    expect(isOlder('dev', 'v2027.02.1')).toBe(false);
    expect(isOlder('v2027.10.0', 'v2027.9.5')).toBe(false);
  });

  it('origin guard: a write from another origin is 403, a non-JSON write 415; reads pass', async () => {
    const { app } = await testApp();
    await isProblem(await app.request('/api/v1/x', { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: 'https://evil.test' }, body: '{}' }), 'origin.refused', 403);
    await isProblem(await app.request('/api/v1/x', { method: 'DELETE' }), 'origin.refused', 403);
    await isProblem(await app.request('/api/v1/x', { method: 'POST', headers: { Origin: ORIGIN, 'Content-Type': 'text/plain' }, body: 'a' }), 'request.unsupported_type', 415);
    await isProblem(await app.request('/api/v1/x', { method: 'POST', headers: json, body: '{}' }), 'not_found', 404);
  });
});

describe('limits (doc 21 §2.4, doc 16 §1.5)', () => {
  it('a class that runs out answers 429 rate.limited with Retry-After', async () => {
    const limits = { ...createLimiters(null), public: new RateLimiterMemory({ keyPrefix: 't', points: 1, duration: 30 }) };
    const { app } = await testApp({ limits });
    expect((await app.request('/api/v1/bootstrap')).status).toBe(200);
    const res = await app.request('/api/v1/bootstrap');
    const body = await isProblem(res, 'rate.limited', 429);
    expect(Number(res.headers.get('Retry-After'))).toBeGreaterThanOrEqual(1);
    expect(body.retryAfter).toBe(Number(res.headers.get('Retry-After')));
  });

  it('a body over the limit is 413 request.too_large before parsing', async () => {
    const app = new Hono().post('/b', maxBody(), (c) => c.text('ok'));
    app.onError((err, c) => (err instanceof AppError ? problem(c, err.code) : c.text('x', 500)));
    expect((await app.request('/b', { method: 'POST', body: 'x'.repeat(1000) })).status).toBe(200);
    expect((await app.request('/b', { method: 'POST', body: 'x'.repeat(65 * 1024) })).status).toBe(413);
  });

  it('keeps only a prefix of an address', () => {
    expect(ipPrefix('203.0.113.77')).toBe('203.0.113.0/24');
    expect(ipPrefix('::ffff:10.1.2.3')).toBe('10.1.2.0/24');
    expect(ipPrefix('2001:db8:abcd:12::1')).toBe('2001:db8:abcd::/48');
  });
});

describe('logs (doc 15 §6, doc 21 §5)', () => {
  it('redacts e-mail addresses, cookies and authorization headers', () => {
    const { log, text } = captureLog();
    log.info({ headers: { authorization: 'Bearer abc.def', cookie: '__Secure-poiana.session_token=xyz' }, email: 'ana@example.ro', note: 'reply to ion.popescu@scoala.ro' }, 'from maria@example.com');
    const out = text();
    for (const secret of ['abc.def', 'xyz', 'ana@example.ro', 'ion.popescu@scoala.ro', 'maria@example.com']) expect(out).not.toContain(secret);
    expect(out).toContain('[redacted]');
    expect(out).toContain('[email]');
  });

  it('writes one line per API request with the route pattern and no query or body', async () => {
    const { app, logs } = await testApp();
    await app.request('/api/v1/bootstrap?secret=1');
    await app.request('/assets/app-abc123.js');
    const lines = logs.lines.filter((l) => l.msg === 'request');
    expect(lines).toHaveLength(1);
    expect(lines[0]).toMatchObject({ method: 'GET', route: '/api/v1/bootstrap', status: 400 });
    expect(JSON.stringify(lines[0])).not.toContain('secret');
  });
});

describe('the web build (doc 16 §1.3)', () => {
  it('serves hashed assets as immutable and the SPA fallback as no-cache, never under /api', async () => {
    const { app } = await testApp();
    const asset = await app.request('/assets/app-abc123.js');
    expect(asset.status).toBe(200);
    expect(asset.headers.get('Cache-Control')).toBe('public, max-age=31536000, immutable');
    expect(asset.headers.get('Vary')).toBe('Accept-Encoding');
    const deep = await app.request('/joaca/drumul-lui-tup/nav-01');
    expect(deep.status).toBe(200);
    expect(deep.headers.get('Cache-Control')).toBe('no-cache');
    expect(await deep.text()).toContain('<title>Poiana</title>');
  });
});
