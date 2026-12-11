// Row 2: every class's device starts once: bootstrap, me and the entitlement statement (peak 60 requests a second, 3 per start).
import http from 'k6/http';
import { check } from 'k6';
import { BASE, account, params, shape, signIn } from './lib.js';
export const options = { noCookiesReset: true, scenarios: { start: shape(20, 'start') } };
let signedIn = false;
export function start() {
  const b = http.get(`${BASE}/api/v1/bootstrap`, params({ row: 'start' }));
  check(b, { 'bootstrap 200': (r) => r.status === 200 });
  // The device's adult signed in once (row 1 counts sign-ins); each iteration is one more device starting.
  if (!signedIn) signedIn = signIn(account());
  if (!signedIn) return;
  check(http.get(`${BASE}/api/v1/me`, params({ row: 'start' })), { 'me 200': (r) => r.status === 200 });
  check(http.get(`${BASE}/api/v1/me/entitlements`, params({ row: 'start' })), { 'entitlements 200': (r) => r.status === 200 });
}
export default start;
