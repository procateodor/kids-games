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
  const kept = () => page.evaluate(() => JSON.stringify(Object.keys(localStorage).filter((k) => !/duo|settings/.test(k)).sort().map((k) => [k, localStorage.getItem(k)])));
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
