import { test, expect, type Page } from '@playwright/test';
import { seriousViolations as axe } from './support/axe';
import { playedBefore, returningVisit } from './support/visit';

/**
 * doc 11 §C.9 and doc 14 §3: axe on every shell screen, in each colour theme. Desktop only: the touch projects run the
 * screens' own axe checks in the launch spec. The games are being rebuilt; their screens bring their own checks.
 */
test.skip(() => test.info().project.name !== 'desktop', 'a11y runs on the desktop project');

const seed = (page: Page, state: Record<string, unknown>) => page.addInitScript((s) => {
  localStorage.setItem('poiana.settings.v1', JSON.stringify({ state: { classroomPromptSeen: true, ...s }, version: 1 }));
}, state);

const SCREENS: Array<[string, string, (p: Page) => Promise<void>]> = [
  ['welcome', '/', (p) => expect(p.getByRole('heading', { level: 1 })).toBeVisible()],
  ['games', '/jocuri', (p) => expect(p.getByRole('heading', { name: 'Jocuri' })).toBeVisible()],
  ['snake', '/jocuri/sarpele/', (p) => expect(p.getByRole('heading', { name: 'Șarpele', level: 1 })).toBeVisible()],
  ['highway', '/jocuri/autostrada/', (p) => expect(p.getByRole('heading', { name: 'Autostrada', level: 1 })).toBeVisible()],
  ['rocket', '/jocuri/racheta/', (p) => expect(p.getByRole('heading', { name: 'Racheta', level: 1 })).toBeVisible()],
  ['hills', '/jocuri/dealuri/', (p) => expect(p.getByRole('heading', { name: 'Dealuri', level: 1 })).toBeVisible()],
  ['jet car', '/jocuri/bolidul/', (p) => expect(p.getByRole('heading', { name: 'Bolidul', level: 1 })).toBeVisible()],
  ['little cloud', '/jocuri/norisor/', (p) => expect(p.getByRole('heading', { name: 'Norișor', level: 1 })).toBeVisible()],
  ['pairs', '/jocuri/perechile/', (p) => expect(p.getByRole('heading', { name: 'Perechile', level: 1 })).toBeVisible()],
  ['the dash', '/jocuri/goana/', (p) => expect(p.getByRole('heading', { name: 'Goana', level: 1 })).toBeVisible()],
  ['patches', '/jocuri/peticele/', (p) => expect(p.getByRole('heading', { name: 'Peticele', level: 1 })).toBeVisible()],
  ['the baskets', '/jocuri/cosurile/', (p) => expect(p.getByRole('heading', { name: 'Coșurile', level: 1 })).toBeVisible()],
  ['the wall', '/jocuri/zidul/', (p) => expect(p.getByRole('heading', { name: 'Zidul', level: 1 })).toBeVisible()],
  ['the moles', '/jocuri/cartitele/', (p) => expect(p.getByRole('heading', { name: 'Cârtițele', level: 1 })).toBeVisible()],
  ['the harvest', '/jocuri/culesul/', (p) => expect(p.getByRole('heading', { name: 'Culesul', level: 1 })).toBeVisible()],
  ['the orchard', '/jocuri/livada/', (p) => expect(p.getByRole('heading', { name: 'Livada', level: 1 })).toBeVisible()],
  ['the tower', '/jocuri/turnul/', (p) => expect(p.getByRole('heading', { name: 'Turnul', level: 1 })).toBeVisible()],
  ['bubbles', '/jocuri/bulele/', (p) => expect(p.getByRole('heading', { name: 'Bulele', level: 1 })).toBeVisible()],
  ['bath time', '/jocuri/baia/', (p) => expect(p.getByRole('heading', { name: 'Baia', level: 1 })).toBeVisible()],
  ['the pantry', '/jocuri/camara/', (p) => expect(p.getByRole('heading', { name: 'Cămara', level: 1 })).toBeVisible()],
  ['bright sparks', '/jocuri/istetii/', (p) => expect(p.getByRole('heading', { name: 'Isteții', level: 1 })).toBeVisible()],
  ['sky guardians', '/jocuri/paznicii/', (p) => expect(p.getByRole('heading', { name: 'Paznicii Cerului', level: 1 })).toBeVisible()],
  ['the tournament', '/jocuri/turnirul/', (p) => expect(p.getByRole('heading', { name: 'Turnirul', level: 1 })).toBeVisible()],
  ['splash trail', '/jocuri/stropii/', (p) => expect(p.getByRole('heading', { name: 'Poteca Stropilor', level: 1 })).toBeVisible()],
  ['heroes of the meadow', '/jocuri/eroii/', (p) => expect(p.getByRole('heading', { name: 'Eroii Poienii', level: 1 })).toBeVisible()],
  ['how many', '/jocuri/catesunt/', (p) => expect(p.getByRole('heading', { name: 'Câte sunt?', level: 1 })).toBeVisible()],
  ['snap', '/jocuri/trosc/', (p) => expect(p.getByRole('heading', { name: 'Trosc!', level: 1 })).toBeVisible()],
  ['words', '/jocuri/cuvintel/', (p) => expect(p.getByRole('heading', { name: 'Cuvințel', level: 1 })).toBeVisible()],
  ['bits and pieces', '/jocuri/bucatele/', (p) => expect(p.getByRole('heading', { name: 'Bucățele', level: 1 })).toBeVisible()],
  ['league', '/jocuri/clasament/', (p) => expect(p.getByRole('heading', { name: /^Liga /, level: 1 })).toBeVisible()],
  ['two players', '/jocuri/in-doi/', (p) => expect(p.getByRole('heading', { name: 'În doi', level: 1 })).toBeVisible()],
  ['two players, who plays', '/joaca/sarpele/in-doi', (p) => expect(p.getByRole('heading', { name: 'Cine joacă?', level: 1 })).toBeVisible()],
  ['quests', '/jocuri/misiuni/', (p) => expect(p.getByRole('heading', { name: 'Albumul Poienii' })).toBeVisible()],
  ['who plays', '/cine/', (p) => expect(p.getByRole('heading', { name: 'Cine se joacă?', level: 1 })).toBeVisible()],
  ['the gate', '/cont/', (p) => expect(p.getByRole('heading', { name: 'Pentru adulți', level: 1 })).toBeVisible()],
  ['the child’s own page before they make a character', '/jocuri/profil/', (p) => expect(p.locator('[data-standin] [data-poke] svg')).toBeVisible()],
  ['the child’s own page', '/jocuri/profil/', async (p) => {
    await p.getByRole('button', { name: 'Fă-ți personajul' }).click();
    await expect(p.locator('[data-stage] svg [data-piece="eyes"]').first()).toBeVisible();
  }],
  ['not found', '/nu-exista', (p) => expect(p.getByText('Pagina aceasta nu există.')).toBeVisible()],
  ['settings with diagnostics', '/jocuri?diag=1', (p) => expect(p.getByTestId('diagnostics')).toBeVisible()],
];

for (const theme of ['light', 'dark', 'contrast'] as const) {
  for (const [name, url, ready] of SCREENS) {
    test(`axe: ${name} (${theme})`, async ({ page }) => {
      await returningVisit(page);
      await playedBefore(page);
      await seed(page, { theme, welcomed: url !== '/' });
      await page.goto(url);
      await ready(page);
      await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
      expect(await axe(page)).toEqual([]);
    });
  }
}

// before the first run the page is a column of its own shape, with nothing beside it
for (const theme of ['light', 'dark', 'contrast'] as const) {
  test(`axe: games, the first day (${theme})`, async ({ page }) => {
    await returningVisit(page);
    await seed(page, { theme, welcomed: true });
    await page.goto('/jocuri');
    await expect(page.getByRole('heading', { name: 'Bun venit! Hai să ne jucăm!' })).toBeVisible();
    await expect(page.getByRole('complementary')).toHaveCount(0);
    expect(await axe(page)).toEqual([]);
  });
}

// The first visit's „ready offline” notice, scanned once it has slid in (a returning visit never shows it, above). The
// pointer rests on it, so its five seconds wait (sonner pauses while hovered) and it cannot start to leave mid-scan.
for (const theme of ['light', 'dark', 'contrast'] as const) {
  test(`axe: offline notice (${theme})`, async ({ page }) => {
    await playedBefore(page);
    await seed(page, { theme, welcomed: true });
    await page.goto('/jocuri');
    await expect(page.getByTestId('offline-badge')).toHaveAttribute('data-state', 'ready', { timeout: 60_000 });
    const notice = page.getByTestId('toast');
    await expect(notice).toContainText('fără internet');
    await notice.hover({ position: { x: 24, y: 24 } });
    await expect(page.locator('[data-sonner-toast]')).toHaveAttribute('data-mounted', 'true');
    expect(await axe(page)).toEqual([]);
    await expect(notice).toBeVisible();
  });
}
