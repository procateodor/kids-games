// Real screenshots for the site (doc 22 §9), from the app's offline build served by `vite preview`.
// Usage: build apps/web with VITE_PLATFORM unset, run `npx vite preview --port 4199` there, then
// `SHOTS_URL=http://localhost:4199 npx tsx scripts/screenshots.ts`. Writes public/screenshots/*.jpg.
import { chromium, type Page } from 'playwright';
import { existsSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const BASE = process.env.SHOTS_URL ?? 'http://localhost:4199';
const OUT = fileURLToPath(new URL('../public/screenshots/', import.meta.url));
mkdirSync(OUT, { recursive: true });

async function play(page: Page, path: string) {
  await page.goto(BASE + path);
  const host = page.getByTestId('host-state');
  await host.waitFor({ state: 'attached', timeout: 15_000 });
  for (let i = 0; i < 40; i++) {
    const phase = await host.getAttribute('data-phase');
    if (phase === 'playing') break;
    const intro = await host.getAttribute('data-intro');
    if (intro === 'gate') await page.getByTestId('start-gate').click();
    else if (intro === 'skippable') await page.mouse.click(5, 5);
    await page.waitForTimeout(250);
  }
  await page.waitForTimeout(800);
}

// The container's preinstalled Chromium when present (as apps/web's Playwright config does).
const LOCAL_CHROMIUM = '/opt/pw-browsers/chromium';
const browser = await chromium.launch(existsSync(LOCAL_CHROMIUM) ? { executablePath: LOCAL_CHROMIUM } : {});
for (const lang of ['ro', 'en'] as const) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 }, reducedMotion: 'reduce' });
  await context.addInitScript((locale) => {
    localStorage.setItem('poiana.settings.v1', JSON.stringify({ state: { welcomed: true, classroomPromptSeen: true, locale }, version: 1 }));
  }, lang);
  const page = await context.newPage();
  await page.goto(BASE + '/');
  await page.waitForLoadState('networkidle');
  // The "works offline" toast of a first visit is not part of the library.
  await page.waitForTimeout(1500);
  const close = page.locator('[aria-live] button, [role=status] button');
  if (await close.count()) await close.first().click();
  await page.waitForTimeout(800);
  await page.screenshot({ path: `${OUT}library-${lang}.jpg`, type: 'jpeg', quality: 78 });
  await play(page, '/joaca/drumul-lui-tup/nav-03');
  await page.screenshot({ path: `${OUT}nav-${lang}.jpg`, type: 'jpeg', quality: 78 });
  await play(page, '/joaca/balanta-lui-martinel/bal-04');
  await page.screenshot({ path: `${OUT}balance-${lang}.jpg`, type: 'jpeg', quality: 78 });
  await context.close();
}
await browser.close();
console.log(`screenshots written to ${OUT}`);
