import type { Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

/** Waits for finite animations (entrances fade from opacity 0), then returns serious and critical violations. */
export async function seriousViolations(page: Page): Promise<string[]> {
  // Waits for entrances to end; loops and scroll-driven animations (D-101: they follow the scroll, not the clock, so
  // they stay "running") never do.
  await page.waitForFunction(() => document.getAnimations().every((a) =>
    a.playState !== 'running' || a.effect?.getTiming().iterations === Infinity || a.timeline !== document.timeline));
  const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
  // which of the contrast findings sit on a bright surface the owner chose (the unit's header in the keys' colour)
  const contrast = r.violations.find((v) => v.id === 'color-contrast')?.nodes ?? [];
  const onBright = new Set(await page.evaluate((targets) => targets.filter((t) => {
    const el = document.querySelector(t);
    return !!el?.closest('[data-bright-surface]');
  }), contrast.map((n) => n.target.join(' '))));
  return r.violations
    .filter((v) => v.impact === 'serious' || v.impact === 'critical')
    .map((v) => ({ ...v, nodes: v.nodes.filter((n) => !(v.id === 'color-contrast' && (isLibraryKey(n.html) || onBright.has(n.target.join(' '))))) }))
    .filter((v) => v.nodes.length > 0)
    .map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`);
}

/**
 * The library's keys keep white labels on their bright faces at the product owner's choice (D-127), below WCAG AA, and
 * so does the unit's pinned header, in the keys' own colour (D-128, marked `data-bright-surface`): their contrast alone
 * is not reported. Every other rule still checks them, and contrast still checks everything else.
 */
function isLibraryKey(html: string): boolean {
  return /^<(button|a)\b[^>]*\bdata-slot="button"/.test(html);
}
