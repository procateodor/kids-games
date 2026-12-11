import { defineConfig, devices } from '@playwright/test';
import { existsSync } from 'node:fs';

// In the cloud container a Chromium is preinstalled for an older Playwright; use it when present (DECISIONS.md D-004).
const LOCAL_CHROMIUM = process.env.PW_CHROMIUM ?? '/opt/pw-browsers/chromium';
const launchOptions = existsSync(LOCAL_CHROMIUM) ? { executablePath: LOCAL_CHROMIUM } : {};
const PORT = Number(process.env.E2E_PORT ?? 4173);

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? 'github' : 'list',
  use: { baseURL: `http://localhost:${PORT}`, locale: 'ro-RO', trace: 'off', serviceWorkers: 'allow', launchOptions },
  webServer: {
    // The audio log (doc 09 §11) and the reach overlay (Phase 8) are compiled in for the end-to-end build only.
    command: `VITE_AUDIO_LOG=on VITE_DEV_TOOLS=on npm run build && npx vite preview --port ${PORT} --strictPort`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: !process.env.CI,
    timeout: 240_000,
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'], viewport: { width: 1920, height: 1080 }, launchOptions } },
    { name: 'tablet', use: { browserName: 'chromium', viewport: { width: 1280, height: 800 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1.5, launchOptions } },
    { name: 'whiteboard', use: { browserName: 'chromium', viewport: { width: 1920, height: 1080 }, hasTouch: true, deviceScaleFactor: 1, launchOptions } },
    ...(process.env.E2E_WEBKIT ? [{ name: 'ipad', use: { ...devices['iPad (gen 7) landscape'] } }] : []),
  ],
});
