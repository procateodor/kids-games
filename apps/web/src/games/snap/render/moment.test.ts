import { botMove, newMind } from '../engine/bot';
import { configForEndless } from '../engine/endless';
import { configFromLevel, createGame, tick } from '../engine/game';
import { LEVELS } from '../engine/levels';
import type * as Watchers from '../../kit/watchers';
import type * as Brush from './brush';
import type { Body } from './brush';
import { BREAK } from './effects';
import { IDEAS } from './scene';
import { fetchArt } from './packs';
import { readPalette } from './palette';
import { SnapRenderer } from './renderer';
import type * as Signs from './signs';

/** What one frame showed: the word and the signs with how clearly they are seen, the friends, and the large round things drawn after them. */
interface Shot { word: number; chip: number; friends: { x: number; y: number; u: number }[]; over: { x: number; y: number; rx: number; ry: number }[] }
const { shot, reach } = vi.hoisted(() => ({ shot: { word: 0, chip: 0, friends: [], over: [] } as Shot, reach: { flying: false, on: false, x0: 0, x1: 0 } }));
/** The highest a sign's edge has come. */
const high = vi.hoisted(() => ({ chip: Infinity }));
vi.mock('./signs', async (real) => ({ ...await real<typeof Signs>(), drawChip: (g: CanvasRenderingContext2D, _rule: unknown, _x: number, y: number, r: number) => { shot.chip = Math.max(shot.chip, g.globalAlpha); high.chip = Math.min(high.chip, y - r); } }));
// the ends of what flies, as wide as the thing is there
vi.mock('./brush', async (real) => {
  const own = await real<typeof Brush>();
  return { ...own, drawThing: (g: CanvasRenderingContext2D, o: Body) => { reach.on = reach.flying; for (const u of [o.a, (o.a + o.b) / 2, o.b]) for (const f of [-1, 1]) { const c = o.curve.at(u, f * own.radius(o, u)); g.moveTo(c.x, c.y); } reach.on = false; } };
});
vi.mock('../../kit/watchers', async (real) => ({ ...await real<typeof Watchers>(), drawWatcher: (_g: unknown, _id: unknown, x: number, y: number, u: number) => { shot.friends.push({ x, y, u }); shot.over = []; } }));

/** A context that keeps where its origin is, how far to the sides anything reached while `reach.on`, and the round things in `shot`. */
function plane(): void {
  Object.assign(reach, { flying: false, on: false, x0: Infinity, x1: -Infinity });
  let m = [1, 0, 0, 1, 0, 0]; let alpha = 1; const kept: [number[], number][] = [];
  const see = (x: number, y: number) => { if (reach.on) { const q = m[0]! * x + m[2]! * y + m[4]!; reach.x0 = Math.min(reach.x0, q); reach.x1 = Math.max(reach.x1, q); } };
  const by = (n: number[]) => { const [a, b, c, d, e, f] = m as [number, number, number, number, number, number]; const [p, q, r, s, t, u] = n as typeof m; m = [a * p! + c * q!, b * p! + d * q!, a * r! + c * s!, b * r! + d * s!, a * t! + c * u! + e, b * t! + d * u! + f]; };
  const does: Record<string, unknown> = {
    save: () => { kept.push([m, alpha]); }, restore: () => { const q = kept.pop(); if (q) [m, alpha] = q; }, setTransform: (...n: number[]) => { m = typeof n[0] === 'number' ? n : [1, 0, 0, 1, 0, 0]; },
    translate: (x: number, y: number) => by([1, 0, 0, 1, x, y]), scale: (x: number, y: number) => by([x, 0, 0, y, 0, 0]), rotate: (a: number) => by([Math.cos(a), Math.sin(a), -Math.sin(a), Math.cos(a), 0, 0]),
    moveTo: see, ellipse: (x: number, y: number, rx: number, ry: number) => { if (alpha > 0.05) shot.over.push({ x: m[0]! * x + m[4]!, y: m[3]! * y + m[5]!, rx: rx * m[0]!, ry: ry * m[3]! }); },
    measureText: (s: string) => ({ width: s.length * 10 }),
  };
  const ctx = new Proxy(does, { get: (o, k) => (k === 'globalAlpha' ? alpha : k in o ? o[k as string] : String(k).startsWith('create') ? () => ({ addColorStop: () => {} }) : () => {}), set: (o, k, v) => { if (k === 'globalAlpha') alpha = v as number; else o[k as string] = v; return true; } });
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(ctx as unknown as CanvasRenderingContext2D);
}

beforeAll(async () => {
  await fetchArt({ ...configForEndless('turbo', 1), cloth: true });
  BREAK.burst = () => {}; BREAK.word = (...a) => { shot.word = a[1] && a[5] >= 0 ? Math.min(1, (a[12] - a[5]) / 140) : 0; };
});
beforeEach(() => { vi.stubGlobal('Path2D', class { addPath() {} }); });
afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });

/** Plays a level by the bot and looks at every other frame. */
function watch(id: string, w: number, h: number, see: () => void, after = 0): SnapRenderer {
  plane();
  const r = new SnapRenderer(document.createElement('canvas'), readPalette(document.body));
  r.resize(w, h, 1); r.reset(); r.say(new Proxy({}, { get: () => 'TROSC!' }) as Parameters<SnapRenderer['say']>[0]);
  const own = r as unknown as { drawFlying(g: unknown, now: number): void };
  const fly = own.drawFlying.bind(r);
  own.drawFlying = (g, now) => { reach.flying = true; fly(g, now); reach.flying = false; };
  const s = createGame(configFromLevel(LEVELS.find((l) => l.id === id)!)); const mind = newMind();
  let now = 1000;
  const frame = () => { shot.word = shot.chip = 0; shot.friends = []; r.draw(s, 1, now); see(); };
  for (let n = 0; n < 3600 && s.status === 'playing'; n++) { botMove(s, mind); const ev = tick(s); now += 1000 / 60; if (ev.length) r.onEvents(ev, s, now); if (n % 2 === 0) frame(); }
  expect(s.status).toBe('won');
  for (let i = 0; i < after; i++) { now += 50; shot.over = []; frame(); }
  return r;
}

// (a crumb's width of it may swing past)
test.each([['u3-8', 360], ['u3-6', 390], ['u2-8', 320], ['u8-8', 390]] as const)('%s on a phone %s wide: what has snapped stays on the screen while it flies', (id, w) => {
  watch(id, w, Math.round(w * 1.6), () => {});
  expect(reach.x0).toBeGreaterThan(-6);
  expect(reach.x1).toBeLessThan(w + 6);
});

test('the two halves are apart a tenth of a second after the break: it snaps, it does not straighten', () => {
  plane();
  const r = new SnapRenderer(document.createElement('canvas'), readPalette(document.body));
  r.resize(1280, 660, 1); r.reset();
  const s = createGame(configFromLevel(LEVELS[0]!)); const mind = newMind();
  let now = 1000; let at = 0;
  const { fly } = r as unknown as { fly: { on: boolean; x: number }[] };
  const where: number[] = [];
  const own = r as unknown as { inside(w: unknown, x: number, turn: number, A: number): number }; const inside = own.inside.bind(r);
  own.inside = (w, x, turn, A) => { where.push(x); return inside(w, x, turn, A); };
  for (let n = 0; n < 900; n++) { botMove(s, mind); const ev = tick(s); now += 1000 / 60; if (ev.length) r.onEvents(ev, s, now); if (ev.some((e) => e.type === 'snap')) at = now; where.length = 0; r.draw(s, 1, now); if (at && now - at >= 95) break; }
  const [left, right] = fly.filter((f) => f.on);
  // (from the break itself: how much further apart their middles are than when it gave)
  expect((where[1]! - where[0]!) - (right!.x - left!.x)).toBeGreaterThan(r.layout.half * 0.3);
});

test('a piece that comes to rest and each of a friend’s bites are heard when they are seen, so nothing sounds on in a pause', () => {
  plane();
  const r = new SnapRenderer(document.createElement('canvas'), readPalette(document.body));
  r.resize(390, 734, 1); r.reset();
  const heard: number[] = []; r.heard = (_kind, bite) => heard.push(bite);
  const s = createGame(configFromLevel(LEVELS[0]!));
  s.input.push = 1;
  let now = 1000; let ev = tick(s);
  for (let n = 0; n < 300 && !ev.some((e) => e.type === 'snap'); n++) { ev = tick(s); now += 1000 / 60; r.draw(s, 1, now); }
  r.onEvents(ev, s, now);
  // (a pause: the picture's clock stands still)
  for (let n = 0; n < 60; n++) r.draw(s, 1, now);
  expect(heard).toEqual([]);
  for (let n = 0; n < 120; n++) r.draw(s, 1, now += 1000 / 60);
  expect(heard).toEqual([0, 1, 2, 3]);
});

test.each([[1280, 660], [360, 530]] as const)('at %sx%s the word of a line’s break and the sign of the next are never on each other', (w, h) => {
  let both = 0; let words = 0;
  watch('u3-8', w, h, () => { if (shot.word > 0.5) words++; both = Math.max(both, Math.min(shot.word, shot.chip)); });
  expect(words).toBeGreaterThan(40);
  expect(both).toBeLessThan(0.55);
});

test.each(['u1-1', 'u2-1', 'u4-1', 'u6-1'].flatMap((id) => [[id, 390, 734], [id, 1280, 660]] as const))('%s at %sx%s: at the end the friends look over the goods, and no light lies on their faces', (id, w, h) => {
  let last: Shot | undefined;
  const r = watch(id, w, h, () => { last = { ...shot }; }, 50);
  const { layout: l, wanted, store } = r as unknown as { layout: SnapRenderer['layout']; wanted: Parameters<SnapRenderer['layout']['goods']>[0]; store: Map<string, { held: unknown[] }> };
  expect(last!.friends).toHaveLength(2);
  for (const f of last!.friends) {
    expect(f.y - f.u * 1.6).toBeGreaterThan(0);
    for (const o of last!.over) if (o.rx > f.u * 1.2) expect(Math.abs(o.x - f.x) < o.rx && Math.abs(o.y - f.y) < o.ry, `a round thing of ${Math.round(o.rx)} over ${Math.round(f.x)}`).toBe(false);
    if (id === 'u4-1') for (const q of wanted) { const at = l.goods(wanted, q); if (Math.abs(at.x - f.x) < at.u * 0.5 && store.get(q)!.held.length > 1) expect(f.y).toBeLessThan(at.y - at.u); }
  }
});

test.each([[1280, 660], [568, 262], [390, 734]] as const)('at %sx%s the cloud with the piece that is asked for never lies on the thing itself', (w, h) => {
  let seen = 0; let low = -Infinity; const { want } = IDEAS; let lay: SnapRenderer['layout'] | undefined;
  // (the cloud's lowest puff, from its middle: how high the piece in it is drawn)
  IDEAS.want = (g, piece, x, foot, A, H, p) => { const high = H * 1.1 + 6; seen++; low = Math.max(low, Math.max(high * 1.24 + 3, foot - high * 1.24) + high * 1.24 - foot); return want(g, piece, x, foot, A, H, p); };
  try { lay = watch('u4-3', w, h, () => {}).layout; } finally { IDEAS.want = want; }
  expect(seen).toBeGreaterThan(40);
  expect(low).toBeLessThan(lay.low ? 10 : 12);
});

test('the sign over a line that waits for the firefly stays under the haze of the bar', () => {
  high.chip = Infinity;
  watch('u6-5', 1280, 656, () => {});
  expect(high.chip).toBeGreaterThan(25);
});
