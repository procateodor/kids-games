import { test, expect } from '@playwright/test';
import { STATIC_SECURITY_HEADERS } from '@poiana/shared';

/**
 * Doc 16 §1.4 and §1.7: the API process serving the platform build sends the security headers and the cache rules
 * on every kind of response. Needs a running API: `E2E_API_URL=http://localhost:8787 npx playwright test headers`
 * (CI's image-smoke job sets it); skipped otherwise. Requests only, no browser; desktop project only.
 */
const API = process.env.E2E_API_URL;
test.skip(() => !API || test.info().project.name !== 'desktop', 'needs E2E_API_URL and runs on the desktop project');

const csp = (h: Record<string, string>) => h['content-security-policy'] ?? h['content-security-policy-report-only'];

test('the page, an asset, the API and an error carry the security headers', async ({ request }) => {
  const page = await request.get(`${API}/`);
  expect(page.status()).toBe(200);
  const html = await page.text();
  const asset = html.match(/\/assets\/[^"']+\.js/)?.[0];
  expect(asset).toBeTruthy();

  for (const [path, status] of [['/', 200], [asset!, 200], ['/api/v1/bootstrap', 200], ['/api/v1/nothing-here', 404], ['/jocuri', 200]] as const) {
    const r = await request.get(`${API}${path}`, { headers: { 'X-Client-Version': 'dev' } });
    expect(r.status(), path).toBe(status);
    const h = r.headers();
    expect(csp(h), `${path} CSP`).toMatch(/default-src 'self'.*frame-ancestors 'none'/);
    for (const [name, value] of Object.entries(STATIC_SECURITY_HEADERS)) expect(h[name.toLowerCase()], `${path} ${name}`).toBe(value);
    if (path.startsWith('/api')) expect(h['x-request-id'], `${path} request id`).toBeTruthy();
  }

  const cache = async (path: string) => (await request.get(`${API}${path}`)).headers()['cache-control'];
  expect(await cache(asset!)).toMatch(/immutable/);
  expect(await cache('/')).toMatch(/no-cache/);
  expect(await cache('/api/healthz')).toBeTruthy();

  const problem = await request.get(`${API}/api/v1/nothing-here`);
  expect(problem.headers()['content-type']).toMatch(/application\/problem\+json/);
  expect(await problem.json()).toMatchObject({ status: 404, code: 'not_found' });
});

test('a foreign origin cannot write', async ({ request }) => {
  const r = await request.post(`${API}/api/v1/bootstrap`, { headers: { Origin: 'https://elsewhere.example', 'Content-Type': 'application/json' }, data: {} });
  expect(r.status()).toBe(403);
  expect((await r.json()).code).toBe('origin.refused');
});
