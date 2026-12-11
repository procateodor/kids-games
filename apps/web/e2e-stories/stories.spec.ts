import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const index = JSON.parse(readFileSync(join(import.meta.dirname, '../storybook-static/index.json'), 'utf8')) as {
  entries: Record<string, { id: string; type: string }>;
};
const stories = Object.values(index.entries).filter((e) => e.type === 'story' && !e.id.startsWith('engine-kit-stage-sandbox')).map((e) => e.id);

for (const theme of ['light', 'dark', 'contrast'])
  for (const locale of ['ro', 'en'])
    for (const id of stories)
      test(`${id} · ${theme} · ${locale}`, async ({ page }) => {
        await page.goto(`/iframe.html?id=${id}&viewMode=story&globals=theme:${theme};locale:${locale}`);
        await page.locator('#storybook-root > *').first().waitFor();
        await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
        // Entrances fade from opacity 0: wait for every finite animation before measuring contrast.
        await page.waitForFunction(() =>
          document.getAnimations().every((a) => a.playState !== 'running' || a.effect?.getTiming().iterations === Infinity));
        // The workbench's own accessibility addon may be running axe at the same moment: retry.
        let result: Awaited<ReturnType<AxeBuilder['analyze']>> | undefined;
        for (let attempt = 0; attempt < 5 && !result; attempt++) {
          try {
            result = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
          } catch (e) {
            if (!String(e).includes('already running')) throw e;
            await page.waitForTimeout(300);
          }
        }
        const serious = result!.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
        expect(serious.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).slice(0, 3).join(', ')}`)).toEqual([]);
      });
