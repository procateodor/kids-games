import { defineConfig, devices } from '@playwright/test';
import { existsSync } from 'node:fs';

// In the cloud container a Chromium is preinstalled for an older Playwright; use it when present (DECISIONS.md D-004).
const LOCAL_CHROMIUM = process.env.PW_CHROMIUM ?? '/opt/pw-browsers/chromium';
const launchOptions = existsSync(LOCAL_CHROMIUM) ? { executablePath: LOCAL_CHROMIUM } : {};
const PORT = Number(process.env.E2E_PORT ?? 4173);
const PERF = /performance\.spec\.ts$/;

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? 'github' : 'list',
  use: { baseURL: `http://localhost:${PORT}`, locale: 'ro-RO', trace: 'off', serviceWorkers: 'allow', launchOptions },
  // With E2E_API_URL the API process serves the platform build (headers.spec.ts); no preview server is started.
  webServer: process.env.E2E_API_URL ? undefined : {
    // The audio log (doc 09 §11) and the reach overlay (Phase 8) are compiled in for the end-to-end build only.
    command: `VITE_AUDIO_LOG=on VITE_DEV_TOOLS=on npm run build && npx vite preview --port ${PORT} --strictPort`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: !process.env.CI,
    timeout: 240_000,
  },
  projects: [
    { name: 'desktop', testIgnore: PERF, use: { ...devices['Desktop Chrome'], viewport: { width: 1920, height: 1080 }, launchOptions } },
    { name: 'tablet', testIgnore: PERF, use: { browserName: 'chromium', viewport: { width: 1280, height: 800 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1.5, launchOptions } },
    { name: 'whiteboard', testIgnore: PERF, use: { browserName: 'chromium', viewport: { width: 1920, height: 1080 }, hasTouch: true, deviceScaleFactor: 1, launchOptions } },
    // The frame budget is measured with nothing else running: this project starts when the three above have finished
    // (DECISIONS.md D-055). Alone: `npx playwright test --project=performance --no-deps`.
    { name: 'performance', testMatch: PERF, dependencies: ['desktop', 'tablet', 'whiteboard'], use: { ...devices['Desktop Chrome'], viewport: { width: 1920, height: 1080 }, launchOptions } },
    ...(process.env.E2E_WEBKIT ? [{ name: 'ipad', use: { ...devices['iPad (gen 7) landscape'] } }] : []),
  ],
});
