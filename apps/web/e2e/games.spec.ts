import { test, expect, type Page } from '@playwright/test';
import { seriousViolations as axe } from './support/axe';
import { playedBefore, returningVisit, threeGamesBegun } from './support/visit';

// The games hub and Snake's page (D-128). Kept seen, so the classroom-mode offer never covers the page; a returning
// visit, so the first visit's offline notice never slides in during a scan.
test.beforeEach(async ({ page }) => {
  await returningVisit(page);
  await page.addInitScript(() => {
    if (!localStorage.getItem('poiana.settings.v1')) localStorage.setItem('poiana.settings.v1', JSON.stringify({ state: { classroomPromptSeen: true }, version: 1 }));
  });
});

test('the hub shows Snake as a card that opens its page, with the progress and the path', async ({ page }) => {
  // (on the very first days the first card's own game is not in the list again)
  await threeGamesBegun(page);
  await page.goto('/jocuri/');
  const list = page.getByRole('list', { name: 'Toate jocurile' });
  await expect(list.getByRole('heading', { name: 'Șarpele' })).toBeVisible();
  await expect(list.getByRole('heading', { name: 'Autostrada' })).toBeVisible();
  await expect(list.getByRole('heading', { name: 'Racheta' })).toBeVisible();
  await expect(list.getByRole('heading', { name: 'Dealuri' })).toBeVisible();
  await expect(list.getByText('Mai multe, în curând')).toBeVisible();
  await list.getByRole('link', { name: 'Începe Șarpele' }).click();
  await expect(page).toHaveURL(/\/jocuri\/sarpele\/?$/);
  await expect(page.getByRole('heading', { name: 'Șarpele', level: 1 })).toBeVisible();
  await expect(page.getByText('0/24')).toBeVisible();
  // one header over the levels, pinned while they scroll; each unit named between the levels
  await expect(page.locator('[data-slot="unit-banner"]').locator('..')).toHaveCSS('position', 'sticky');
  await expect(page.locator('[data-slot="unit-divider"]')).toHaveCount(3);
  // the header's „Ghid” lists the unit's levels
  await page.getByRole('button', { name: 'Ghid' }).click();
  const guide = page.getByRole('dialog', { name: 'Primii pași' });
  await expect(guide.getByText('Nivelurile unității')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(guide).toBeHidden();
  expect(await axe(page)).toEqual([]);
  await page.getByRole('link', { name: 'Toate jocurile' }).click();
  await expect(page.getByRole('heading', { name: 'Jocuri', exact: true })).toBeVisible();
});

// How many games the hub lists, how many of them are for ages 3–6, and how many of those are logic games or maths
// games: the numbers the filters' test reads. Counted as the hub words them (`roCount`: „20 de jocuri” from twenty on).
const ALL_GAMES = 27;
const YOUNG_GAMES = 18;
const YOUNG_LOGIC_GAMES = 13;
const YOUNG_MATH_GAMES = 1;
// counted: baia
// counted: camara
// counted: istetii
// counted: paznicii
// counted: turnirul
// counted: stropii
// counted: eroii
// counted: catesunt
// counted: bucatele
// counted: trosc
// counted: cuvintel
const games = (n: number) => (n === 1 ? '1 joc' : n === 0 || (n % 100 >= 1 && n % 100 <= 19) ? `${n} jocuri` : `${n} de jocuri`);

test('the filters narrow the games, live in the address, and an empty choice offers to clear them; favourites and the order', async ({ page }) => {
  await threeGamesBegun(page);
  await page.goto('/jocuri/');
  const list = page.getByRole('list', { name: 'Toate jocurile' });
  // one row (D-168): the favourites key, the order and „Filtre”; the drawer holds the ages, the progress, the domain and the way to play
  await expect(page.getByText(games(ALL_GAMES), { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Filtre', exact: true }).click();
  const drawer = page.getByRole('dialog', { name: 'Filtre' });
  const ages = drawer.getByRole('group', { name: 'Vârstă' });
  await ages.getByRole('checkbox', { name: '3–6 ani' }).click();
  await expect(page).toHaveURL(/varsta=3-6/);
  // the bear's game is for the older children: not among these; the drawer's key says how many games are left
  await expect(list.getByRole('heading', { name: 'Bolidul' })).toHaveCount(0);
  await expect(drawer.getByRole('button', { name: `Arată ${games(YOUNG_GAMES)}` })).toBeVisible();
  // several ages at once: both bands bring every game back
  await ages.getByRole('checkbox', { name: '7–10 ani' }).click();
  await expect(page).toHaveURL(/varsta=3-6(,|%2C)7-10/);
  await expect(drawer.getByRole('button', { name: `Arată ${games(ALL_GAMES)}` })).toBeVisible();
  await ages.getByRole('checkbox', { name: '7–10 ani' }).click();
  await drawer.getByRole('group', { name: 'Progres' }).getByRole('checkbox', { name: 'Neîncepute' }).click();
  await expect(page).toHaveURL(/stare=neinceput/);
  await expect(drawer.getByRole('button', { name: `Arată ${games(YOUNG_GAMES)}` })).toBeVisible();
  const domain = drawer.getByRole('group', { name: 'Domeniu' });
  await domain.getByRole('checkbox', { name: 'Matematică' }).click();
  await expect(page).toHaveURL(/domeniu=matematica/);
  await expect(drawer.getByRole('button', { name: `Arată ${games(YOUNG_MATH_GAMES)}` })).toBeVisible();
  // several of one group at once: maths or logic brings the logic games back
  await domain.getByRole('checkbox', { name: 'Logică' }).click();
  await expect(page).toHaveURL(/domeniu=logica(,|%2C)matematica/);
  await expect(drawer.getByRole('button', { name: `Arată ${games(YOUNG_LOGIC_GAMES + YOUNG_MATH_GAMES)}` })).toBeVisible();
  await domain.getByRole('checkbox', { name: 'Logică' }).click();
  // the young ones' maths games have levels only: with the endless way to play nothing is left, and the hub offers to clear the filters
  await drawer.getByRole('group', { name: 'Mod de joc' }).getByRole('checkbox', { name: 'Fără sfârșit' }).click();
  await expect(drawer.getByRole('button', { name: 'Arată 0 jocuri' })).toBeVisible();
  expect(await axe(page)).toEqual([]);
  await drawer.getByRole('button', { name: 'Arată 0 jocuri' }).click();
  await expect(drawer).toBeHidden();
  // the badge counts every filter on (the age, the progress, the domain, the way to play); the row says how many games are left
  await expect(page.getByRole('button', { name: 'Filtre 4' })).toBeVisible();
  await expect(page.getByText(`0 din ${games(ALL_GAMES)}`)).toBeVisible();
  await expect(list.getByRole('heading', { name: 'Niciun joc nu se potrivește' })).toBeVisible();
  expect(await axe(page)).toEqual([]);
  await list.getByRole('button', { name: 'Șterge filtrele' }).click();
  await expect(page).toHaveURL(/\/jocuri\/$/);
  await expect(list.getByRole('heading', { name: 'Șarpele' })).toBeVisible();
  // „Șterge tot” in the drawer clears its filters too; a link from before D-168, with one age, still reads
  await page.goto('/jocuri/?varsta=3-6');
  await expect(page.getByText(`${YOUNG_GAMES} din ${games(ALL_GAMES)}`)).toBeVisible();
  await expect(list.getByRole('heading', { name: 'Bolidul' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Filtre 1' }).click();
  await expect(drawer.getByRole('group', { name: 'Vârstă' }).getByRole('checkbox', { name: '3–6 ani' })).toBeChecked();
  await drawer.getByRole('button', { name: 'Șterge tot' }).click();
  await expect(page).toHaveURL(/\/jocuri\/$/);
  await page.keyboard.press('Escape');
  await expect(drawer).toBeHidden();

  // the favourites (D-168): none yet, so the favourites key shows an empty list with the way back
  const favouritesKey = page.getByRole('button', { name: 'Doar jocurile favorite' });
  await favouritesKey.click();
  await expect(page).toHaveURL(/favorite=1/);
  await expect(list.getByRole('heading', { name: 'Încă nu ai jocuri favorite' })).toBeVisible();
  await list.getByRole('button', { name: 'Arată toate jocurile' }).click();
  await expect(page).toHaveURL(/\/jocuri\/$/);
  // a card's heart is a toggle; with the favourites key on only that game is left
  const heart = list.getByRole('button', { name: 'Favorit: Racheta' });
  await heart.click();
  await expect(heart).toHaveAttribute('aria-pressed', 'true');
  await favouritesKey.click();
  await expect(list.getByRole('heading', { name: 'Racheta' })).toBeVisible();
  await expect(list.getByRole('heading', { name: 'Șarpele' })).toHaveCount(0);
  expect(await axe(page)).toEqual([]);
  await favouritesKey.click();

  // the order: by progress unless another is picked; the pick lives in the address and is remembered on the device
  await page.getByRole('button', { name: 'Ordine: Progres' }).click();
  const order = page.getByRole('dialog', { name: 'Ordinea jocurilor' });
  expect(await axe(page)).toEqual([]);
  await order.getByRole('radio', { name: 'Alfabetic' }).click();
  await expect(order).toBeHidden();
  await expect(page).toHaveURL(/ordine=alfabetic/);
  await expect(list.getByRole('heading', { level: 2 }).first()).toHaveText('Autostrada');
  await page.goto('/jocuri/');
  await expect(page.getByRole('button', { name: 'Ordine: A–Z' })).toBeVisible();
  await expect(list.getByRole('heading', { level: 2 }).first()).toHaveText('Autostrada');
});

test('the bar’s search opens the palette on every page, finds a game without its diacritics and goes to it', async ({ page }) => {
  await page.goto('/jocuri/');
  await page.getByRole('button', { name: 'Caută' }).click();
  const palette = page.getByRole('dialog', { name: 'Caută și mergi' });
  await expect(palette).toBeVisible();
  await palette.getByRole('combobox').fill('sarpe');
  await expect(palette.getByRole('option').first()).toHaveAccessibleName(/Șarpele/);
  expect(await axe(page)).toEqual([]);
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/jocuri\/sarpele\/$/);
  // ⌘K / Ctrl K opens it too, and again closes it
  await page.keyboard.press('ControlOrMeta+k');
  await expect(palette).toBeVisible();
  await page.keyboard.press('ControlOrMeta+k');
  await expect(palette).toBeHidden();
  // never over a game being played: the shortcut does nothing there
  await page.goto('/joaca/sarpele/nivel/u1-1');
  await expect(page.locator('main, [data-testid], canvas').first()).toBeVisible();
  await page.waitForTimeout(500);
  await page.keyboard.press('ControlOrMeta+k');
  await page.waitForTimeout(500);
  await expect(page.getByRole('dialog', { name: 'Caută și mergi' })).toHaveCount(0);
});

test('the tabs in the bar lead to the league and to the quests, each a page of its own', async ({ page }) => {
  await playedBefore(page);
  await page.goto('/jocuri/');
  const sections = page.getByRole('navigation', { name: 'Principal' });
  await expect(sections.getByRole('link', { name: 'Jocuri' })).toHaveAttribute('aria-current', 'page');
  await sections.getByRole('link', { name: 'Clasament' }).click();
  await expect(page).toHaveURL(/\/jocuri\/clasament\/?$/);
  await expect(page.getByRole('heading', { name: /^Liga /, level: 1 })).toBeVisible();
  await expect(page.locator('[data-slot="league-table"]')).toBeVisible();
  await expect(sections.getByRole('link', { name: 'Clasament' })).toHaveAttribute('aria-current', 'page');
  await sections.getByRole('link', { name: 'Misiuni' }).click();
  await expect(page).toHaveURL(/\/jocuri\/misiuni\/?$/);
  await expect(page.getByRole('heading', { name: 'Misiuni', level: 1 })).toBeVisible();
  // what is already won has its own home, one key away
  await expect(page.getByRole('heading', { name: 'Medaliile tale', level: 2 })).toHaveCount(0);
  await page.getByRole('link', { name: 'Medaliile și colecția ta' }).click();
  await expect(page).toHaveURL(/\/jocuri\/profil\/#medalii$/);
  await expect(page.getByRole('heading', { name: 'Medaliile tale', level: 2 })).toBeFocused();
  await expect(page.locator('[data-shelf] [data-medal-place]')).toHaveCount(36);
});

test('the album: a place says what it asks and leads to the run; the game’s page has its four, and the way back to the album', async ({ page }) => {
  await returningVisit(page);
  // (a game's own page shows its stickers once it has been played)
  await page.addInitScript(() => {
    if (localStorage.getItem('poiana.gamification.v1')) return;
    const data = { stats: { bestLength: 5, bestCombo: 0, foodTotal: 3, powerUpsTotal: 0, playMs: 30_000, runs: 1, wins: 1 }, games: { sarpele: { levels: { 'u1-1': { stars: 2, bestScore: 9, completed: true, plays: 1 } }, endlessBest: {} } } };
    localStorage.setItem('poiana.gamification.v1', JSON.stringify({ state: { data }, version: 2 }));
  });
  await page.goto('/jocuri/misiuni/#album');
  const album = page.locator('[data-album]');
  await expect(album.getByRole('heading', { name: 'Albumul Poienii' })).toBeFocused();
  await album.getByRole('radio', { name: /^Racheta/ }).click();
  await album.getByRole('button', { name: /^Loc gol: Cometa/ }).click();
  await expect(album.getByText('Joacă fără sfârșit în ritmul turbo și fă 2.000 de puncte.')).toBeVisible();
  await expect(album.getByRole('link', { name: 'Hai să-l iei' })).toHaveAttribute('href', /\/joaca\/racheta\/fara-sfarsit\/turbo/);
  await page.goto('/jocuri/sarpele/');
  const card = page.locator('[data-stickers]');
  await expect(card.getByRole('button', { name: /^Loc gol/ })).toHaveCount(4);
  await card.getByRole('link', { name: 'Vezi albumul' }).click();
  await expect(page.locator('[data-album]').getByRole('heading', { name: 'Albumul Poienii' })).toBeInViewport();
});

test('no league has a way down: from Silver up too only the zone that moves up is marked', async ({ page }) => {
  await page.goto('/jocuri/clasament/');
  await expect(page.getByRole('heading', { name: 'Liga de Bronz', level: 1 })).toBeVisible();
  await expect(page.getByText(/coboar/i)).toHaveCount(0);
  await page.evaluate(() => {
    const key = 'poiana.gamification.v1';
    const saved = JSON.parse(localStorage.getItem(key)!);
    saved.state.data.league.tier = 1;
    localStorage.setItem(key, JSON.stringify(saved));
  });
  await page.reload();
  await expect(page.getByRole('heading', { name: /^Liga (de )?Argint/, level: 1 })).toBeVisible();
  await expect(page.getByText('Urcă în liga următoare', { exact: true })).toBeVisible();
  await expect(page.locator('[data-slot="league-table"] li')).toHaveCount(16); // 15 places and one mark
  await expect(page.getByText(/coboar/i)).toHaveCount(0);
});

test('a claimed quest chest opens a dialog that says what it held', async ({ page }) => {
  await page.goto('/jocuri/');
  await expect(page.getByRole('heading', { name: 'Jocuri', exact: true })).toBeVisible();
  // finish today's quests on this device's record, as games would (the day's three are drawn from the pool, so all of it)
  await page.evaluate(() => {
    const key = 'poiana.gamification.v1';
    const saved = JSON.parse(localStorage.getItem(key)!);
    for (const id of ['xp-30', 'xp-50', 'xp-80', 'perfect-2', 'wins-3', 'food-50', 'food-100', 'powerups-3', 'play-10', 'combo-5', 'length-25']) {
      saved.state.data.quests.progress[id] = 1e9;
    }
    saved.state.data.stats.runs = 3;   // (before the first run the hub has no quests beside it)
    localStorage.setItem(key, JSON.stringify(saved));
  });
  await page.reload();
  const claim = page.getByRole('button', { name: 'Ia cufărul' }).first();
  await claim.click();
  const dialog = page.getByRole('dialog', { name: 'Cufărul s-a deschis!' });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByText(/Ai primit \d+ (de )?pietre prețioase\./)).toBeVisible();
  await dialog.getByRole('button', { name: 'Continuă' }).click();
  await expect(dialog).toBeHidden();
  await expect(page.getByText('Primit').first()).toBeVisible();
});

/** Moves inside the app without a reload (as a child's taps do), so the page keeps what it last showed. */
const goInApp = (page: Page, to: string) =>
  page.evaluate((url) => { history.pushState({}, '', url); dispatchEvent(new PopStateEvent('popstate')); }, to);

test('the Highway opens from the hub, shows its roads and endless, and the bot drives its first road to the end', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'the bot drives a whole road (~25 s): once is enough');
  test.setTimeout(150_000);
  await page.goto('/jocuri/');
  await page.getByRole('list', { name: 'Toate jocurile' }).getByRole('link', { name: 'Începe Autostrada' }).click();
  await expect(page).toHaveURL(/\/jocuri\/autostrada\/?$/);
  await expect(page.getByRole('heading', { name: 'Autostrada', level: 1 })).toBeVisible();
  await expect(page.getByText('0/24')).toBeVisible();
  await expect(page.locator('[data-slot="unit-divider"]')).toHaveCount(3);
  expect(await axe(page)).toEqual([]);
  // the search finds it without its game's own name
  await page.getByRole('button', { name: 'Caută' }).click();
  const palette = page.getByRole('dialog', { name: 'Caută și mergi' });
  await palette.getByRole('combobox').fill('masina');
  await expect(palette.getByRole('option').first()).toHaveAccessibleName(/Autostrada/);
  await page.keyboard.press('Escape');
  // the play screen: the start panel with the road's goal, then the bot at the wheel
  await goInApp(page, '/joaca/autostrada/nivel/u1-1?bot=1');
  const intro = page.getByRole('dialog', { name: 'Pornim!' });
  await expect(intro.getByText('Condu 120 de metri, până la linia de sosire.')).toBeVisible();
  expect(await axe(page)).toEqual([]);
  await page.getByRole('button', { name: 'Cum se joacă' }).click(); // (the whole card too)
  expect(await axe(page)).toEqual([]);
  await intro.getByRole('button', { name: 'Start', exact: true }).click();
  await expect(page.getByRole('img', { name: /^Drumul\. Mașina este pe banda \d din 3\./ })).toBeVisible();
  await expect(page.getByText('Nivel terminat', { exact: false }).first()).toBeVisible({ timeout: 120_000 });
  // the result too, with its reward chips: their labels are dark on the light pills and white on the dark ones (D-204)
  expect(await axe(page)).toEqual([]);
  await goInApp(page, '/jocuri/autostrada/');
  await expect(page.locator('[data-path-id=u1-1] [data-slot=path-node]')).toHaveAttribute('data-node-state', /completed|perfect/);
  // Snake's own path is untouched: each game keeps its own progress
  await goInApp(page, '/jocuri/sarpele/');
  await expect(page.getByText('0/24')).toBeVisible();
});

test('the Rocket opens from the hub, shows its flights and endless, and the autopilot flies its first one to the pad', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'the autopilot flies a whole level (~20 s): once is enough');
  test.setTimeout(150_000);
  await page.goto('/jocuri/');
  await page.getByRole('list', { name: 'Toate jocurile' }).getByRole('link', { name: 'Începe Racheta' }).click();
  await expect(page).toHaveURL(/\/jocuri\/racheta\/?$/);
  await expect(page.getByRole('heading', { name: 'Racheta', level: 1 })).toBeVisible();
  await expect(page.getByText('0/24')).toBeVisible();
  await expect(page.locator('[data-slot="unit-divider"]')).toHaveCount(3);
  expect(await axe(page)).toEqual([]);
  // the search finds it without its game's own name
  await page.getByRole('button', { name: 'Caută' }).click();
  const palette = page.getByRole('dialog', { name: 'Caută și mergi' });
  await palette.getByRole('combobox').fill('licurici');
  await expect(palette.getByRole('option').first()).toHaveAccessibleName(/Racheta/);
  await page.keyboard.press('Escape');
  // the play screen: the start panel with the flight's goal, then the autopilot at the thrusters
  await goInApp(page, '/joaca/racheta/nivel/u1-1?bot=1');
  const intro = page.getByRole('dialog', { name: 'Decolarea' });
  await expect(intro.getByText('Zboară 39 de metri și aterizează pe platformă.')).toBeVisible();
  expect(await axe(page)).toEqual([]);
  await page.getByRole('button', { name: 'Cum se joacă' }).click(); // (the whole card too)
  expect(await axe(page)).toEqual([]);
  await intro.getByRole('button', { name: 'Start', exact: true }).click();
  await expect(page.getByRole('img', { name: /^Cerul\. Racheta a zburat \d+ (de )?metr[iu]\./ })).toBeVisible();
  await expect(page.getByText('Nivel terminat', { exact: false }).first()).toBeVisible({ timeout: 120_000 });
  expect(await axe(page)).toEqual([]);
  await goInApp(page, '/jocuri/racheta/');
  await expect(page.locator('[data-path-id=u1-1] [data-slot=path-node]')).toHaveAttribute('data-node-state', /completed|perfect/);
  // the other games' paths are untouched: each game keeps its own progress
  await goInApp(page, '/jocuri/autostrada/');
  await expect(page.getByText('0/24')).toBeVisible();
});

test('the Hills open from the hub, show their drives and endless, and the autopilot drives the first one to the finish', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'the autopilot drives a whole level (~20 s): once is enough');
  test.setTimeout(150_000);
  await page.goto('/jocuri/');
  await page.getByRole('list', { name: 'Toate jocurile' }).getByRole('link', { name: 'Începe Dealuri' }).click();
  await expect(page).toHaveURL(/\/jocuri\/dealuri\/?$/);
  await expect(page.getByRole('heading', { name: 'Dealuri', level: 1 })).toBeVisible();
  await expect(page.getByText('0/24')).toBeVisible();
  await expect(page.locator('[data-slot="unit-divider"]')).toHaveCount(3);
  expect(await axe(page)).toEqual([]);
  // the search finds it without its game's own name
  await page.getByRole('button', { name: 'Caută' }).click();
  const palette = page.getByRole('dialog', { name: 'Caută și mergi' });
  await palette.getByRole('combobox').fill('ghinde');
  await expect(palette.getByRole('option').first()).toHaveAccessibleName(/Dealuri/);
  await page.keyboard.press('Escape');
  // the play screen: the start panel with the drive's goal, then the autopilot at the pedals
  await goInApp(page, '/joaca/dealuri/nivel/u1-1?bot=1');
  const intro = page.getByRole('dialog', { name: 'Primul drum' });
  await expect(intro.getByText('Condu 100 de metri până la sosire.')).toBeVisible();
  expect(await axe(page)).toEqual([]);
  await page.getByRole('button', { name: 'Cum se joacă' }).click(); // (the whole card too)
  expect(await axe(page)).toEqual([]);
  await intro.getByRole('button', { name: 'Start', exact: true }).click();
  await expect(page.getByRole('img', { name: /^Dealurile\. Mașina a mers \d+ (de )?metr[iu]\./ })).toBeVisible();
  await expect(page.getByText('Nivel terminat', { exact: false }).first()).toBeVisible({ timeout: 120_000 });
  expect(await axe(page)).toEqual([]);
  await goInApp(page, '/jocuri/dealuri/');
  await expect(page.locator('[data-path-id=u1-1] [data-slot=path-node]')).toHaveAttribute('data-node-state', /completed|perfect/);
  // the other games' paths are untouched: each game keeps its own progress
  await goInApp(page, '/jocuri/racheta/');
  await expect(page.getByText('0/24')).toBeVisible();
});

test('a level won on the play screen pops its sign in the middle of the screen when the path comes back', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'the bot plays a whole level (~30 s): once is enough');
  test.setTimeout(150_000);
  await page.goto('/jocuri/sarpele/');
  await expect(page.locator('[data-slot=path-node]').first()).toBeVisible();
  // the play screen, the bot steering (`?bot=1`, a dev-tools build: the end-to-end build is one)
  await goInApp(page, '/joaca/sarpele/nivel/u1-1?bot=1');
  await page.getByRole('button', { name: 'Start', exact: true }).click();
  await expect(page.getByText('Nivel terminat', { exact: false }).first()).toBeVisible({ timeout: 120_000 });
  // the card tells the XP the counter takes, the first win's extra with it (it said „+25” and the counter rose by 40)
  const total = await page.evaluate(() => JSON.parse(localStorage.getItem('poiana.gamification.v1')!).state.data.xp.total as number);
  await expect(page.locator('[data-game] [role=dialog]')).toContainText(`+${total}`);
  // (the page itself keeps the sign's smallest size, frame by frame: on a busy machine a question asked from here came
  // after the spring had ended)
  await page.evaluate(() => {
    const seen = window as unknown as { smallest: number }; seen.smallest = 9;
    const look = () => {
      const sign = document.querySelector('[data-path-id=u1-1] [data-slot=path-node] > span.grid');
      if (sign) seen.smallest = Math.min(seen.smallest, new DOMMatrix(getComputedStyle(sign).transform).a);
      requestAnimationFrame(look);
    };
    look();
  });
  await goInApp(page, '/jocuri/sarpele/');
  const done = page.locator('[data-path-id=u1-1] [data-slot=path-node]');
  await expect(done).toHaveAttribute('data-node-state', /completed|perfect/);
  // its sign starts small, then springs to size
  const scale = () => done.locator(':scope > span.grid').evaluate((el) => new DOMMatrix(getComputedStyle(el).transform).a);
  await expect.poll(() => page.evaluate(() => (window as unknown as { smallest: number }).smallest)).toBeLessThan(0.5);
  await expect.poll(scale, { timeout: 3000 }).toBeGreaterThan(0.98);
  // and it was brought to the middle of the screen to be seen
  const box = await done.boundingBox();
  expect(box!.y).toBeGreaterThan(100);
  expect(box!.y + box!.height).toBeLessThan(700);
});

test('the Jet Car opens from the hub, shows its roads and endless, and the autopilot drives the first one to the finish', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'the autopilot drives a whole level (~25 s): once is enough');
  test.setTimeout(150_000);
  await page.goto('/jocuri/');
  await page.getByRole('list', { name: 'Toate jocurile' }).getByRole('link', { name: 'Începe Bolidul' }).click();
  await expect(page).toHaveURL(/\/jocuri\/bolidul\/?$/);
  await expect(page.getByRole('heading', { name: 'Bolidul', level: 1 })).toBeVisible();
  await expect(page.getByText('0/24')).toBeVisible();
  await expect(page.locator('[data-slot="unit-divider"]')).toHaveCount(3);
  expect(await axe(page)).toEqual([]);
  // the search finds it without its game's own name
  await page.getByRole('button', { name: 'Caută' }).click();
  const palette = page.getByRole('dialog', { name: 'Caută și mergi' });
  await palette.getByRole('combobox').fill('capsuni');
  await expect(palette.getByRole('option').first()).toHaveAccessibleName(/Bolidul/);
  await page.keyboard.press('Escape');
  // the play screen: the start panel with the road's goal, then the autopilot at the thrusters
  await goInApp(page, '/joaca/bolidul/nivel/u1-1?bot=1');
  const intro = page.getByRole('dialog', { name: 'Pornește motoarele' });
  await expect(intro.getByText('Condu 100 de metri, până la linia de sosire.')).toBeVisible();
  expect(await axe(page)).toEqual([]);
  await page.getByRole('button', { name: 'Cum se joacă' }).click(); // (the whole card too)
  expect(await axe(page)).toEqual([]);
  await intro.getByRole('button', { name: 'Start', exact: true }).click();
  await expect(page.getByRole('img', { name: /^Drumul\. Mașina este (în stânga|la mijlocul|în dreapta)/ })).toBeVisible();
  await expect(page.getByText('Nivel terminat', { exact: false }).first()).toBeVisible({ timeout: 120_000 });
  expect(await axe(page)).toEqual([]);
  await goInApp(page, '/jocuri/bolidul/');
  await expect(page.locator('[data-path-id=u1-1] [data-slot=path-node]')).toHaveAttribute('data-node-state', /completed|perfect/);
  // the other games' paths are untouched: each game keeps its own progress
  await goInApp(page, '/jocuri/dealuri/');
  await expect(page.getByText('0/24')).toBeVisible();
});

test('the Little Cloud opens from the hub, shows its skies and endless, and the autopilot flies the first one to the finish', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'the autopilot flies a whole level (~22 s): once is enough');
  test.setTimeout(150_000);
  await page.goto('/jocuri/');
  await page.getByRole('list', { name: 'Toate jocurile' }).getByRole('link', { name: 'Începe Norișor' }).click();
  await expect(page).toHaveURL(/\/jocuri\/norisor\/?$/);
  await expect(page.getByRole('heading', { name: 'Norișor', level: 1 })).toBeVisible();
  await expect(page.getByText('0/24')).toBeVisible();
  await expect(page.locator('[data-slot="unit-divider"]')).toHaveCount(3);
  expect(await axe(page)).toEqual([]);
  // the search finds it without its game's own name
  await page.getByRole('button', { name: 'Caută' }).click();
  const palette = page.getByRole('dialog', { name: 'Caută și mergi' });
  await palette.getByRole('combobox').fill('ploaie');
  await expect(palette.getByRole('option').first()).toHaveAccessibleName(/Norișor/);
  await page.keyboard.press('Escape');
  // the play screen: the start panel with the sky's goal, then the autopilot puffing
  await goInApp(page, '/joaca/norisor/nivel/u1-1?bot=1');
  const intro = page.getByRole('dialog', { name: 'Primul zbor' });
  await expect(intro.getByText('Zboară 60 de metri, până la linia de sosire.')).toBeVisible();
  expect(await axe(page)).toEqual([]);
  await page.getByRole('button', { name: 'Cum se joacă' }).click(); // (the whole card too)
  expect(await axe(page)).toEqual([]);
  await intro.getByRole('button', { name: 'Start', exact: true }).click();
  await expect(page.getByRole('img', { name: /^Cerul\. Nori este (sus|la mijlocul cerului|jos)/ })).toBeVisible();
  await expect(page.getByText('Nivel terminat', { exact: false }).first()).toBeVisible({ timeout: 120_000 });
  expect(await axe(page)).toEqual([]);
  await goInApp(page, '/jocuri/norisor/');
  await expect(page.locator('[data-path-id=u1-1] [data-slot=path-node]')).toHaveAttribute('data-node-state', /completed|perfect/);
  await goInApp(page, '/jocuri/bolidul/');
  await expect(page.getByText('0/24')).toBeVisible();
});

// The games from D-163 on: each opens from the hub, shows its path, and its autopilot finishes the first level. A game
// made of levels only (D-193) says how many levels and units it has, and shows no endless card.
interface BotGame { slug: string; title: string; levels?: number; units?: number; endless?: boolean }
const BOT_GAMES: BotGame[] = [
  { slug: 'perechile', title: 'Perechile' },
  { slug: 'peticele', title: 'Peticele' },
  { slug: 'cosurile', title: 'Coșurile' },
  { slug: 'goana', title: 'Goana' },
  { slug: 'trosc', title: 'Trosc!', levels: 64, units: 8 },
  { slug: 'cuvintel', title: 'Cuvințel', levels: 64, units: 8 },
  { slug: 'bucatele', title: 'Bucățele', levels: 64, units: 8, endless: false },
  { slug: 'catesunt', title: 'Câte sunt?', levels: 64, units: 8, endless: false },
  { slug: 'eroii', title: 'Eroii Poienii', levels: 96, units: 12 },
  { slug: 'stropii', title: 'Poteca Stropilor', levels: 80, units: 10 },
  { slug: 'turnirul', title: 'Turnirul', levels: 96, units: 12, endless: false },
  { slug: 'paznicii', title: 'Paznicii Cerului', levels: 96, units: 12 },
  { slug: 'istetii', title: 'Isteții', levels: 96, units: 12, endless: false },
  { slug: 'camara', title: 'Cămara', levels: 64, units: 8, endless: false },
  { slug: 'baia', title: 'Baia', levels: 64, units: 8, endless: false },
  { slug: 'bulele', title: 'Bulele' },
  { slug: 'turnul', title: 'Turnul' },
  { slug: 'livada', title: 'Livada' },
  { slug: 'culesul', title: 'Culesul' },
  { slug: 'cartitele', title: 'Cârtițele' },
  { slug: 'zidul', title: 'Zidul' },
];
for (const g of BOT_GAMES) {
  test(`${g.title} opens from the hub, shows its levels, and the autopilot finishes the first one`, async ({ page }, info) => {
    test.skip(info.project.name !== 'desktop', 'the autopilot plays a whole level: once is enough');
    test.setTimeout(150_000);
    await page.goto('/jocuri/');
    await page.getByRole('list', { name: 'Toate jocurile' }).getByRole('link', { name: `Începe ${g.title}` }).click();
    await expect(page).toHaveURL(new RegExp(`/jocuri/${g.slug}/?$`));
    await expect(page.getByRole('heading', { name: g.title, level: 1 })).toBeVisible();
    await expect(page.getByText(`0/${g.levels ?? 24}`)).toBeVisible();
    await expect(page.locator('[data-slot="unit-divider"]')).toHaveCount(g.units ?? 3);
    // (before the first run there is no column beside the path: the endless card stands at its foot alone)
    await expect(page.getByRole('heading', { name: 'Fără sfârșit' })).toHaveCount(g.endless === false ? 0 : 1);
    expect(await axe(page)).toEqual([]);
    await goInApp(page, `/joaca/${g.slug}/nivel/u1-1?bot=1`);
    const start = page.getByRole('button', { name: 'Start', exact: true });
    await expect(start).toBeVisible();
    expect(await axe(page)).toEqual([]);
    await page.getByRole('button', { name: 'Cum se joacă' }).click(); // (the whole card too)
    expect(await axe(page)).toEqual([]);
    await start.click();
    await expect(page.getByText('Nivel terminat', { exact: false }).first()).toBeVisible({ timeout: 120_000 });
    expect(await axe(page)).toEqual([]);
    await goInApp(page, `/jocuri/${g.slug}/`);
    await expect(page.locator('[data-path-id=u1-1] [data-slot=path-node]')).toHaveAttribute('data-node-state', /completed|perfect/);
    await expect(page.getByRole('heading', { name: 'Fără sfârșit' })).toHaveCount(g.endless === false ? 0 : 2);
  });
}

test('the header is one solid colour up to the top of the screen, and follows the unit bar’s colour (D-232)', async ({ page, browserName }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  // as on the Home Screen of a phone with a notch, where the page reaches under the phone's own status bar
  if (browserName === 'chromium') await (await page.context().newCDPSession(page)).send('Emulation.setSafeAreaInsetsOverride' as never, { insets: { top: 59, bottom: 34 } } as never);
  await page.goto('/jocuri/zidul/');
  const look = () => page.evaluate(() => {
    const strip = document.querySelectorAll<HTMLElement>('[data-header-tint]');
    const ground = strip[0]?.firstElementChild;
    const bar = document.querySelector('[data-slot="unit-banner"]')!;
    // once pinned, the bar is the slab drawn under its words (D-276): as wide as the screen, reaching up to the status bar, in the
    // bar's own colour. The bar begins where that slab does
    const slab = getComputedStyle(bar, '::before');
    const drawn = slab.opacity === '1' && slab.backgroundColor === getComputedStyle(bar).backgroundColor && Math.round(parseFloat(slab.width)) === innerWidth;
    return {
      strips: strip.length, strip: strip[0] && getComputedStyle(strip[0]).backgroundColor, ground: ground && getComputedStyle(ground).backgroundColor,
      height: ground?.getBoundingClientRect().height, theme: document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')!.content,
      bar: getComputedStyle(bar).backgroundColor, top: Math.round(bar.getBoundingClientRect().top + (drawn ? parseFloat(slab.top) : 0)), page: getComputedStyle(document.body).backgroundColor,
    };
  });
  await expect(page.locator('[data-slot="unit-divider"]')).toHaveCount(3);
  await expect.poll(async () => { const l = await look(); return [l.strips, l.strip === l.page, l.ground === l.page, l.theme === l.page, l.height]; }).toEqual([1, true, true, true, 59]);
  const seen = new Set<string>();
  for (const n of [0, 1, 2]) {
    await page.evaluate((k) => { const d = document.querySelectorAll('[data-slot="unit-divider"]')[k]!; scrollTo(0, d.getBoundingClientRect().top + scrollY - 100); }, n);
    // the bar pins under the status bar, and all four are its colour once its fade has ended
    await expect.poll(async () => { const l = await look(); return [l.top, l.strips, l.strip === l.bar, l.ground === l.bar, l.theme === l.bar, l.bar !== l.page && !seen.has(l.bar)]; }).toEqual([59, 1, true, true, true, true]);
    await page.waitForTimeout(500);
    seen.add((await look()).bar);
  }
  expect(seen.size).toBe(3);
  await page.evaluate(() => scrollTo(0, 0));
  await expect.poll(async () => { const l = await look(); return [l.strip === l.page, l.ground === l.page, l.theme === l.page]; }).toEqual([true, true, true]);
});

test('a round of the quiz with everything wrong: its list scrolls and the way on stays in sight; „Înapoi la hartă” shows the map', async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 768 });
  await page.goto('/joaca/istetii/nivel/u1-1');
  await page.getByRole('button', { name: 'Start', exact: true }).click();
  const key = page.locator('[data-onward]');
  for (let i = 0; i < 7; i++) {
    await expect(page.locator('[data-board="ask"]:not([inert]) [data-question]')).toContainText(`${i + 1} din 7`, { timeout: 15_000 });
    // (the level counts: the right answer is as many as there are in the picture)
    const many = await page.locator('[data-board="ask"] [data-picture] > g').count();
    const answers = await page.locator('[data-board="ask"] [data-nav]:not([data-help])').allTextContents();
    await page.keyboard.press(String(answers.findIndex((a) => Number(a.replace(/\D/g, '')) !== many) + 1));
    await expect(page.locator('[data-feedback="almost"]')).toBeVisible();
    await expect(async () => { await page.keyboard.press('Enter'); await expect(page.locator('[data-feedback]')).toHaveCount(0, { timeout: 200 }); }).toPass();
  }
  await expect(page.locator('[data-fact]')).toHaveCount(7);
  // what is asked about a picture has it in the list too
  await expect(page.locator('[data-fact] svg[data-picture="things"]')).toHaveCount(7);
  const text = await page.context().newCDPSession(page);
  for (const [w, h, size] of [[1024, 768, 16], [390, 844, 16], [320, 568, 16], [568, 320, 16], [390, 844, 32], [320, 568, 32], [568, 320, 32], [1024, 768, 32]] as const) {
    await text.send('Page.setFontSizes', { fontSizes: { standard: size, fixed: size } });
    await page.setViewportSize({ width: w, height: h });
    const at = `${w}×${h}, ${size}px`;
    await expect.poll(() => page.evaluate(() => {
      const list = document.querySelector('[data-facts]')!;
      const [k, l] = [document.querySelector('[data-onward]')!.getBoundingClientRect(), list.getBoundingClientRect()];
      // the key whole and not over the lines; the list says that there is more
      return [k.top >= 0 && k.bottom <= innerHeight, k.top >= l.bottom || k.right <= l.left, l.height > 60, list.hasAttribute('data-more')];
    }), { message: at }).toEqual([true, true, true, true]);
  }
  await text.send('Page.setFontSizes', { fontSizes: { standard: 16, fixed: 16 } });
  await page.setViewportSize({ width: 390, height: 844 });
  // the arrows go down the list, and at its end nothing says that there is more
  await expect(async () => { await page.keyboard.press('ArrowDown'); await expect(page.locator('[data-facts]')).not.toHaveAttribute('data-more', { timeout: 400 }); }).toPass();
  await key.click();
  // (a result's card takes no press in its first moments: kit/strayPress.ts)
  const back = page.getByRole('button', { name: 'Înapoi la hartă' });
  await expect(back).toBeVisible();
  await page.waitForTimeout(700);
  await back.click();
  await expect(page).toHaveURL(/\/jocuri\/istetii\/?$/);
  await expect(page.locator('[data-path-id="u1-1"] [data-slot="path-node"]')).toBeInViewport();
});

// The champion, the rocket and the hero stay in sight over the camp's lists: a card alone let the list pass in view at both its sides.
for (const [game, camp, tab] of [['turnirul', /^Tabăra/, 'Echipament'], ['paznicii', /^Hangarul/, 'Piese'], ['stropii', /^Tabăra/, 'Prăvălie']] as const) {
  test(`${game}: nothing of the camp's list is seen round what stays in sight over it`, async ({ page }) => {
    test.skip(test.info().project.name !== 'desktop', 'the sizes are set here');
    for (const [w, h] of [[390, 844], [320, 568]] as const) {
      await page.setViewportSize({ width: w, height: h });
      await page.goto(`/joaca/${game}/nivel/u1-1`);
      // (a first start says little: the camp is one key away)
      await page.getByRole('button', { name: 'Cum se joacă' }).click();
      await page.locator('[data-rest="start"]').getByRole('button', { name: camp }).click();
      const dialog = page.getByRole('dialog', { name: camp });
      await dialog.getByText(tab, { exact: true }).first().click();
      const strip = dialog.locator('[data-camp] .sticky');
      await expect(strip).toBeVisible();
      const seen = await strip.evaluate((el) => {
        const body = el.closest<HTMLElement>('[data-slot=dialog-body]')!, list = el.parentElement!.querySelector('ul, li')!.parentElement!;
        (el as HTMLElement).style.pointerEvents = 'auto'; // (what is seen, not what is pressed)
        const out: string[] = [];
        let held = 0;
        for (let y = 0; y <= body.scrollHeight - body.clientHeight; y += 20) {
          body.scrollTop = y;
          const box = el.getBoundingClientRect(), top = body.getBoundingClientRect().top, sides = list.getBoundingClientRect();
          if (box.top > top + 1) continue;
          held++;
          for (let at = top + 1; at < box.bottom - 1; at += 6) for (const x of [sides.left + 1, sides.left + 20, sides.right - 20, sides.right - 1]) {
            if (document.elementFromPoint(x, at)?.closest('li')) out.push(`${Math.round(x)}, ${Math.round(at)}, scrolled ${y}`);
          }
        }
        return { held: held > 0, out };
      });
      expect(seen, `${w}×${h}`).toEqual({ held: true, out: [] });
    }
  });
}

// (real tabs and real locks: whether the page that plays is gone is the browser's to say)
test('an endless run in a closed tab is counted once, at the next start of the app; never while its tab is open', async ({ page, context }) => {
  test.skip(test.info().project.name !== 'desktop', 'the bot flies for a while: once is enough');
  const record = (p: Page) => p.evaluate(() => {
    const { stats, xp, pending } = (JSON.parse(localStorage.getItem('poiana.gamification.v1') ?? '{"state":{"data":{"stats":{},"xp":{}}}}') as { state: { data: { stats: { runs: number }; xp: { total: number }; pending?: { outcome: { xp: number } } } } }).state.data;
    return { runs: stats.runs, xp: xp.total, waits: !!pending, brings: pending?.outcome.xp ?? 0 };
  });
  await page.goto('/joaca/norisor/fara-sfarsit/calm?bot=1');
  await page.locator('[data-start]').click();
  await expect(page.locator('[data-rest]')).toHaveCount(0);
  const hide = () => page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { value: true, configurable: true });
    document.dispatchEvent(new Event('visibilitychange'));
    Reflect.deleteProperty(document, 'hidden');
  });
  // (until the first points; each time the run waits, it goes on again)
  await expect(async () => {
    await page.waitForTimeout(2500);
    await hide();
    const resume = page.getByRole('button', { name: 'Continuă' });
    if (await resume.isVisible()) await resume.click();
    expect((await record(page)).brings).toBeGreaterThan(0);
  }).toPass({ timeout: 25_000 });

  const other = await context.newPage();
  await other.goto('/jocuri/');
  await expect(other.locator('main h1').first()).toBeVisible();
  expect(await record(other)).toMatchObject({ runs: 0, waits: true });
  await other.close();

  await page.close();
  const next = await context.newPage();
  await next.goto('/jocuri/');
  await expect.poll(() => record(next)).toMatchObject({ runs: 1, waits: false });
  const { xp } = await record(next);
  expect(xp).toBeGreaterThan(0);
  await next.reload();
  await expect(next.locator('main h1').first()).toBeVisible();
  expect(await record(next)).toEqual({ runs: 1, xp, waits: false, brings: 0 });
});
