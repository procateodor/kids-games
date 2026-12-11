import { defineConfig } from '@playwright/test';
import { existsSync } from 'node:fs';

const LOCAL_CHROMIUM = process.env.PW_CHROMIUM ?? '/opt/pw-browsers/chromium';
const launchOptions = existsSync(LOCAL_CHROMIUM) ? { executablePath: LOCAL_CHROMIUM } : {};

// Screenshots and axe over every workbench story, per theme and language (doc 20 §7, doc 14 §8.3 project "stories").
export default defineConfig({
  testDir: './e2e-stories',
  fullyParallel: true,
  reporter: process.env.CI ? 'github' : 'list',
  use: { baseURL: 'http://localhost:6007', viewport: { width: 1280, height: 800 }, launchOptions },
  webServer: {
    command: 'npx storybook build -o storybook-static --quiet && npx vite preview --outDir storybook-static --port 6007 --strictPort',
    url: 'http://localhost:6007/iframe.html',
    reuseExistingServer: !process.env.CI,
    timeout: 300_000,
  },
});
