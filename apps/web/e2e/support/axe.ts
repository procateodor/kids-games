import type { Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

/** Waits for finite animations (entrances fade from opacity 0), then returns serious and critical violations. */
export async function seriousViolations(page: Page): Promise<string[]> {
  // Waits for entrances to end; loops and scroll-driven animations (D-101: they follow the scroll, not the clock, so
  // they stay "running") never do.
  await page.waitForFunction(() => document.getAnimations().every((a) =>
    a.playState !== 'running' || a.effect?.getTiming().iterations === Infinity || a.timeline !== document.timeline));
  const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
  return r.violations
    .filter((v) => v.impact === 'serious' || v.impact === 'critical')
    .map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`);
}
