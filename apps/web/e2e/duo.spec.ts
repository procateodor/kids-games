import { test, expect, type Page } from '@playwright/test';
import { seriousViolations as axe } from './support/axe';
import { playedBefore, returningVisit } from './support/visit';

// „În doi” (screens/Duo): two children on one device, by turns. The bot plays (`?bot=1`) and a turn is a few seconds long
// (`?turn=`; `?played=`: how many are behind them), all of a dev-tools build only, which the end-to-end build is.
test.beforeEach(async ({ page }) => {
  await returningVisit(page);
  await playedBefore(page);
  await page.addInitScript(() => {
    if (!localStorage.getItem('poiana.settings.v1')) localStorage.setItem('poiana.settings.v1', JSON.stringify({ state: { classroomPromptSeen: true }, version: 1 }));
  });
});

const stage = (page: Page, name: string) => expect(page.locator('[data-duo]')).toHaveAttribute('data-duo', name, { timeout: 15_000 });
/** The hand-over is ready, and whoever's turn it is takes it with a mouse or a keyboard. */
const take = async (page: Page, how: 'click' | 'Enter' = 'click') => {
  await expect(page.locator('[data-duo-pond]')).toHaveAttribute('data-duo-pond', 'ready', { timeout: 10_000 });
  const key = page.getByRole('button', { name: /^Începe tura/ });
  await page.waitForTimeout(500); // (a press as the key comes up belongs to the game before)
  if (how === 'click') await key.click();
  else { await expect(key).toBeFocused(); await page.keyboard.press(how); }
  await stage(page, 'play');
};

test('two children play by turns to the end of a match, and nothing of it is written in the child’s record', async ({ page }) => {
  await page.goto('/jocuri/sarpele/');
  await page.getByRole('link', { name: /^În doi/ }).filter({ visible: true }).click();
  await expect(page).toHaveURL(/\/joaca\/sarpele\/in-doi/);
  await page.goto('/joaca/sarpele/in-doi?bot=1&turn=1&played=4');
  // each picks a friend, their own pace, and help
  const second = page.locator('[data-player="right"]');
  await second.getByRole('radio', { name: 'Oac' }).click();
  await expect(second.getByRole('radio', { name: 'Oac' })).toBeChecked();
  await second.getByRole('switch').click();
  // (which version of the app is kept for offline is the device's own note, written when the copy is whole: no child's record)
  const kept = () => page.evaluate(() => JSON.stringify(Object.keys(localStorage).filter((k) => !/duo|settings|offline/.test(k)).sort().map((k) => [k, localStorage.getItem(k)])));
  const before = await kept();
  await page.getByRole('button', { name: /^Întrecere/ }).click();
  for (let turn = 0; turn < 2; turn++) {
    await take(page, turn % 2 ? 'Enter' : 'click');
    if (!turn) {
      await expect(page.getByRole('img', { name: '1 din 5 nuferi' })).toBeVisible();
      await page.getByRole('button', { name: / aplaudă$/ }).click();
    }
    await stage(page, 'done');
  }
  await stage(page, 'end');
  await expect(page.getByRole('heading', { level: 1 })).toBeFocused();
  await expect(page.locator('[data-praise]')).toHaveCount(2);
  expect(await kept()).toBe(before);
  // the picnic is a picture: a touch leaves no frame on a friend, and Tab passes it by
  for (const side of ['left', 'right']) {
    const at = (await page.locator(`[data-guest="${side}"]`).boundingBox())!;
    await page.mouse.click(at.x + at.width / 2, at.y + at.height * 0.45);
    expect(await page.evaluate(() => document.activeElement!.closest('[data-guest]')), side).toBeNull();
  }
  await page.keyboard.press('Tab');
  expect(await page.evaluate(() => document.activeElement!.closest('[data-guest]'))).toBeNull();
  // once more, in one press
  await page.getByRole('button', { name: 'Încă o dată' }).click();
  await stage(page, 'pond');
});

test('the friend is remembered on the device; the pace and the help are not', async ({ page }) => {
  await page.goto('/joaca/sarpele/in-doi?bot=1');
  const second = page.locator('[data-player="right"]');
  await second.getByRole('radio', { name: 'Oac' }).click();
  await second.getByRole('radio', { name: 'Turbo' }).click();
  await second.getByRole('switch').click();
  await expect(second.getByRole('switch')).toBeChecked();
  await page.reload();
  await expect(second.getByRole('radio', { name: 'Liniștit' })).toBeChecked();
  await expect(second.getByRole('radio', { name: 'Oac' })).toBeChecked();
  await expect(second.getByRole('switch')).not.toBeChecked();
});

test('a stray tap does not take the next turn: a finger holds, and the way out asks first', async ({ browser, baseURL }) => {
  const context = await browser.newContext({ baseURL, locale: 'ro-RO', viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  const page = await context.newPage();
  await returningVisit(page);
  await page.goto('/joaca/sarpele/in-doi?bot=1&turn=2');
  await page.getByRole('button', { name: /^Împreună/ }).tap();
  await expect(page.locator('[data-duo-pond]')).toHaveAttribute('data-duo-pond', 'ready', { timeout: 10_000 });
  const key = page.getByRole('button', { name: /^Începe tura/ });
  await key.tap();
  await page.touchscreen.tap(195, 300);
  await page.waitForTimeout(300);
  await stage(page, 'pond');
  await page.getByRole('button', { name: 'Înapoi la joc' }).tap();
  await page.getByRole('button', { name: 'Mai jucăm' }).tap();
  const box = (await key.boundingBox())!;
  const cdp = await context.newCDPSession(page);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: box.x + box.width / 2, y: box.y + box.height / 2 }] });
  await stage(page, 'play');
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await context.close();
});

test('the browser’s own Back pauses a turn and asks before the next one; the second one leaves', async ({ page }) => {
  const back = () => page.evaluate(() => { history.back(); });
  await page.goto('/jocuri/sarpele/');
  await page.getByRole('link', { name: /^În doi/ }).filter({ visible: true }).click();
  await page.getByRole('button', { name: /^Împreună/ }).click();
  await expect(page.locator('[data-duo-pond]')).toHaveAttribute('data-duo-pond', 'ready', { timeout: 10_000 });
  await back();
  await page.getByRole('button', { name: 'Mai jucăm' }).click();
  await take(page);
  await page.waitForTimeout(1200);
  for (let i = 0; i < 2; i++) {
    await back();
    await expect(page.getByRole('dialog')).toBeVisible();
    await stage(page, 'play');
    if (i === 0) { await page.getByRole('button', { name: /^Continuă/ }).click(); await expect(page.getByRole('dialog')).toHaveCount(0); await page.waitForTimeout(400); }
  }
  await back();
  await expect(page).toHaveURL(/\/jocuri\/sarpele\/?$/);
});

test('the child’s own character is the first player, and the wardrobe comes only for a child who has one', async ({ page }) => {
  const wardrobe: string[] = [];
  page.on('request', (r) => { if (/\/closet-/.test(r.url())) wardrobe.push(r.url()); });
  await page.goto('/jocuri/sarpele/');
  await page.getByRole('link', { name: /^În doi/ }).filter({ visible: true }).click();
  await expect(page.locator('[data-player="left"]').getByRole('radio', { name: 'Țup' })).toBeChecked();
  expect(wardrobe).toEqual([]);
  await page.addInitScript(() => localStorage.setItem('poiana.avatar.v1', JSON.stringify({ version: 1, state: {
    look: { pieces: { kind: 'fox', marks: 'none', eyes: 'dots', mouth: 'smile', hair: 'none', hat: 'cap', glasses: 'none', clothes: 'shirt', back: 'cape', hand: 'none', pal: 'none', scene: 'meadow' }, tints: { body: 'orange', hair: 'brown', hat: 'red', clothes: 'blue', back: 'red' }, stance: 'idle' },
    name: { noun: 'fox', word: 'brave' }, past: [], future: [], won: [] } })));
  await page.goto('/joaca/sarpele/in-doi?bot=1&turn=1&played=5');
  await expect(page.locator('[data-player="left"]').getByRole('radio', { name: 'Vulpița Curajoasă' })).toBeChecked();
  expect(wardrobe).toHaveLength(1);
  await expect(page.locator('[data-player="right"]').getByRole('radio', { name: 'Vulpița Curajoasă' })).toHaveCount(0);
  await page.getByRole('button', { name: /^Întrecere/ }).click();
  await take(page);
  await stage(page, 'end');
  await expect(page.locator('[data-praise]').first()).toBeVisible();
});

/** Three children of the device: a fox who plays now, an elephant, and one who has made no character and is the friend chosen for them. */
const threeChildren = (page: Page) => page.addInitScript(() => {
  if (localStorage.getItem('poiana.who.v1')) return;
  const made = (kind: string, word: string) => JSON.stringify({ version: 1, state: { look: { pieces: { kind, marks: 'none', eyes: 'dots', mouth: 'smile', hair: 'none', hat: 'cap', glasses: 'none', clothes: 'shirt', back: 'none', hand: 'none', pal: 'none', scene: 'meadow' }, tints: { body: 'orange', hair: 'brown', hat: 'red', clothes: 'blue', back: 'red' }, stance: 'idle' }, name: { noun: kind, word }, past: [], future: [], won: [] } });
  localStorage.setItem('poiana.who.v1', JSON.stringify({ v: 1, now: '', gone: [], kids: [{ id: '', face: 'tup' }, { id: 'luca', face: 'oac' }, { id: 'ana', face: 'mimi' }] }));
  localStorage.setItem('poiana.avatar.v1', made('fox', 'brave'));
  localStorage.setItem('poiana.avatar.v1@luca', made('elephant', 'merry'));
});

test('several children: each may be themselves, one taken off in another tab is gone, and nobody’s record changes', async ({ page, context }) => {
  await threeChildren(page);
  await page.goto('/joaca/sarpele/in-doi?bot=1&turn=1&played=5');
  // (nobody has been here for a while, so the games ask first who plays, and then go on to the page asked for)
  await page.locator('[data-kid="tup"]').click();
  await expect(page).toHaveURL(/\/joaca\/sarpele\/in-doi/);
  const faces = (side: string) => page.locator(`[data-player="${side}"]`).getByRole('radiogroup').first().getByRole('radio');
  await expect(faces('left').first()).toHaveAccessibleName('Vulpița Curajoasă');
  await expect(faces('left').first()).toBeChecked();
  await expect(faces('right').first()).toHaveAccessibleName('Elefantul Vesel');
  await expect(faces('right').first()).toBeChecked();
  await expect(faces('right').nth(1)).toHaveAccessibleName('Mimi');
  // (each child's own records, platform/storage/keys.ts; the list of the children notes when somebody was last here)
  // (which version of the app is kept for offline is the device's own note, written when the copy is whole: no child's record)
  const kept = () => page.evaluate(() => Object.fromEntries(Object.keys(localStorage).filter((k) => /^poiana\.(gamification|hub|progress|avatar|goana|album)\./.test(k)).map((k) => [k, localStorage.getItem(k)])));
  const before = await kept();
  await page.getByRole('button', { name: /^Întrecere/ }).click();
  await take(page);
  await stage(page, 'end');
  expect(await kept()).toEqual(before);
  await page.getByRole('button', { name: 'Schimbați' }).click();
  const other = await context.newPage();
  await other.goto('/robots.txt');
  await other.evaluate(() => {
    localStorage.removeItem('poiana.avatar.v1@luca');
    localStorage.setItem('poiana.who.v1', JSON.stringify({ v: 1, now: '', gone: ['luca'], kids: [{ id: '', face: 'tup' }, { id: 'ana', face: 'mimi' }] }));
  });
  await expect(faces('right').first()).toHaveAccessibleName('Mimi');
  await expect(faces('right').first()).toBeChecked();
  await other.close();
});

test('the one who waits cheers while the other’s finger is on the screen', async ({ browser, baseURL }) => {
  const context = await browser.newContext({ baseURL, locale: 'ro-RO', viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  const page = await context.newPage();
  await returningVisit(page);
  await page.goto('/joaca/racheta/in-doi?bot=1');
  await page.getByRole('button', { name: /^Întrecere/ }).tap();
  await take(page, 'Enter');
  const key = page.locator('[data-cheer]');
  const box = (await key.boundingBox())!;
  const cdp = await context.newCDPSession(page);
  const plays = { x: 195, y: 600, id: 1 };
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [plays] });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [plays, { x: box.x + 22, y: box.y + 22, id: 2 }] });
  await expect(key.locator('xpath=following-sibling::*')).toHaveText('Hai!');
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await context.close();
});

test('the hub’s card keeps its words whole on the smallest phone with letters twice as large', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Page.setFontSizes', { fontSizes: { standard: 32, fixed: 26 } });
  await page.addInitScript(() => localStorage.setItem('poiana.settings.v1', JSON.stringify({ state: { classroomPromptSeen: true, locale: 'en' }, version: 1 })));
  await page.goto('/jocuri/');
  const title = page.locator('[data-duo-card] .font-black').first();
  await expect(title).toHaveText('Two players');
  // („play-ers”: a word stands on one line)
  expect(await title.evaluate((el) => {
    const text = el.firstChild!;
    const word = document.createRange();
    word.setStart(text, 4); word.setEnd(text, 11);
    return new Set([...word.getClientRects()].map((r) => Math.round(r.top))).size;
  })).toBe(1);
});

test('axe: the hand-over, the turn and the end of a match', async ({ page }) => {
  await page.goto('/joaca/perechile/in-doi?bot=1&turn=1&played=5');
  await page.getByRole('button', { name: /^Împreună/ }).click();
  await expect(page.locator('[data-duo-pond]')).toHaveAttribute('data-duo-pond', 'ready', { timeout: 10_000 });
  await page.waitForTimeout(600);
  expect(await axe(page)).toEqual([]);
  await take(page);
  expect(await axe(page)).toEqual([]);
  await page.getByRole('button', { name: 'Mai departe' }).click();
  await stage(page, 'end');
  await page.waitForTimeout(1200);
  expect(await axe(page)).toEqual([]);
});
