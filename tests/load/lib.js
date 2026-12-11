// Shared by the load scripts (doc 14 §8.4). k6 runs these files, not Node: plain ES modules, k6 APIs only.
import http from 'k6/http';
import { check } from 'k6';
import { Counter } from 'k6/metrics';
import { SharedArray } from 'k6/data';

export const BASE = __ENV.BASE_URL || 'http://localhost:8787';
/** The rates of doc 14 §8.4 are multiplied by SCALE (1 for staging; 0.02 for a local smoke) and minutes by MINUTE seconds. */
export const SCALE = Number(__ENV.SCALE || 1);
export const MINUTE = Number(__ENV.MINUTE || 60);
const headers = { 'Content-Type': 'application/json', Origin: BASE, 'X-Client-Version': __ENV.CLIENT_VERSION || 'dev' };
export const params = (tags) => ({ headers, tags });

/** Accounts from `npm run seed:load -w @poiana/api`; the password comes from LOAD_PASSWORD, as for the seed. */
export const accounts = new SharedArray('accounts', () => JSON.parse(open(__ENV.ACCOUNTS || './accounts.json')));
const PASSWORD = __ENV.LOAD_PASSWORD;

/** A 429 from an address-keyed limit; for the single-school source this must stay at zero (doc 14 §8.4). */
export const limited = new Counter('limited_429');

export function account() {
  return accounts[(__VU * 7919 + __ITER) % accounts.length];
}

/** Signs in; the session cookie stays in this VU's jar. */
export function signIn(a) {
  const r = http.post(`${BASE}/api/auth/sign-in/email`, JSON.stringify({ email: a.email, password: PASSWORD }), params({ row: 'signin' }));
  if (r.status === 429) limited.add(1);
  check(r, { 'sign-in is not a server error': (x) => x.status < 500 });
  return r.status === 200;
}

/**
 * The shape of doc 14 §8.4 for one row: a 5-minute ramp to its peak, 20 minutes there, a 1-minute spike to twice the
 * peak, 5 minutes back down. `peak` is the row's peak per second.
 */
export function shape(peak, exec) {
  const rate = Math.max(1, Math.round(peak * SCALE));
  return {
    executor: 'ramping-arrival-rate', exec, startRate: 0, timeUnit: '1s',
    preAllocatedVUs: Math.max(2, rate * 2), maxVUs: Math.max(4, rate * 10),
    stages: [
      { target: rate, duration: `${5 * MINUTE}s` }, { target: rate, duration: `${20 * MINUTE}s` },
      { target: rate * 2, duration: `${1 * MINUTE}s` }, { target: 0, duration: `${5 * MINUTE}s` },
    ],
  };
}
