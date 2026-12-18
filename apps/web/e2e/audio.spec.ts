import { test, expect, type Page } from '@playwright/test';
import { existsSync } from 'node:fs';
import { act, idle, level, openLevel, playBalanceExample, playNavScript, success, tapMove, tapOn } from './support/play';

/**
 * Doc 09 §11 end to end and Phase 7 testing: a muted level is still completable with captions; reduced motion leaves
 * no animation longer than 200 ms; the audio log (built with VITE_AUDIO_LOG=on) shows the right ids in the right order.
 */
const NAV = 'drumul-lui-tup';
const BAL = 'balanta-lui-martinel';
const LOCAL_CHROMIUM = process.env.PW_CHROMIUM ?? '/opt/pw-browsers/chromium';
// An unlocked audio context in every run, so that speak() starts (and logs) its lines.
test.use({ launchOptions: { ...(existsSync(LOCAL_CHROMIUM) ? { executablePath: LOCAL_CHROMIUM } : {}), args: ['--autoplay-policy=no-user-gesture-required'] } });

const settings = (page: Page, s: Record<string, unknown>) => page.addInitScript((state) => {
  localStorage.setItem('poiana.settings.v1', JSON.stringify({ state: { welcomed: true, ...state }, version: 1 }));
}, s);
const audioLog = (page: Page) => page.evaluate(() => window.__poianaAudioLog ?? []);
const clearLog = (page: Page) => page.evaluate(() => { window.__poianaAudioLog = []; });
const navScript = (id: string) => {
  const l = level(NAV, id);
  const commands = (l.verified.example as string[]).map((k) => { const [dir, t] = k.split('*'); return { dir: dir!, times: Number(t ?? 1) }; });
  return l.config.control.mode === 'direct'
    ? commands.map((command) => ({ type: 'move', command }))
    : [...commands.map((command) => ({ type: 'append', command })), { type: 'run' }];
};
const firstBalExample = (id: string) => {
  const l = level(BAL, id);
  return { config: l.config, ex: (l.verified.examples as Array<{ left: number[]; right: number[] }>)[0]! };
};

declare global { interface Window { __poianaAudioLog?: string[]; __maxAnim?: { ms: number; what: string } } }

test('sound is off until someone turns it on (D-119)', async ({ page }) => {
  await page.addInitScript(() => localStorage.removeItem('poiana.settings.v1'));
  await openLevel(page, NAV, 'nav-01');
  await expect(page.getByTestId('hud-sound')).toHaveAccessibleName(/pornește sunetul|turn the sound on/i);
  await page.getByTestId('hud-sound').click();
  await expect(page.getByTestId('hud-sound')).toHaveAccessibleName(/oprește sunetul|turn the sound off/i);
});

test.describe('muted from the start', () => {
  test.beforeEach(({ page }) => settings(page, { muted: true }));

  test('nav-01: caption visible, the level is completed, the overlay appears, nothing is heard', async ({ page }) => {
    await openLevel(page, NAV, 'nav-01');
    await expect(page.getByTestId('instruction-banner')).toContainText(level(NAV, 'nav-01').instruction.text.ro);
    await playNavScript(page, navScript('nav-01'));
    await success(page);
    expect(await audioLog(page)).toEqual([]);
  });

  test('bal-01: caption visible, the level is completed, the overlay appears, nothing is heard', async ({ page }) => {
    await openLevel(page, BAL, 'bal-01');
    await expect(page.getByTestId('instruction-banner')).toContainText(level(BAL, 'bal-01').instruction.text.ro);
    const { config, ex } = firstBalExample('bal-01');
    await playBalanceExample(page, config, ex);
    await success(page);
    expect(await audioLog(page)).toEqual([]);
  });
});

test('reduced motion: no element animates for longer than 200 ms', async ({ page }) => {
  test.setTimeout(90_000);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addInitScript(() => {
    window.__maxAnim = { ms: 0, what: '' };
    setInterval(() => {
      for (const a of document.getAnimations()) {
        if (a.playState !== 'running') continue;
        const t = a.effect?.getComputedTiming();
        const ms = t?.activeDuration === Infinity ? Infinity : Number(t?.activeDuration ?? 0);
        if (ms > window.__maxAnim!.ms) {
          const target = (a.effect as KeyframeEffect | null)?.target as HTMLElement | null;
          window.__maxAnim = { ms, what: `${(a as CSSAnimation).animationName ?? 'waapi'} on ${target?.className || target?.tagName}` };
        }
      }
    }, 50);
  });
  await openLevel(page, NAV, 'nav-03');
  await playNavScript(page, navScript('nav-03'));
  await success(page);
  await page.waitForTimeout(1200);
  await openLevel(page, BAL, 'bal-08');
  const { config, ex } = firstBalExample('bal-08');
  await playBalanceExample(page, config, ex);
  await success(page);
  await page.waitForTimeout(1200);
  // a failed run (retry) and a reveal
  await openLevel(page, NAV, 'nav-11');
  await tapOn(page, page.getByTestId('item-command:right'));
  await act(page, () => page.getByTestId('run-button').click());
  await page.waitForTimeout(600);
  await openLevel(page, BAL, 'bal-14');
  const reveal = firstBalExample('bal-14');
  await playBalanceExample(page, reveal.config, reveal.ex);
  await success(page);
  await page.waitForTimeout(1200);
  const max = await page.evaluate(() => window.__maxAnim!);
  expect(max.ms, max.what).toBeLessThanOrEqual(200);
});

test.describe('audio log', () => {
  test.skip(({ browserName }) => browserName !== 'chromium');
  // sound starts off (D-119): an adult turns it on
  test.beforeEach(({ page }) => settings(page, { muted: false }));

  test('success order: sfx.success → the level line → the shared line', async ({ page }) => {
    await openLevel(page, NAV, 'nav-01');
    await playNavScript(page, navScript('nav-01'));
    await success(page);
    // The shared line after the level's: a success line, or (a solve with no retry and no hint, as here) a „perfect”
    // line, or on the third first-try solve in a row the streak line (GameHost, games design: variety).
    const shared = (id: string) => /^shared\.(success|flawless|streak)\./.test(id);
    await expect.poll(async () => (await audioLog(page)).some(shared)).toBe(true);
    const log = await audioLog(page);
    const a = log.indexOf('sfx.success');
    const b = log.findIndex((id) => id.startsWith('nav.success.carrot'));
    const c = log.findIndex(shared);
    expect(a, log.join(' ')).toBeGreaterThanOrEqual(0);
    expect(a).toBeLessThan(b);
    expect(b).toBeLessThan(c);
  });

  test('a failed program run logs sfx.retry', async ({ page }) => {
    await openLevel(page, NAV, 'nav-11');
    await tapOn(page, page.getByTestId('item-command:right'));
    await idle(page);
    await clearLog(page);
    await act(page, () => page.getByTestId('run-button').click());
    await expect.poll(() => audioLog(page)).toContain('sfx.retry');
  });

  test('a drag logs sfx.pick, and sfx.return when released outside every zone', async ({ page }) => {
    await openLevel(page, BAL, 'bal-04');
    await idle(page);
    await clearLog(page);
    const a = (await page.getByTestId('item-R5').boundingBox())!;
    const stage = (await page.getByTestId('stage').boundingBox())!;
    const k = stage.width / 1600;
    await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2);
    await page.mouse.down();
    await page.mouse.move(a.x + a.width / 2 + 20, a.y + a.height / 2 - 20, { steps: 4 });
    await page.mouse.move(stage.x + 800 * k, stage.y + 320 * k, { steps: 10 });
    await page.mouse.up();
    await expect.poll(() => audioLog(page)).toEqual(expect.arrayContaining(['sfx.pick', 'sfx.return']));
    const log = await audioLog(page);
    expect(log.indexOf('sfx.pick')).toBeLessThan(log.indexOf('sfx.return'));
  });

  test('„Cântărește” on bal-08 logs number-balance/weigh', async ({ page }) => {
    await openLevel(page, BAL, 'bal-08');
    await tapMove(page, 'T1', 'pan:right');
    await clearLog(page);
    await act(page, () => page.getByTestId('weigh-button').click());
    expect(await audioLog(page)).toContain('number-balance/weigh');
  });

  test('touching a locked block logs nothing', async ({ page }) => {
    await openLevel(page, BAL, 'bal-01');
    await idle(page);
    await clearLog(page);
    await page.getByTestId('item-L1').click();
    await page.waitForTimeout(800);
    expect(await audioLog(page)).toEqual([]);
  });
});
