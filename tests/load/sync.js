// Row 4: four completed-level syncs per class, 20 events each (peak 80 a second).
import http from 'k6/http';
import { check } from 'k6';
import { BASE, account, params, shape, signIn } from './lib.js';
export const options = { noCookiesReset: true, scenarios: { sync: shape(80, 'sync') } };
const uuid = () => 'xxxxxxxx-xxxx-7xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => { const r = (Math.random() * 16) | 0; return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16); });
let me = null;
export function sync() {
  if (!me) { me = account(); if (!signIn(me)) { me = null; return; } }
  const now = Date.now();
  const events = Array.from({ length: 20 }, (_, i) => ({
    type: 'attempt.completed', id: uuid(), levelId: `nav-0${(i % 9) + 1}`, gameId: 'drumul-lui-tup', occurredAt: new Date(now - i * 1000).toISOString(),
    durationMs: 30000, moves: 4, runs: 1, retries: 0, hintsShown: 0, restarts: 0,
  }));
  const r = http.post(`${BASE}/api/v1/sync`, JSON.stringify({ classId: me.classId, cursor: null, events }), params({ row: 'sync' }));
  check(r, { 'sync 200': (x) => x.status === 200 });
}
export default sync;
