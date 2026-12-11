import { bootstrapResponse, type BootstrapResponse, type ProblemDetails } from '@poiana/shared';
import { hc, type InferResponseType } from 'hono/client';
import { describe, expect, expectTypeOf, it } from 'vitest';
import type { AppType } from '../src/app';
import { testApp } from './helpers';

/**
 * Doc 13 Phase 13 §12: the typed client's inferred types match the contracts in packages/shared. The type assertions
 * are checked by `npm run typecheck` (this file is in the API's tsconfig); the runtime half parses a real answer.
 */
describe('contract: typed client and packages/shared', () => {
  it('bootstrap: the inferred 200 body is BootstrapResponse, and a real answer parses', async () => {
    const { app } = await testApp();
    const client = hc<AppType>('http://app.test/api/v1', { fetch: (input: RequestInfo | URL, init?: RequestInit) => app.request(input, init), headers: { 'X-Client-Version': 'dev' } });
    type Body = InferResponseType<typeof client.bootstrap.$get, 200>;
    expectTypeOf<Body>().toEqualTypeOf<BootstrapResponse>();
    const res = await client.bootstrap.$get({ query: {} });
    expect(res.status).toBe(200);
    expect(bootstrapResponse.parse(await res.json())).toBeTruthy();
    expectTypeOf<ProblemDetails['code']>().toBeString();
  });
});
