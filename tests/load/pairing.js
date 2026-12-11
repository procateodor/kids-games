// Row 3: 5 % of classes pair a board, which polls its claim every 5 seconds for up to 2 minutes (peak 24 a second).
// Here each iteration starts a pairing and makes one claim poll, which is the request the row counts.
import http from 'k6/http';
import { check } from 'k6';
import { BASE, limited, params, shape } from './lib.js';
export const options = { noCookiesReset: true, scenarios: { pairing: shape(24, 'pairing') } };
let started = null;
export function pairing() {
  if (!started || __ITER % 24 === 0) {
    const s = http.post(`${BASE}/api/v1/devices/pairings`, '{}', params({ row: 'pairing' }));
    if (s.status === 429) limited.add(1);
    started = s.status === 201 ? s.json() : null;
    if (!started) return;
  }
  const r = http.post(`${BASE}/api/v1/devices/pairings/${started.id}/claim`, JSON.stringify({ secret: started.secret }), params({ row: 'pairing' }));
  if (r.status === 429) limited.add(1);
  // Not yet approved is the normal answer while a board waits.
  check(r, { 'claim is not a server error': (x) => x.status < 500 });
}
export default pairing;
