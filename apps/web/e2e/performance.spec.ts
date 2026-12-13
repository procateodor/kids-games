import { test, expect, type CDPSession, type Page } from '@playwright/test';
import { existsSync } from 'node:fs';
import { act, idle, level, openLevel, playNavScript, success, tapMove } from './support/play';

/**
 * doc 11 §D.4 with 4× CPU throttling through the DevTools protocol: the frames stay within 50 ms while the director
 * plays nav-09's run and bal-08's weighing, with at most two short spikes (D-103); a level switch with the network off under 1.5 s; and the hop and the scale
 * settle measured against doc 08 (±10 %). It runs in its own Chromium project, after the other projects, so nothing
 * else shares the CPU (DECISIONS.md D-055). `?perf=normal` keeps the full animation, so a busy test machine cannot
 * switch the run into low-performance mode.
 */
const NAV = 'drumul-lui-tup';
const BAL = 'balanta-lui-martinel';
const LOCAL_CHROMIUM = process.env.PW_CHROMIUM ?? '/opt/pw-browsers/chromium';
test.use({ serviceWorkers: 'allow', launchOptions: existsSync(LOCAL_CHROMIUM) ? { executablePath: LOCAL_CHROMIUM } : {} });
test.beforeEach(({ browserName, page }, info) => {
  test.skip(browserName !== 'chromium' || info.project.name !== 'performance', 'performance runs once, in its own Chromium project');
  return page.addInitScript(() => {
    if (!localStorage.getItem('poiana.settings.v1')) localStorage.setItem('poiana.settings.v1', JSON.stringify({ state: { welcomed: true, classroomPromptSeen: true }, version: 1 }));
  });
});
// The frame budget is measured one test at a time: parallel workers would share the CPU the budget is about.
test.describe.configure({ mode: 'serial' });

async function throttle(page: Page, rate: number): Promise<CDPSession> {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate });
  return cdp;
}

/** Starts recording rAF intervals; they stop when the level leaves `playing` or when `stopWhenIdle` sees the queue drain. */
const startFrames = (page: Page, stopWhenIdle: boolean) => page.evaluate((idleStop) => {
  const w = window as unknown as { __frames: number[]; __done: boolean };
  w.__frames = []; w.__done = false;
  const host = () => document.querySelector('[data-testid="host-state"]');
  let last = 0;
  let sawBusy = false;
  const f = (t: number) => {
    if (last) w.__frames.push(t - last);
    last = t;
    const h = host();
    if (h?.getAttribute('data-busy') === 'true') sawBusy = true;
    if (!h || h.getAttribute('data-phase') !== 'playing' || (idleStop && sawBusy && h.getAttribute('data-busy') === 'false') || w.__frames.length > 2000) { w.__done = true; return; }
    requestAnimationFrame(f);
  };
  requestAnimationFrame(f);
}, stopWhenIdle);
async function stopFrames(page: Page): Promise<number[]> {
  await page.waitForFunction(() => (window as unknown as { __done: boolean }).__done, undefined, { timeout: 30_000 });
  return page.evaluate(() => (window as unknown as { __frames: number[] }).__frames);
}
const report = (frames: number[]) => ({ count: frames.length, worst: Math.round(Math.max(...frames)), over50: frames.filter((f) => f > 50).length });
/**
 * The budget (D-103): a frame is 50 ms at most, except up to two frames of at most 84 ms (one or two dropped frames at
 * 60 Hz). On a shared CI runner the run's first frames, which start the queue, the first sound and the hop, sometimes
 * take 67 ms under the 4× throttle (17–33 ms on a developer machine); a steady regression still fails.
 */
function expectWithinBudget(r: ReturnType<typeof report>) {
  expect(r.count).toBeGreaterThan(30);
  expect(r.over50, JSON.stringify(r)).toBeLessThanOrEqual(2);
  expect(r.worst, JSON.stringify(r)).toBeLessThanOrEqual(84);
}

test('nav-09: the run under 4× CPU throttle stays within the frame budget', async ({ page }) => {
  test.setTimeout(90_000);
  await openLevel(page, NAV, 'nav-09', '?perf=normal');
  const cmds = (level(NAV, 'nav-09').verified.example as string[]).map((k) => { const [dir, t] = k.split('*'); return { type: 'append', command: { dir: dir!, times: Number(t ?? 1) } }; });
  await playNavScript(page, cmds);
  await idle(page);
  const cdp = await throttle(page, 4);
  await startFrames(page, false);
  await page.getByTestId('run-button').click();
  const frames = await stopFrames(page);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
  await success(page);
  const r = report(frames);
  test.info().annotations.push({ type: 'nav-09 frames', description: JSON.stringify(r) });
  expectWithinBudget(r);
});

test('bal-08: the weighing and settle under 4× CPU throttle stay within the frame budget', async ({ page }) => {
  test.setTimeout(90_000);
  await openLevel(page, BAL, 'bal-08', '?perf=normal');
  const l = level(BAL, 'bal-08');
  const ex = l.verified.examples[0] as { left: number[]; right: number[] };
  const free = (l.config.items as Array<{ id: string; value: number; locked: boolean }>).filter((i) => !i.locked);
  const used = new Set<string>();
  for (const v of ex.right) { const it = free.find((i) => i.value === v && !used.has(i.id))!; used.add(it.id); await tapMove(page, it.id, 'pan:right'); }
  await idle(page);
  const cdp = await throttle(page, 4);
  await startFrames(page, false);
  await page.getByTestId('weigh-button').click();
  const frames = await stopFrames(page);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
  await success(page);
  const r = report(frames);
  test.info().annotations.push({ type: 'bal-08 frames', description: JSON.stringify(r) });
  expectWithinBudget(r);
});

test('the hop lasts 520 ms (doc 08 §5.1), ±10 %', async ({ page }) => {
  await openLevel(page, NAV, 'nav-01', '?perf=normal');
  await idle(page);
  // Time while the rig (lift and squash) is away from rest: anticipation 90 + flight 280 + landing 150.
  const measure = page.evaluate(() => new Promise<number>((resolve) => {
    const rig = document.querySelector<HTMLElement>('[data-testid="tup"] > div:nth-child(2) > div')!;
    const moving = () => !!rig.style.transform && rig.style.transform !== 'none';
    let start = 0;
    let last = 0;
    const f = (t: number) => {
      if (moving()) { if (!start) start = t; last = t; } else if (start && t - last > 100) { resolve(last - start); return; }
      requestAnimationFrame(f);
    };
    requestAnimationFrame(f);
  }));
  await page.keyboard.press('ArrowRight');
  const ms = await measure;
  test.info().annotations.push({ type: 'hop ms', description: String(Math.round(ms)) });
  expect(ms).toBeGreaterThanOrEqual(520 * 0.9);
  expect(ms).toBeLessThanOrEqual(520 * 1.1);
});

test('the scale spring (doc 08 §5): first swing about 27 % past the target, at rest within 1.3 s, ±10 %', async ({ page }) => {
  await openLevel(page, BAL, 'bal-01', '?perf=normal');
  await idle(page);
  const trace = page.evaluate(() => new Promise<Array<[number, number]>>((resolve) => {
    const beam = document.querySelector<HTMLElement>('[data-el="beam"]')!;
    // Motion writes the angle as `transform: rotate(…deg)`; a level beam has no transform.
    const angle = () => Number(/rotate\((-?[\d.e-]+)deg\)/.exec(beam.style.transform)?.[1] ?? 0);
    const from = angle();
    const out: Array<[number, number]> = [];
    let t0 = 0;
    const f = (t: number) => {
      const a = angle();
      if (!t0 && Math.abs(a - from) > 0.01) t0 = t;
      if (t0) out.push([t - t0, a]);
      if (t0 && t - t0 > 2500) { resolve(out); return; }
      requestAnimationFrame(f);
    };
    requestAnimationFrame(f);
  }));
  const before = await page.locator('[data-el="beam"]').evaluate((b: HTMLElement) => Number(/rotate\((-?[\d.e-]+)deg\)/.exec(b.style.transform)?.[1] ?? 0));
  await tapMove(page, 'T1', 'pan:right');
  const samples = await trace;
  const change = 0 - before;                                           // bal-01 balances: the target is level
  const overshoot = Math.max(...samples.map(([, a]) => (a - 0) / change));
  const restAt = [...samples].reverse().find(([, a]) => Math.abs(a) > 0.02 * Math.abs(change))?.[0] ?? 0;
  test.info().annotations.push({ type: 'scale', description: JSON.stringify({ before, overshootPct: Math.round(overshoot * 100), restAtMs: Math.round(restAt) }) });
  expect(Math.abs(before)).toBeGreaterThan(1);
  expect(overshoot).toBeGreaterThanOrEqual(0.27 * 0.9);
  expect(overshoot).toBeLessThanOrEqual(0.27 * 1.1);
  expect(restAt).toBeLessThanOrEqual(1300 * 1.1);
});

test('a level switch with the network off takes under 1.5 s', async ({ page, context }) => {
  test.setTimeout(120_000);
  await page.goto('/jocuri');
  await expect(page.getByTestId('offline-badge')).toHaveAttribute('data-state', 'ready', { timeout: 60_000 });
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload();
  await page.evaluate(() => navigator.serviceWorker.ready);
  await context.setOffline(true);
  await openLevel(page, NAV, 'nav-01');
  for (let i = 0; i < 2; i++) await act(page, () => page.keyboard.press('ArrowRight'));
  await success(page);
  const primary = page.getByTestId('success-primary');
  await expect(primary).toBeEnabled();
  const t0 = Date.now();
  await primary.click();
  await expect(page).toHaveURL(/nav-02$/);
  // „interactive scene”: the new level's stage is drawn and its host is past loading (intro or playing)
  await expect(page.getByTestId('host-state')).toHaveAttribute('data-phase', /intro|playing/, { timeout: 5_000 });
  await expect(page.getByTestId('tup')).toBeVisible();
  const ms = Date.now() - t0;
  test.info().annotations.push({ type: 'level switch ms', description: String(ms) });
  expect(ms).toBeLessThan(1500);
  await context.setOffline(false);
});
