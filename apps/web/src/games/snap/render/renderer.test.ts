import { configForEndless } from '../engine/endless';
import { createGame, configFromLevel, offered, tick } from '../engine/game';
import { botMove, newMind } from '../engine/bot';
import { LEVELS, thingsOf } from '../engine/levels';
import { fetchArt } from './packs';
import { layoutFor, type GoodsId } from './layout';
import { readPalette } from './palette';
import { SnapRenderer } from './renderer';
import type { Stored } from './scene';

/** A context that takes every call and refuses a number that is not one: a picture drawn at NaN is drawn nowhere. */
function fakeCanvas(): { canvas: HTMLCanvasElement; calls: () => number } {
  let calls = 0;
  const g: Record<string | symbol, unknown> = {};
  const ctx = new Proxy(g, {
    get: (o, k) => {
      if (k in o) return o[k];
      if (k === 'measureText') return (s: string) => ({ width: s.length * 10 });
      if (String(k).startsWith('create')) return () => ({ addColorStop: () => {} });
      return (...a: unknown[]) => { calls++; for (const v of a) if (typeof v === 'number' && !Number.isFinite(v)) throw new Error(`${String(k)}(${a.join()})`); };
    },
    set: (o, k, v) => { if (typeof v === 'number' && !Number.isFinite(v)) throw new Error(`${String(k)} = ${v}`); o[k] = v; return true; },
  });
  const canvas = document.createElement('canvas');
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(ctx as unknown as CanvasRenderingContext2D);
  return { canvas, calls: () => calls };
}

afterEach(() => { vi.restoreAllMocks(); });

/** Rules and things no level has yet. */
const BENCH = { ...LEVELS[0]!, id: 'bench', things: thingsOf('v n i* k< h_ u12 V21') };
beforeAll(async () => { await fetchArt({ ...configForEndless('turbo', 1), cloth: true }); });

test.each([BENCH, ...LEVELS].flatMap((l): (readonly [string, boolean])[] => (l.id === 'bench' || l.boss ? [[l.id, false], [l.id, true]] : [[l.id, false]])))('%s is drawn whole from the first step to the end (reduced motion: %s)', (id, still) => {
  vi.stubGlobal('Path2D', class { addPath() {} });
  const { canvas, calls } = fakeCanvas();
  const r = new SnapRenderer(canvas, readPalette(document.body));
  r.reducedMotion = still;
  r.resize(390, 844, 1);
  const s = createGame(configFromLevel([BENCH, ...LEVELS].find((l) => l.id === id)!));
  r.reset();
  const m = newMind();
  let now = 1000;
  // nobody plays at first: the hand shows the way; then the bot does
  for (let n = 0; n < 60 * 60 && s.status === 'playing'; n++) {
    if (n > 150) botMove(s, m);
    const ev = tick(s);
    now += 1000 / 60;
    if (ev.length) r.onEvents(ev, s, now);
    if (n % 3 === 0) r.draw(s, 0.5, now);
  }
  expect(s.status).toBe('won');
  for (let i = 0; i < 40; i++) r.draw(s, 1, now += 40);
  expect(calls()).toBeGreaterThan(1000);
  vi.unstubAllGlobals();
});

test.each(['u4-8', 'u6-7'])('%s: what is chosen comes to rest in the shape that waits for it', (id) => {
  vi.stubGlobal('Path2D', class { addPath() {} });
  const r = new SnapRenderer(fakeCanvas().canvas, readPalette(document.body));
  r.resize(390, 844, 1); r.reset();
  const s = createGame(configFromLevel(LEVELS.find((l) => l.id === id)!));
  const { store } = r as unknown as { store: Map<GoodsId, { held: Stored[]; due: Stored[] }> };
  const m = newMind();
  let now = 1000; let seen = 0;
  for (let n = 0; n < 60 * 60 && s.status === 'playing'; n++) {
    botMove(s, m);
    // always the last that lies there: not the order they are written in
    if (s.phase === 'pick') { s.input.take = offered(s).length - 1; s.input.push = 0; }
    const waits = new Map([...store].map(([q, st]) => [q, st.due.slice()]));
    const ev = tick(s);
    now += 1000 / 60;
    if (ev.length) r.onEvents(ev, s, now);
    const had = new Map([...store].map(([q, st]) => [q, st.held.length]));
    if (n % 3 === 0) r.draw(s, 0.5, now);
    for (const [q, st] of store) for (let i = had.get(q) ?? 0; i < st.held.length; i++) { seen++; const { kind, right, a, b } = st.held[i]!; expect(waits.get(q)![i], `${q} ${i}`).toMatchObject({ kind, right, a, b }); }
  }
  expect(s.status).toBe('won');
  expect(seen).toBeGreaterThan(6);
  vi.unstubAllGlobals();
});

/** (the board's box: the screen without the bar) */
test('on every screen the thing, the friends and the goods are in the picture, and clear of the bar', () => {
  const all: GoodsId[] = ['jar', 'plate', 'basket'];
  for (const [w, h] of [[320, 458], [360, 530], [390, 734], [568, 270], [667, 321], [844, 336], [768, 966], [820, 1122], [1024, 710], [1280, 742], [1920, 1022]] as const) {
    const l = layoutFor(w, h);
    expect(l.half).toBeGreaterThan(100);
    expect(l.cx - l.half).toBeGreaterThanOrEqual(0);
    expect(l.cy - l.half * 0.35).toBeGreaterThan(40);
    expect(l.back).toBeLessThan(l.front);
    expect(l.front).toBeLessThan(h);
    for (const f of l.friends) { expect(f.x - f.u * 0.9).toBeGreaterThanOrEqual(0); expect(f.x + f.u * 0.9).toBeLessThanOrEqual(w); expect(f.y - f.u * 2).toBeGreaterThanOrEqual(0); }
    for (const id of all) { const q = l.goods(all, id); expect(q.x - q.u).toBeGreaterThan(-q.u * 0.6); expect(q.x + q.u * 0.6).toBeLessThan(w + 1); expect(q.u).toBeGreaterThan(30); expect(q.y).toBeLessThanOrEqual(l.front); }
    // a whole pull fits under the finger that starts at the thing
    expect(l.cy + l.reach * 1.1).toBeLessThan(h);
  }
});
