// Row 5: half the classes load four plus level files (peak 40 a second), with the account's trial if it has no plan.
import http from 'k6/http';
import { check } from 'k6';
import { BASE, account, params, shape, signIn } from './lib.js';
export const options = { noCookiesReset: true, scenarios: { content: shape(40, 'content') } };
let levels = null;
export function content() {
  if (!levels) {
    if (!signIn(account())) return;
    let m = http.get(`${BASE}/api/v1/content/manifest`, params({ row: 'content' }));
    // A synthetic account has no plan: it starts its trial once, as a teacher would (doc 18 §9).
    if (m.status === 403) {
      http.post(`${BASE}/api/v1/me/trial`, '{}', params({ row: 'content' }));
      m = http.get(`${BASE}/api/v1/content/manifest`, params({ row: 'content' }));
    }
    if (m.status !== 200) { check(m, { 'manifest 200': () => false }); return; }
    levels = m.json().levels;
    if (!levels.length) return;
  }
  const l = levels[__ITER % levels.length];
  check(http.get(`${BASE}/api/v1/content/levels/${l.gameId}/${l.levelId}`, params({ row: 'content' })), { 'level 200': (r) => r.status === 200 || r.status === 304 });
}
export default content;
