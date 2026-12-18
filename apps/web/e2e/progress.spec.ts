import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { level, openLevel, playNavScript, success } from './support/play';
import { seriousViolations as axe } from './support/axe';
import { GAME_IDS, LEVELS } from './support/catalog';

/**
 * Phase 10 (doc 13): finishing a level leaves its sticker in the album and its row in the report; the CSV parses
 * with Romanian letters; reset empties everything. Nothing on either page ranks, scores or names a child.
 */
const NAV = 'drumul-lui-tup';
test.beforeEach(({ browserName }, info) => { test.skip(browserName !== 'chromium' || info.project.name !== 'desktop', 'report flow runs once, on desktop'); });

const welcomed = (page: Page) => page.addInitScript(() => {
  if (!localStorage.getItem('poiana.settings.v1')) localStorage.setItem('poiana.settings.v1', JSON.stringify({ state: { welcomed: true, classroomPromptSeen: true, className: 'Grupa Fluturașilor' }, version: 1 }));
});
const navScript = (id: string) => (level(NAV, id).verified.example as string[]).map((k) => {
  const [dir, t] = k.split('*'); return { type: 'move', command: { dir: dir!, times: Number(t ?? 1) } };
});

function parseCsv(text: string): string[][] {
  const rows: string[][] = []; let row: string[] = []; let f = ''; let q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i]!;
    if (q) { if (c === '"' && text[i + 1] === '"') { f += '"'; i++; } else if (c === '"') q = false; else f += c; continue; }
    if (c === '"') q = true; else if (c === ';') { row.push(f); f = ''; } else if (c === '\r') continue;
    else if (c === '\n') { row.push(f); rows.push(row); row = []; f = ''; } else f += c;
  }
  return rows;
}

test('empty album and report on a fresh device', async ({ page }) => {
  await welcomed(page);
  await page.goto('/album');
  await expect(page.getByRole('heading', { level: 1, name: 'Albumul cu abțibilduri' })).toBeVisible();
  await expect(page.getByText('Albumul e gol deocamdată.', { exact: false })).toBeVisible();
  await expect(page.locator('[data-testid^="slot-"]')).toHaveCount(LEVELS.length);   // one place per level of every game
  await expect(page.locator('[data-testid^="slot-"][data-earned="true"]')).toHaveCount(0);
  expect(await axe(page)).toEqual([]);
  await page.goto('/progres');
  await expect(page.getByText('Încă nu s-a jucat niciun nivel pe acest dispozitiv.')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Hai la joacă' })).toBeVisible();
  await expect(page.getByTestId('tile-levels')).toHaveCount(0);
  expect(await axe(page)).toEqual([]);
});

test('a first-try solve: 3 stars on the trail, counted on the games page, today\'s quests there too (D-119)', async ({ page }) => {
  test.setTimeout(90_000);
  await welcomed(page);
  await page.goto('/jocuri/');
  await expect(page.getByTestId('quest-board')).toBeVisible();
  await expect(page.getByRole('list', { name: 'Ce ai adunat' })).toHaveCount(0);   // nothing collected yet: no counters
  await openLevel(page, NAV, 'nav-01');
  await playNavScript(page, navScript('nav-01'));
  await success(page);

  await page.goto('/jocuri/');
  const collected = page.getByRole('list', { name: 'Ce ai adunat' });
  await expect(collected).toContainText('3 stele');
  await expect(collected).toContainText('1 nivel rezolvat');
  await expect(page.getByTestId('quest-board').getByRole('listitem')).toHaveCount(3);
  expect(await axe(page)).toEqual([]);

  await openLevel(page, NAV, 'nav-02');
  await expect(page.getByRole('img', { name: /^Nivelul 2 din \d+, 1 rezolvate, 3 stele$/ })).toBeVisible();
});

test('complete nav-01 → sticker in the album, row in the report, CSV parses, reset empties everything', async ({ page }) => {
  test.setTimeout(90_000);
  await welcomed(page);
  await openLevel(page, NAV, 'nav-01');
  await playNavScript(page, navScript('nav-01'));
  await success(page);
  await expect(page.getByTestId('success-sticker').locator('[data-sticker="carrot/sun"]')).toBeVisible();

  await page.goto('/album');
  const slot = page.getByTestId('slot-nav-01');
  await expect(slot).toHaveAttribute('data-earned', 'true');
  await expect(slot.locator('[data-sticker="carrot/sun"]')).toBeVisible();
  await expect(page.getByText('Albumul e gol deocamdată.', { exact: false })).toHaveCount(0);
  await slot.click();
  await expect(page.getByTestId('plate-nav-01')).toContainText('Nivelul 1');
  expect(await axe(page)).toEqual([]);
  // each game's band counts its own stickers („1/15”, for a screen reader „1 din 15 abțibilduri”; D-102)…
  const navLevels = LEVELS.filter((l) => l.gameId === NAV).length;
  await expect(page.getByRole('heading', { level: 2, name: `Drumul lui Țup , 1 din ${navLevels} abțibilduri` })).toBeVisible();
  // …and besides those counts the only numbers in the album are the level numbers of empty slots
  const text = (await page.locator('main').innerText()).replace(/\d+\/\d+/g, '').replace(/\d+ din \d+ abțibild\w*/g, '');
  const numbers = text.match(/\d+/g) ?? [];
  const most = Math.max(...GAME_IDS.map((g) => LEVELS.filter((l) => l.gameId === g).length));
  expect(numbers.filter((n) => n !== '1').every((n) => Number(n) >= 2 && Number(n) <= most)).toBe(true);

  await page.goto('/progres');
  await expect(page.getByRole('heading', { level: 1, name: 'Progresul copilului' })).toBeVisible();
  await expect(page.getByTestId('tile-levels')).toContainText(`1 din ${LEVELS.length}`);
  await expect(page.getByTestId('tile-levels')).toContainText('1 abțibild');
  await expect(page.getByTestId('tile-games')).toContainText('1');
  await expect(page.getByTestId('report-row-nav-01')).toContainText('Terminat');
  await expect(page.getByTestId('trouble-list')).toContainText('Niciun nivel nu a ridicat probleme până acum.');
  await expect(page.getByText('Corespondența cu programa este o propunere', { exact: false }).first()).toBeVisible();
  await expect(page.locator('main')).not.toContainText(/\b1 niveluri|\b20 niveluri|scor|clasament/i);
  await page.getByTestId('level-node-nav-02').click();
  await expect(page.getByTestId('strip-plate')).toHaveText('Nivelul 2 nu a fost jucat încă.');
  expect(await axe(page)).toEqual([]);

  const download = page.waitForEvent('download');
  await page.getByTestId('export-csv').click();
  const file = await download;
  expect(file.suggestedFilename()).toMatch(/^poiana-progres-\d{4}-\d{2}-\d{2}\.csv$/);
  const bytes = readFileSync((await file.path())!);
  expect([...bytes.subarray(0, 3)]).toEqual([0xef, 0xbb, 0xbf]);
  const rows = parseCsv(bytes.toString('utf8').slice(1));
  expect(rows[0]![0]).toBe('clasa');
  expect(rows).toHaveLength(2);
  expect(rows[1]!.slice(0, 5)).toEqual(['Grupa Fluturașilor', 'Drumul lui Țup', '1', expect.any(String), '3-6']);
  expect(rows[1]![6]).toBe('1');
  expect(rows[1]![14]).toBe('nu');

  await page.getByTestId('report-reset').click();
  const dialog = page.getByRole('alertdialog');
  await expect(dialog).toContainText('Ștergeți tot progresul de pe acest dispozitiv?');
  await dialog.getByRole('button', { name: 'Șterge progresul' }).click();
  await expect(page.getByText('Progresul a fost șters.')).toBeVisible();
  await expect(page.getByText('Încă nu s-a jucat niciun nivel pe acest dispozitiv.')).toBeVisible();
  await page.goto('/album');
  await expect(page.locator('[data-testid^="slot-"][data-earned="true"]')).toHaveCount(0);
  const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('poiana.progress.v1') ?? '{}').state);
  expect(stored.history).toEqual([]);
  expect(stored.levels).toEqual({});
});

test('shell screens fit a 390 px phone and lazily loaded pages keep button variants', async ({ page }) => {
  await welcomed(page);
  await page.setViewportSize({ width: 390, height: 844 });
  for (const path of ['/jocuri', '/jocuri/drumul-lui-tup', '/album', '/progres']) {
    await page.goto(path);
    await expect(page.locator('main h1')).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), path).toBe(0);
  }
  // A lazy chunk that composes the pressable recipe must not turn quiet buttons into primary ones (D-049).
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/progres');
  // The header's tools are glass pills (D-104): Settings is an option inside its pill, transparent itself, the pill
  // carrying the glass (`--pill-bg`; elsewhere a quiet button keeps its quiet face); never the primary action's face.
  // The header changes material as the cap scrolls under it, with a short background transition, so the colour is
  // read once it has settled.
  const settings = page.getByRole('button', { name: 'Setări' });
  const read = () => settings.evaluate((b) => {
    const resolve = (token: string) => {
      // resolved where the button is: the header sets its own glass tint when it is not over the cap
      const probe = (b.parentElement ?? document.body).appendChild(document.createElement('div'));
      probe.style.background = `var(${token})`;
      const c = getComputedStyle(probe).backgroundColor; probe.remove(); return c;
    };
    const own = getComputedStyle(b).backgroundColor;
    const bg = own === 'rgba(0, 0, 0, 0)' && b.parentElement ? getComputedStyle(b.parentElement).backgroundColor : own;
    return { ok: [resolve('--quiet-face'), resolve('--pill-bg')].includes(bg), bg, action: resolve('--action-face') };
  });
  await expect.poll(async () => (await read()).ok, { timeout: 5_000 }).toBe(true);
  const { bg, action } = await read();
  expect(bg).not.toBe(action);
});
