import { configForEndless } from '../engine/endless';
import { createGame, configFromLevel, newThing, offered, tick } from '../engine/game';
import { botMove, newMind } from '../engine/bot';
import { LEVELS, thingsOf } from '../engine/levels';
import { fetchArt } from './packs';
import { layoutFor, type GoodsId } from './layout';
import { readPalette } from './palette';
import { SnapRenderer } from './renderer';
import { MATES, type Meal, type Stored } from './scene';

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
const BENCH = { ...LEVELS[0]!, id: 'bench', things: thingsOf("v n i* k< h_ u12 V21 c11 V1>2> u21/312' a#") };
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

test.each(['u4-8', 'u6-7', 'u5-5', 'u7-4', 'u8-6'])('%s: what is chosen comes to rest in the shape that waits for it', (id) => {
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

test('what lies on the table is painted when it changes, not in every frame', () => {
  vi.stubGlobal('Path2D', class { addPath() {} });
  const r = new SnapRenderer(fakeCanvas().canvas, readPalette(document.body));
  r.resize(820, 1100, 2); r.reset();
  const s = createGame(configFromLevel(LEVELS.find((l) => l.id === 'u4-8')!));
  const { lying } = r as unknown as { lying: { paints: number }[] };
  const m = newMind();
  let now = 1000; let frames = 0; let changes = 0;
  for (let n = 0; n < 60 * 60 && s.status === 'playing'; n++) {
    botMove(s, m);
    const ev = tick(s);
    now += 1000 / 60;
    if (ev.length) r.onEvents(ev, s, now);
    changes += ev.filter((e) => ['enter', 'line', 'snap', 'wave'].includes(e.type)).length;
    if (n % 3 === 0) { r.draw(s, 0.5, now); frames++; }
  }
  expect(s.status).toBe('won');
  const paints = Math.max(...lying.map((q) => q.paints));
  expect(paints).toBeGreaterThan(5);
  // (what waits is laid again at each of them, and each brings two pieces at the most)
  expect(paints).toBeLessThanOrEqual(1 + changes * 3);
  expect(paints).toBeLessThan(frames / 5);
  vi.unstubAllGlobals();
});

test.each([1, 1.35])('the mark to hold at lights up exactly where the rule counts the stay (ease %s)', (ease) => {
  vi.stubGlobal('Path2D', class { addPath() {} });
  const { canvas } = fakeCanvas();
  const g = canvas.getContext('2d')!;
  const dashed: unknown[] = [];
  // (of all that is dashed, the mark is what has one of these two colours)
  g.setLineDash = (d) => { if ([...d].length && /^#0b0b0/.test(String(g.strokeStyle))) dashed.push(g.strokeStyle); };
  const r = new SnapRenderer(canvas, { ...readPalette(document.body), burst: '#0b0b01', hint: '#0b0b02' });
  r.resize(390, 844, 1); r.reset();
  const seen = new Set<string>();
  for (const bent of [0.4, 0.49, 0.52, 0.56, 0.8]) {
    const s = createGame({ ...configFromLevel(LEVELS[0]!), things: thingsOf('h_'), pick: 1, ease });
    s.thing = newThing(thingsOf('h_')[0]!); s.phase = 'work';
    // (come to rest there, then one step more)
    for (let n = 0; n < 12; n++) { s.input.grip = true; s.input.raw = bent; tick(s); }
    dashed.length = 0;
    const { stay } = s.thing; tick(s); r.draw(s, 1, 1000);
    const counts = s.thing.stay > stay;
    expect([bent, dashed]).toEqual([bent, [counts ? '#0b0b01' : '#0b0b02']]);
    seen.add(`${counts}`);
  }
  expect(seen.size).toBe(2);
  vi.unstubAllGlobals();
});

test('a friend eats up what it has before it takes the next piece: no snack is gone in the middle of a bite', () => {
  vi.stubGlobal('Path2D', class { addPath() {} });
  const g = fakeCanvas().canvas.getContext('2d')!;
  const piece = (seed: number): Stored => ({ kind: 'grisina', right: false, seed, lines: [0], a: -1, b: 0, fat: 1 });
  const m: Meal = { what: piece(1), at: 0, bites: 0, next: [piece(2), piece(3)] };
  const bites: number[] = [];
  for (let now = 0; m.what && now < 9000; now += 16) { const { seed } = m.what; if (MATES.meal(g, m, 50, 50, 40, '#fff', now, false)) bites.push(seed); }
  expect(bites).toEqual([1, 1, 1, 2, 2, 2, 3, 3, 3]);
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

test('one press on the board\u2019s key is seen: the thing gives with it and comes back (D-228)', () => {
  vi.stubGlobal('Path2D', class { addPath() {} });
  const r = new SnapRenderer(fakeCanvas().canvas, readPalette(document.body));
  r.resize(390, 844, 1);
  const s = createGame(configFromLevel(LEVELS[0]!));
  let now = 1000;
  const seen = () => Math.abs((r as unknown as { seen: number }).seen);
  const pass = (n: number) => { let most = 0; for (let i = 0; i < n; i++) { const ev = tick(s); now += 1000 / 60; if (ev.length) r.onEvents(ev, s, now); r.draw(s, 1, now); most = Math.max(most, seen()); } return most; };
  for (let i = 0; i < 200 && s.phase !== 'work'; i++) pass(1);
  s.input.push = 1;
  pass(6);
  s.input.push = 0;
  expect(pass(16)).toBeGreaterThan(0.2);
  pass(60);
  expect(seen()).toBeLessThan(0.15);
  vi.unstubAllGlobals();
});
