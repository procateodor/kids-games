import { test, expect, type Page } from '@playwright/test';
import { API, fromNetwork, identity, passGate, platformOnly, signIn, verifiedAdult } from './support';

/**
 * Doc 13 Phase 20 §12: "the Content-Security-Policy with zero violations on every route in both languages", with the
 * headers the API process sets (doc 21 §2.1, §9.3). The policy may be in report-only mode; a violation fires the
 * same event either way, so this run is the report-only period's evidence.
 */
platformOnly();

const PUBLIC = ['/', '/jocuri', '/jocuri/drumul-lui-tup', '/jocuri/balanta-lui-martinel', '/album', '/progres',
  '/joaca/drumul-lui-tup/nav-01', '/joaca/balanta-lui-martinel/bal-01', '/nu-exista', '/cont/autentificare', '/cont/creare', '/cont/resetare', '/conecteaza'];
const ADULT = ['/cont', '/cont/clase', '/cont/copii', '/cont/dispozitive', '/cont/abonament', '/cont/date', '/cont/securitate',
  '/planuri', '/planuri/scoala', '/scoala', '/admin/utilizatori'];

async function watch(page: Page, locale: 'ro' | 'en') {
  await page.addInitScript((l) => {
    localStorage.setItem('poiana.settings.v1', JSON.stringify({ state: { welcomed: l === 'ro' && location.pathname === '/' ? false : true, classroomPromptSeen: true, locale: l }, version: 1 }));
    const w = window as unknown as { __csp: string[] };
    w.__csp = [];
    document.addEventListener('securitypolicyviolation', (e) => w.__csp.push(`${e.effectiveDirective} ${e.blockedURI} ${e.sourceFile}:${e.lineNumber}`));
  }, locale);
}
const violations = (page: Page) => page.evaluate(() => (window as unknown as { __csp: string[] }).__csp);

for (const locale of ['ro', 'en'] as const) {
  test(`no policy violation on any route (${locale})`, async ({ browser, request }) => {
    test.setTimeout(180_000);
    const me = identity();
    await verifiedAdult(request, { ...me, locale });
    const ctx = await browser.newContext({ baseURL: API });
    const page = await ctx.newPage();
    await fromNetwork(page, me.forwarded);
    await watch(page, locale);
    const found: string[] = [];
    for (const path of PUBLIC) {
      const res = await page.goto(path);
      expect(res?.headers()['content-security-policy'] ?? res?.headers()['content-security-policy-report-only']).toContain("default-src 'self'");
      await page.waitForLoadState('networkidle');
      for (const v of await violations(page)) found.push(`${path}: ${v}`);
    }
    await signIn(page, me.email);
    await expect(page.getByTestId('account-hello')).toBeVisible();
    for (const path of ADULT) {
      await page.goto(path);
      await passGate(page);
      await page.waitForLoadState('networkidle');
      for (const v of await violations(page)) found.push(`${path}: ${v}`);
    }
    expect(found).toEqual([]);
    await ctx.close();
  });
}
