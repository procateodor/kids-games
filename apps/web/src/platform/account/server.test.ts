import roAccount from '@poiana/i18n/locales/ro/platform/account.json';
import type { ErrorCode, ProblemDetails } from '@poiana/shared';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { queryClient } from '@/platform/api/queryClient';
import { useSession } from '@/platform/session/sessionStore';
import { madeUp } from '@/test/secrets';
import { ApiError } from '@/platform/api/client';
import { getI18n, initI18n } from '@/platform/i18n/init';
import { failureOf } from '@/screens/account/failure';
import { sayNo } from '@/screens/Family/strings';
import { serverAccounts as back } from './server';
import type { No } from './types';

const server = setupServer();
beforeAll(async () => { await initI18n('ro', { all: true }); getI18n().addResourceBundle('ro', 'account', roAccount); });
beforeAll(() => server.listen({ onUnhandledFrame: 'error' }));
beforeEach(() => { queryClient.clear(); useSession.getState().clear(false); });
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

const address = 'ana@example.test';
const password = madeUp();
const me = { id: 'u1', name: 'Ana', email: address, emailVerified: true, locale: 'ro', twoFactorEnabled: false };
const auth = (path: string, status: number, body: object = {}, headers = {}) => http.post(`*/api/auth${path}`, () => HttpResponse.json(body, { status, headers }));
const problem = (status: number, code: ErrorCode): ProblemDetails => ({ type: 'about:blank', title: code, status, code, requestId: 'r' });
const meIs = () => http.get('*/api/v1/me', () => HttpResponse.json(me));

describe('the server behind the same calls', () => {
  it('sign in: straight in, or through the second factor', async () => {
    server.use(auth('/sign-in/email', 200, {}), meIs());
    expect(await back.signIn({ address, password })).toEqual({ step: 'in' });
    expect(back.open()).toEqual({ trial: false, name: 'Ana' });
    useSession.getState().clear(false);
    server.use(auth('/sign-in/email', 200, { twoFactorRedirect: true }), auth('/two-factor/verify-totp', 200));
    expect(await back.signIn({ address, password })).toEqual({ step: 'code', from: 'app' });
    expect(back.open()).toBeNull();
    expect(await back.code('123456')).toEqual({ step: 'in' });
  });

  it.each([
    [401, { code: 'INVALID_EMAIL_OR_PASSWORD' }, 'credentials'], [403, { code: 'EMAIL_NOT_VERIFIED' }, 'unverified'], [429, {}, 'busy'], [500, { code: 'x' }, 'unknown'],
  ])('a refusal %i %o is told as „%s”', async (status, body, why) => {
    server.use(auth('/sign-in/email', status, body));
    expect(await back.signIn({ address, password })).toMatchObject({ step: 'no', why });
  });
  it('one that is about no way in has its own sentence, in the language of the page', async () => {
    for (const [status, code, says] of [[500, 'internal', /^(?!errors)./], [403, 'origin.refused', /^(?!errors)./], [422, 'validation.failed', /^(?!errors)./], [409, 'limit.reached', /^(?!errors)./]] as const) {
      server.use(auth('/sign-in/email', 200, {}), http.get('*/api/v1/me', () => HttpResponse.json(problem(status, code), { status, headers: { 'content-type': 'application/problem+json' } })));
      const a = await back.signIn({ address, password }) as No;
      expect([a.why, a.says]).toEqual(['unknown', expect.stringMatching(says)]);
      expect(a.says).toBe(getI18n().t(`account:errors.${failureOf(new ApiError(problem(status, code)))}`));
      expect(sayNo('ro', a, 'server')).toBe(a.says);
    }
  });
  it('and so is no network', async () => {
    server.use(http.post('*/api/auth/sign-in/email', () => HttpResponse.error()));
    expect(await back.signIn({ address, password })).toEqual({ step: 'no', why: 'network' });
  });

  it('sign up sends both acceptances, or nothing at all', async () => {
    let sent: Record<string, unknown> = {};
    server.use(http.post('*/api/auth/sign-up/email', async ({ request }) => { sent = await request.json() as typeof sent; return HttpResponse.json({}); }));
    expect(await back.signUp({ address, password, name: 'Ana', locale: 'ro' })).toMatchObject({ step: 'no' });
    expect(sent).toEqual({});
    expect(await back.signUp({ address, password, name: 'Ana', accepted: true, locale: 'ro' })).toEqual({ step: 'mail', to: address });
    expect(sent).toMatchObject({ name: 'Ana', accept: { terms: true, privacy: true } });
  });

  it('shows Google only when the server says it is set up; a link goes by e-mail', async () => {
    server.use(http.get('*/api/v1/bootstrap', () => HttpResponse.error()));
    expect(await back.ways()).toEqual(['password', 'link']);
    server.use(auth('/sign-in/social', 200, { url: 'https://google.example.test/' }), auth('/sign-in/magic-link', 200));
    expect(await back.begin('google')).toEqual({ step: 'away', url: 'https://google.example.test/' });
    expect(await back.begin('link', address)).toEqual({ step: 'mail', to: address });
    expect(await back.begin('apple')).toEqual({ step: 'no', why: 'unknown' });
  });

  it('a new password by the message’s token; an old token is said', async () => {
    server.use(auth('/reset-password', 200), auth('/request-password-reset', 200));
    expect(await back.forgot(address)).toEqual({ step: 'mail', to: address });
    expect(await back.renew(password, 'bun')).toEqual({ step: 'in' });
    server.use(auth('/reset-password', 400, { code: 'INVALID_TOKEN' }));
    expect(await back.renew(password, 'vechi')).toEqual({ step: 'no', why: 'stale' });
  });

  it('nothing typed is kept on the device', async () => {
    server.use(auth('/sign-in/email', 200, {}), meIs());
    await back.signIn({ address, password });
    const kept = JSON.stringify({ ...localStorage });
    expect([kept.includes(password), kept.includes(address)]).toEqual([false, false]);
  });
});
