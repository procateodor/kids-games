// The school morning of doc 14 §8.4: all five rows together, 224 requests a second at the peak, with the service
// levels of doc 21 §5.8 as pass marks. Run from at least three source addresses; on the one that carries a single
// large school from one address, set SINGLE_SCHOOL=1 so that any 429 fails the run.
//   k6 run -e BASE_URL=https://staging.example -e LOAD_PASSWORD=… -e ACCOUNTS=./accounts.json tests/load/school-morning.js
import { shape } from './lib.js';
export { signin } from './signin.js';
export { start } from './start.js';
export { pairing } from './pairing.js';
export { sync } from './sync.js';
export { content } from './content.js';

export const options = {
  // A VU is one device: it signs in once and keeps its session cookie across iterations.
  noCookiesReset: true,
  scenarios: {
    signin: shape(20, 'signin'),
    start: shape(20, 'start'),          // 3 requests an iteration: 60 a second
    pairing: shape(24, 'pairing'),
    sync: shape(80, 'sync'),
    content: shape(40, 'content'),
  },
  thresholds: {
    // Sync succeeds for at least 99.5 % of requests, with p95 under 500 ms.
    'http_req_failed{row:sync}': ['rate<0.005'],
    'http_req_duration{row:sync}': ['p(95)<500'],
    // Sign-in: no server error for at least 99.9 %.
    'checks{check:sign-in is not a server error}': ['rate>0.999'],
    // The app shell answers throughout (bootstrap).
    'checks{check:bootstrap 200}': ['rate>0.999'],
    ...(__ENV.SINGLE_SCHOOL === '1' ? { limited_429: ['count==0'] } : {}),
  },
};
