import { describe, expect, it } from 'vitest';
import { scrubReport, scrubText } from '@poiana/shared';
import { DATA_COLLECTION_OFF, NO_REPORTER, initErrorReporting, sentryOptions } from '../src/lib/sentry';
import { parseDsn, relayEnvelope } from '../src/modules/telemetry/relay';
import { as, testApp, verifiedAdult } from './helpers';

/** Doc 13 Phase 20 §5.4, doc 21 §5.3: error reports carry nothing that identifies a person. */
const WEB_DSN = 'https://abc123public@o1.ingest.de.sentry.io/4500000000000001';
const ADDRESS = 'ana.pop@example.test';
const UUID = '0194f2a1-7c3e-7d4b-9a1e-1234567890ab';

/** An event as the browser SDK builds it, with everything a careless configuration could attach. */
const rawEvent = () => ({
  event_id: 'e1', timestamp: 1, platform: 'javascript', level: 'error', release: 'v2027.1.0', environment: 'production',
  message: `Failed for ${ADDRESS}`,
  exception: { values: [{
    type: 'TypeError', value: `Cannot read user ${UUID} at /cont/clase/${UUID}?token=abcdefghijklmnopqrstuvwxyz123456`,
    mechanism: { type: 'onerror', handled: false, data: { secret: 1 } },
    stacktrace: { frames: [{ filename: `https://app.example/assets/index.js?v=${UUID}`, function: 'save', lineno: 3, colno: 9, vars: { email: ADDRESS }, context_line: `send("${ADDRESS}")`, pre_context: ['x'] }] },
  }] },
  user: { id: UUID, email: ADDRESS, ip_address: '10.1.2.3' },
  request: { url: `https://app.example/cont?email=${ADDRESS}`, headers: { Cookie: 'session=abc' }, data: { password: 'p' } },
  breadcrumbs: [{ message: ADDRESS }],
  contexts: { device: { name: 'Ana’s iPad' } },
  extra: { body: ADDRESS },
  tags: { route: '/api/v1/classes/:id', email: ADDRESS, status: '500' },
});

describe('the scrubber', () => {
  it('replaces addresses, ids, query strings, tokens, IP addresses and long numbers', () => {
    expect(scrubText(`${ADDRESS} ${UUID} /x?a=1 10.0.0.1 1234567 ${'k'.repeat(30)}`)).toBe('[email] [id] /x?[query] [ip] [number] [token]');
  });
  it('keeps only the allowed fields of a report', () => {
    const out = scrubReport(rawEvent()) as Record<string, unknown>;
    const text = JSON.stringify(out);
    expect(text).not.toContain(ADDRESS);
    expect(text).not.toContain(UUID);
    expect(text).not.toContain('abcdefghijklmnopqrstuvwxyz');
    expect(text).not.toContain('10.1.2.3');
    expect(text).not.toContain('session=');
    for (const k of ['user', 'request', 'breadcrumbs', 'contexts', 'extra']) expect(out).not.toHaveProperty(k);
    const frame = (out.exception as { values: { stacktrace: { frames: Record<string, unknown>[] } }[] }).values[0]!.stacktrace.frames[0]!;
    expect(frame).toMatchObject({ filename: '/assets/index.js', function: 'save', lineno: 3, colno: 9 });
    for (const k of ['vars', 'context_line', 'pre_context']) expect(frame).not.toHaveProperty(k);
    expect(out.tags).toEqual({ route: '/api/v1/classes/:id', status: '500' });
    expect(out).toMatchObject({ level: 'error', release: 'v2027.1.0', environment: 'production' });
  });
});

describe('the SDK configuration', () => {
  it('turns every data-collection option off and sends only while the switch is on', async () => {
    expect(Object.values(DATA_COLLECTION_OFF).flatMap((v) => (typeof v === 'object' && !Array.isArray(v) ? Object.values(v) : [v])))
      .toEqual(expect.not.arrayContaining([true]));
    expect(DATA_COLLECTION_OFF.frameContextLines).toBe(0);
    let on = false;
    const o = sentryOptions({ dsn: WEB_DSN, release: 'r', environment: 'test', on: () => on });
    expect(o.defaultIntegrations).toBe(false);
    expect(o.maxBreadcrumbs).toBe(0);
    expect(o.tracesSampleRate).toBeUndefined();
    expect(o.beforeBreadcrumb!({ message: 'x' })).toBeNull();
    const send = o.beforeSend! as (e: object, h: object) => object | null;
    expect(send(rawEvent(), {})).toBeNull();
    on = true;
    expect(JSON.stringify(send(rawEvent(), {}))).not.toContain(ADDRESS);
  });
  it('without a DSN, nothing is loaded and capture does nothing', () => {
    expect(initErrorReporting({ release: 'r', environment: 'test', on: () => true })).toBe(NO_REPORTER);
  });
});

/** The browser SDK's envelope: a header line, then item header and payload lines. */
const envelope = (dsn: string, items: [object, object][]) =>
  [JSON.stringify({ event_id: 'e1', dsn, sent_at: '2027-01-15T10:00:00Z' }), ...items.flatMap(([h, p]) => [JSON.stringify(h), JSON.stringify(p)])].join('\n');

describe('the relay', () => {
  const web = parseDsn(WEB_DSN)!;
  it('keeps only scrubbed events of the web project', () => {
    const out = relayEnvelope(envelope(WEB_DSN, [[{ type: 'session' }, { sid: 's' }], [{ type: 'event' }, rawEvent()], [{ type: 'replay_event' }, {}]]), web)!;
    const lines = out.trim().split('\n');
    expect(lines).toHaveLength(3);
    expect(JSON.parse(lines[1]!)).toMatchObject({ type: 'event', length: Buffer.byteLength(lines[2]!) });
    expect(out).not.toContain(ADDRESS);
  });
  it('refuses another project, a malformed envelope and one with no event', () => {
    expect(relayEnvelope(envelope('https://other@o1.ingest.de.sentry.io/1', [[{ type: 'event' }, rawEvent()]]), web)).toBeNull();
    expect(relayEnvelope('not json', web)).toBeNull();
    expect(relayEnvelope(envelope(WEB_DSN, [[{ type: 'session' }, {}]]), web)).toBeNull();
  });

  const setup = async (flag: 'true' | 'false') => {
    const forwarded: { url: string; body: string }[] = [];
    const forward = (async (url: string, init: RequestInit) => { forwarded.push({ url, body: String(init.body) }); return new Response(null, { status: 200 }); }) as typeof fetch;
    const t = await testApp({ auth: true, forward, env: { SENTRY_DSN_WEB: WEB_DSN, FLAG_ERROR_REPORTING: flag } });
    return { t, forwarded };
  };
  const post = (body: string, cookie = '') => ({ method: 'POST', headers: { 'Content-Type': 'text/plain;charset=UTF-8', ...(cookie ? { Cookie: cookie } : {}) }, body });

  it('forwards a signed-in adult\'s report, scrubbed, and answers 204 to everyone', async () => {
    const { t, forwarded } = await setup('true');
    const body = envelope(WEB_DSN, [[{ type: 'event' }, rawEvent()]]);
    const anon = await t.app.request('/api/v1/telemetry/errors', post(body));
    expect(anon.status).toBe(204);
    expect(forwarded).toHaveLength(0);                       // anonymous mode never reports (doc 19 §7)
    const cookie = await verifiedAdult(t, 'ana@example.test');
    const r = await t.app.request('/api/v1/telemetry/errors', post(body, cookie));
    expect(r.status).toBe(204);
    expect(forwarded).toHaveLength(1);
    expect(forwarded[0]!.url).toBe('https://o1.ingest.de.sentry.io/api/4500000000000001/envelope/');
    expect(forwarded[0]!.body).not.toContain(ADDRESS);
    expect(forwarded[0]!.body).not.toContain(UUID);
  });
  it('forwards nothing while the switch is off', async () => {
    const { t, forwarded } = await setup('false');
    const cookie = await verifiedAdult(t, 'ana@example.test');
    expect((await t.app.request('/api/v1/telemetry/errors', post(envelope(WEB_DSN, [[{ type: 'event' }, rawEvent()]]), cookie))).status).toBe(204);
    expect(forwarded).toHaveLength(0);
  });
});

describe('unexpected errors', () => {
  it('are reported with the route pattern and status only', async () => {
    const captured: { err: unknown; tags: object | undefined }[] = [];
    const t = await testApp({ reporter: { enabled: true, capture: (err, tags) => captured.push({ err, tags }), flush: async () => {} } });
    // An unexpected error from a real route: a bootstrap whose switches throw.
    t.deps.switches.current = () => { throw new Error(`broken for ${ADDRESS}`); };
    const r = await t.app.request('/api/v1/bootstrap', as('', 'GET'));
    expect(r.status).toBe(500);
    expect(captured).toHaveLength(1);
    expect(captured[0]!.tags).toEqual({ route: '/api/v1/bootstrap', status: '500' });
  });
});
