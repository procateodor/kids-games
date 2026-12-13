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
export async function openLevel(page: Page, game: string, id: string, query = '') {
  await page.goto(`/joaca/${game}/${id}${query}`);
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
  // Any pointerdown skips the intro (the host listens on window); sent to the window itself, because a click at a
  // fixed point can land on a control of the play chrome (the exit button sits in the corner on smaller screens).
  if ((await ready()) === 'skippable') await page.evaluate(() => window.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })));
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

/** How a test presses a control: a mouse click, or a real touch tap (pointerType "touch") on a touch project. */
export type Press = (l: Locator) => Promise<void>;
export const clickPress: Press = (l) => l.click();
export const touchPress: Press = (l) => l.tap();

/** Replays a solver script through the interface (doc 14 §3, all-levels). */
export async function playNavScript(page: Page, script: Array<{ type: string; command?: { dir: string; times: number } }>, press: Press = clickPress) {
  for (const a of script) {
    if (a.type === 'move') await act(page, () => press(page.getByTestId(`command-block-${keyOf(a.command!)}`)));
    else if (a.type === 'append') await act(page, () => press(page.getByTestId(`item-command:${keyOf(a.command!)}`)));
    else if (a.type === 'run') await act(page, () => press(page.getByTestId('run-button')));
  }
}

export const success = (page: Page) => expect(page.getByTestId('success-overlay')).toBeVisible({ timeout: 20_000 });

/** Tap-to-move (doc 05 §8.3): select an item, then activate the zone's target. A selection is not a step. */
export async function tapMove(page: Page, itemId: string, zone: 'pan:left' | 'pan:right' | 'tray', press: Press = clickPress) {
  await idle(page);
  await press(page.getByTestId(`item-${itemId}`));
  const target = page.getByTestId(`zone-${zone}`).getByRole('button');
  await expect(target).toBeAttached();
  // the zone's button lies under the items it contains: activate it as a keyboard user would
  await act(page, () => target.evaluate((b: HTMLElement) => b.click()));
}

interface BalItem { id: string; kind: string; value: number; at: string; locked: boolean }
/** Moves free items so that the pans hold the free values of one verified example, then weighs if needed. */
export async function playBalanceExample(page: Page, config: { items: BalItem[]; rules: { weighing: string } }, ex: { left: number[]; right: number[] }, press: Press = clickPress) {
  const now = new Map<string, string>(await page.evaluate(() =>
    [...document.querySelectorAll<HTMLElement>('[data-testid^="item-"] [data-place]')].map((e) => [e.closest('[data-testid]')!.getAttribute('data-testid')!.slice(5), e.dataset.place!] as [string, string])));
  const free = config.items.filter((i) => !i.locked);
  const want = new Map<string, string>();
  for (const side of ['left', 'right'] as const) {
    for (const v of ex[side]) {
      const pool = free.filter((i) => i.value === v && !want.has(i.id));
      const pick = pool.find((i) => now.get(i.id) === side) ?? pool.find((i) => now.get(i.id) === 'tray') ?? pool[0]!;
      want.set(pick.id, side);
    }
  }
  for (const i of free) if (!want.has(i.id) && now.get(i.id) !== 'tray') await tapMove(page, i.id, 'tray', press);
  for (const [id, side] of want) if (now.get(id) !== side) await tapMove(page, id, `pan:${side}` as 'pan:left', press);
  if (config.rules.weighing === 'on-request') await act(page, () => press(page.getByTestId('weigh-button')));
}
