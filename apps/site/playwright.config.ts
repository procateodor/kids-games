import { defineConfig, devices } from '@playwright/test';
import { existsSync } from 'node:fs';

// In the cloud container a Chromium is preinstalled for an older Playwright (DECISIONS.md D-004).
const LOCAL_CHROMIUM = process.env.PW_CHROMIUM ?? '/opt/pw-browsers/chromium';
const launchOptions = existsSync(LOCAL_CHROMIUM) ? { executablePath: LOCAL_CHROMIUM } : {};

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  reporter: process.env.CI ? 'github' : 'list',
  use: { baseURL: 'http://localhost:4321', trace: 'off', launchOptions },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'], launchOptions } },
    { name: 'phone', use: { browserName: 'chromium', viewport: { width: 375, height: 740 }, isMobile: true, hasTouch: true, launchOptions } },
  ],
  webServer: { // --ignore-lock keeps Astro 7 in the foreground: run by an agent, it would otherwise detach and Playwright
  // would see the command exit (DECISIONS D-094).
  command: 'npm run build && npm run preview -- --ignore-lock', url: 'http://localhost:4321/', reuseExistingServer: !process.env.CI, timeout: 120_000 },
});
