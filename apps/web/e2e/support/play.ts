import { expect, type Locator, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

export const level = (game: string, id: string) =>
  JSON.parse(readFileSync(join(import.meta.dirname, `../../../../content/levels/${game}/${id}.json`), 'utf8'));

const host = (page: Page) => page.getByTestId('host-state');

/**
 * Opens a level by URL. The start gate appears only while audio is locked (doc 09 §7), which a headless browser
 * may not be, so the host's `data-intro` says which it is; a tap skips the intro and any demo.
 */
export async function openLevel(page: Page, game: string, id: string) {
  await page.goto(`/joaca/${game}/${id}`);
  const ready = async () => {
    const h = host(page);
    if (!(await h.count())) return 'wait';
    if ((await h.getAttribute('data-phase')) === 'playing') return 'playing';
    return (await h.getAttribute('data-intro')) ?? 'none';
  };
  await expect.poll(ready, { timeout: 15_000 }).not.toMatch(/^(wait|none)$/);
  if ((await ready()) === 'gate') {
    await page.getByTestId('start-gate').click();
    await expect.poll(ready, { timeout: 10_000 }).toMatch(/^(skippable|playing)$/);
  }
  if ((await ready()) === 'skippable') await page.mouse.click(5, 5);
  await expect(host(page)).toHaveAttribute('data-phase', 'playing', { timeout: 10_000 });
}

export const keyOf = (c: { dir: string; times: number }) => (c.times === 1 ? c.dir : `${c.dir}*${c.times}`);

/** Waits until the event queue is empty. */
export async function idle(page: Page) {
  await expect(host(page)).toHaveAttribute('data-busy', 'false', { timeout: 15_000 });
}

/** Performs an input and waits until the host accepted it and its events have played. */
export async function act(page: Page, input: () => Promise<void>) {
  await idle(page);
  const before = Number(await host(page).getAttribute('data-accepted'));
  await input();
  await expect(host(page)).not.toHaveAttribute('data-accepted', String(before), { timeout: 10_000 });
  await idle(page);
}
export const tapOn = (page: Page, l: Locator) => act(page, () => l.click());

/** Replays a solver script through the interface (doc 14 §3, all-levels). */
export async function playNavScript(page: Page, script: Array<{ type: string; command?: { dir: string; times: number } }>) {
  for (const a of script) {
    if (a.type === 'move') await tapOn(page, page.getByTestId(`command-block-${keyOf(a.command!)}`));
    else if (a.type === 'append') await tapOn(page, page.getByTestId(`item-command:${keyOf(a.command!)}`));
    else if (a.type === 'run') await act(page, () => page.getByTestId('run-button').click());
  }
}

export const success = (page: Page) => expect(page.getByTestId('success-overlay')).toBeVisible({ timeout: 20_000 });
