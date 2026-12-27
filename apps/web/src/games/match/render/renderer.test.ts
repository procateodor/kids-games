import { beforeAll, describe, expect, it, vi } from 'vitest';
import type { Ghost } from '../../kit/duel';
import type { Bleed } from '../../kit/run';
import { botMove } from '../engine/bot';
import { configForEndless, configFromLevel } from '../engine/config';
import { STEP_MS, applyBoosts, atRest, createGame, moveCursor, press, setOff, swap, tick } from '../engine/game';
import { LEVELS, levelById } from '../engine/levels';
import { BEE, CRATE, GOLD, JAR, COL, HIVE, ROW, type GameEvent, type GameState } from '../engine/types';
import { LOOKS } from '../looks';
import { laterComes } from '../come';
import { readPalette } from './palette';
import { MatchRenderer } from './renderer';

/** A canvas whose 2D context does nothing but note its calls (jsdom has no 2D canvas). */
function fakeCanvas() {
  const calls: Array<[string, unknown[]]> = [];
  const ctx = new Proxy({} as Record<string | symbol, unknown>, {
    get: (t, k) => (k in t ? t[k] : (...a: unknown[]) => { calls.push([String(k), a]); }),
    set: (t, k, v) => { t[k] = v; return true; },
  });
  const canvas = { width: 0, height: 0, getContext: () => ctx } as unknown as HTMLCanvasElement;
  return { canvas, calls };
}
beforeAll(async () => { vi.stubGlobal('Path2D', class {}); await laterComes; });
const BLEED: Bleed = { top: 92, right: 0, bottom: 104, left: 0 };
const make = () => { const f = fakeCanvas(); return { r: new MatchRenderer(f.canvas, readPalette(document.body)), ...f }; };
const level = (id: string) => createGame(configFromLevel(levelById(id)!));

/** The second canvases a picture is kept on get a 2D context too (it notes the names of its calls in `kept`). */
function keepPictures() {
  const kept: string[] = [];
  const spy = vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(() => new Proxy({} as Record<string | symbol, unknown>, {
    get: (t, k) => (k in t ? t[k] : () => { kept.push(String(k)); }),
    set: (t, k, v) => { t[k] = v; return true; },
  }) as never);
  return { kept, stop: () => spy.mockRestore() };
}

it('paints the orchard once, and anew only for another size or theme', () => {
  const pictures = keepPictures();
  const { r } = make();
  const s = level('u1-1');
  r.resize(1280, 690, 1, BLEED);
  r.draw(s, 1, 16);
  const paints = () => { const n = pictures.kept.filter((k) => k === 'fillRect').length; pictures.kept.length = 0; return n; };
  expect(paints()).toBeGreaterThan(0);
  for (let i = 2; i < 30; i++) r.draw(s, 1, i * 16);
  expect(paints()).toBe(0);
  for (const change of [() => r.resize(900, 690, 1, BLEED), () => r.setPalette(readPalette(document.body), 'sans-serif')]) {
    change();
    r.draw(s, 1, 500);
    expect(paints()).toBeGreaterThan(0);
  }
  pictures.stop();
});

describe('the Orchard’s picture', () => {
  it('has a light of its own in each chapter, by day and by night, and keeps it when the theme changes (D-205)', () => {
    for (const theme of ['light', 'dark']) {
      document.documentElement.classList.toggle('dark', theme === 'dark');
      const seen = new Set<unknown>();
      for (const id of ['u1-1', 'u2-1', 'u3-1']) {
        const { r, canvas } = make();
        r.resize(390, 600, 1);
        r.setPalette(readPalette(document.body), 'sans-serif');
        const s = createGame(configFromLevel(LEVELS.find((l) => l.id === id)!));
        const backs: unknown[] = [];
        const ctx = canvas.getContext('2d') as unknown as Record<string, unknown>;
        ctx.fillRect = () => { backs.push(ctx.fillStyle); };
        r.draw(s, 1, 16);
        r.setPalette(readPalette(document.body), 'sans-serif');
        const first = backs[0];
        backs.length = 0;
        r.draw(s, 1, 32);
        expect(first).toBeTruthy();
        expect(backs[0]).toBe(first);
        seen.add(first);
      }
      expect(seen.size).toBe(3);
    }
    document.documentElement.classList.remove('dark');
  });

  it('fits the whole crate in the box at any shape, centred, and finds the cell under a pointer', () => {
    for (const id of ['u1-1', 'u2-5', 'u3-8']) {
      const s = level(id);
      for (const [w, h] of [[390, 600], [844, 300], [1024, 700], [1920, 980], [320, 480]] as const) {
        const { r } = make();
        r.resize(w, h, 2, BLEED);
        r.reset(s);
        expect(r.x0, `${id} ${w}`).toBeGreaterThanOrEqual(0);
        expect(r.y0, `${id} ${w}`).toBeGreaterThanOrEqual(0);
        expect(r.x0 + s.w * r.unit).toBeLessThanOrEqual(w);
        expect(r.y0 + s.h * r.unit).toBeLessThanOrEqual(h);
        expect(r.x0 + (s.w * r.unit) / 2).toBeCloseTo(w / 2);
        expect(r.cellAt(r.x0 + 1, r.y0 + 1)).toBe(0);
        expect(r.cellAt(r.x0 + s.w * r.unit - 1, r.y0 + s.h * r.unit - 1)).toBe(s.w * s.h - 1);
        expect(r.cellAt(r.x0 + r.unit * 1.5, r.y0 + r.unit * 2.5)).toBe(2 * s.w + 1);
        expect(r.cellAt(r.x0 - 2, r.y0 + 5)).toBe(-1);
        expect(r.cellAt(r.x0 + 5, r.y0 + s.h * r.unit + 2)).toBe(-1);
      }
    }
  });

  it('keeps a finger-sized cell on the smallest phone held upright, even for the widest crate', () => {
    for (const id of ['u1-1', 'u2-1', 'u3-5', 'u3-8']) {
      const { r } = make();
      r.resize(390, 600, 3, BLEED);
      r.reset(level(id));
      expect(r.unit, id).toBeGreaterThanOrEqual(44);
    }
  });

  it('lays the crate out by the box alone, whatever the margin, and paints the orchard to the screen’s edges', () => {
    const s = level('u1-1');
    const a = make(); a.r.resize(390, 560, 2); a.r.reset(s);
    const b = make(); b.r.resize(390, 560, 2, BLEED); b.r.reset(s);
    expect(b.r.unit).toBe(a.r.unit);
    expect([b.r.x0, b.r.y0]).toEqual([a.r.x0, a.r.y0]);
    expect([b.canvas.width, b.canvas.height]).toEqual([780, (560 + 92 + 104) * 2]);
    b.r.draw(s, 1, 16);
    expect(b.calls.find(([k]) => k === 'setTransform')![1]).toEqual([2, 0, 0, 2, 0, 92 * 2]);
    expect(b.calls.some(([k, v]) => k === 'fillRect' && v[0] === 0 && v[1] === -92 && v[2] === 390 && v[3] === 560 + 92 + 104)).toBe(true);
  });

  it('writes nothing but numbers on the picture', () => {
    const { r, calls } = make();
    r.resize(1280, 700, 1);
    for (const id of ['u1-3', 'u1-7', 'u3-8']) {
      const s = level(id);
      r.reset(s);
      let now = 0;
      for (let i = 0; i < 60 * 20 && s.status === 'playing'; i++) {
        botMove(s);
        const ev = tick(s);
        now += 1000 / 60;
        if (ev.length) r.onEvents(ev, s, now);
        if (i % 5 === 0) r.draw(s, 0.5, now);
      }
    }
    const texts = calls.filter(([k]) => k === 'fillText' || k === 'strokeText').map(([, a]) => String(a[0]));
    expect(texts.length).toBeGreaterThan(10);
    for (const text of texts) expect(text).toMatch(/^[+×]?\d+$/);
  });

  // (one test a run: the eight of them in one ran out of its time on a busy machine)
  const RUNS = LOOKS.map((l, n) => [l.id, n] as const);
  describe.each([['with motion', false], ['without motion', true]] as const)('%s', (_, still) => {
    it.each(RUNS)('draws a whole run in the look %s, every special and every phase', (look, n) => {
      const { r, calls } = make();
      r.reducedMotion = still;
      r.setLook(look);
      const sizes = [[390, 600], [844, 300], [1280, 700], [1920, 980]] as const;
      r.resize(sizes[n]![0], sizes[n]![1], 1, BLEED);
      const s = n === 0 ? createGame(configForEndless('turbo', 4)) : n === 1 ? level('u3-8') : n === 2 ? level('u2-4') : level('u3-4');
      if (n === 0) applyBoosts(s, ['hints', 'double', 'chance']);
      r.setPalette(readPalette(document.body), 'sans-serif');
      r.reset(s);
      const seen = new Set<string>();
      let now = 0;
      for (let i = 0; i < 60 * 150 && s.status === 'playing'; i++) {
        botMove(s);
        const ev = tick(s);
        seen.add(s.phase);
        for (const e of ev) seen.add(e.type);
        now += 1000 / 60;
        if (ev.length) r.onEvents(ev, s, now);
        if (i % 4 === 0) r.draw(s, 0.5, now);
      }
      r.draw(s, 1, now + 16);
      expect(calls.length).toBeGreaterThan(5000);
      expect(calls.some(([k]) => k === 'roundRect')).toBe(true);
      expect(calls.some(([k]) => k === 'drawImage' || k === 'arc')).toBe(true);
      for (const phase of ['idle', 'swap', 'clear', 'fall']) expect(seen.has(phase), `${look} ${phase}`).toBe(true);
      expect(seen.has('made') || seen.has('blast'), look).toBe(true);
    });
  });

  describe('lets a helper be seen as it is born (D-282)', () => {
    /** The first hinted swap of a level, up to the clearing it starts. */
    const birth = (id: string, a: number, b: number) => {
      const { r, calls } = make();
      r.resize(390, 600, 1, BLEED);
      const s = level(id);
      r.reset(s);
      swap(s, a, b);
      let now = 1000;
      const step = () => { const ev = tick(s); now += STEP_MS; if (ev.length) r.onEvents(ev, s, now); r.draw(s, 1, now); return ev; };
      while (s.phase !== 'clear') step();
      return { r, s, step, calls, clock: () => now, flights: () => r['flights'].filter((f) => f.on) };
    };

    it('what the goal asked for leaves out of it, one after another, once it has landed; none before', () => {
      const { r, s, step, clock, flights } = birth('u1-7', 19, 25);
      const start = clock();
      const at = s.plan!.spawns[0]!.i;
      expect(s.plan!.spawns[0]!.kind).toBe(BEE);
      expect(flights()).toHaveLength(4);
      for (const f of flights()) { expect(f.cell).toBe(at); expect(f.born).toBeGreaterThanOrEqual(start + 25 * STEP_MS); }
      expect(new Set(flights().map((f) => f.born)).size).toBe(4);
      while (s.phase === 'clear') step();
      // it has fallen a row or two meanwhile: they leave from where it stands
      const now = s.kind.indexOf(BEE);
      expect(now).toBeGreaterThanOrEqual(at);
      for (const f of flights()) expect(f.cell).toBe(now);
      while (clock() < start + 27 * STEP_MS) step();
      const first = flights().find((f) => f.cell < 0)!;
      expect(first.x0).toBe(r['cx'](now));
      expect(Math.abs(first.y0 - r['cy'](now))).toBeLessThan(r.unit / 2);
    });

    it('the points and their star wait as long, and are not lost when the next match comes sooner', () => {
      const { r, s, step, clock, flights } = birth('u1-3', 14, 20);
      const start = clock();
      expect(r['owed'].at - r['clock']).toBeGreaterThan(24);
      expect(flights()).toHaveLength(1);
      expect(flights()[0]!.born).toBeGreaterThanOrEqual(start + 25 * STEP_MS);
      const add = vi.spyOn(r['pops'], 'add');
      step();
      r.onEvents([{ type: 'clear', at: 0, points: 60, cascade: 2, count: 3 }], s, clock());
      expect(add).toHaveBeenCalledTimes(1);
      expect(add.mock.calls[0]![2]).toBe(s.plan!.count * 10);
    });

    it('a plain match flies to the goal at once, as ever', () => {
      const { clock, flights } = birth('u1-1', 15, 16);
      expect(flights().length).toBeGreaterThan(0);
      for (const f of flights()) { expect(f.cell).toBe(-1); expect(f.born).toBeLessThan(clock() + 200); }
    });
  });

  it('keeps the fruit of the helper a bee carries, or many bees do', () => {
    for (const [other, kind] of [[JAR, 1], [ROW, 3]] as const) for (const flier of [BEE, HIVE]) {
      const { r } = make();
      r.resize(390, 600, 1);
      const s = level('u3-7');
      r.reset(s);
      s.kind[23] = flier; s.special[23] = 0; s.kind[22] = kind; s.special[22] = other;
      swap(s, 23, 22);
      for (let n = 0; n < 40 && s.phase !== 'clear'; n++) { const ev = tick(s); if (ev.length) r.onEvents(ev, s, n * 16); }
      const actors = r['shows']!['actors'].filter((a) => a.on);
      expect(actors[0]!.kind, `${flier} ${other}`).toBe(kind);
      // (and where it is set down it is still that fruit's)
      if (flier === BEE) expect(actors.find((a) => a.b.fx === other)!.kind).toBe(kind);
    }
  });

  it('shows with a finger how a helper is set off, until one has been', () => {
    for (const still of [false, true]) {
      const { r, calls } = make();
      r.reducedMotion = still;
      r.resize(390, 600, 1);
      const s = level('u1-3');
      r.reset(s);
      const arcs = (g: GameState) => { calls.length = 0; for (let now = 0; now < 1700; now += 100) r.draw(g, 1, now); return calls.filter(([k, a]) => k === 'fill' && a.length === 1).length; };
      expect(arcs(s)).toBe(0);
      s.special[20] = ROW;
      s.hintA = s.hintB = 20;
      expect(arcs(s)).toBeGreaterThan(0);
      setOff(s, 20);
      for (let n = 0; n < 900 && (n === 0 || !atRest(s)); n++) tick(s);
      s.hintA = s.hintB = 20;
      expect(arcs(s)).toBe(0);
    }
  });

  it('shows the cursor, the piece picked up, a hint, a swap bumped back, a shuffle and each special without a run', () => {
    for (const still of [false, true]) {
      const { r, calls } = make();
      r.reducedMotion = still;
      r.resize(700, 700, 2);
      const s = level('u3-6');
      r.reset(s);
      const fruit = s.kind.findIndex((k) => k >= 0 && k < HIVE);
      s.special[fruit] = ROW;
      s.special[fruit + 1] = COL;
      s.special[fruit + 2] = JAR;
      s.kind[fruit + 3] = HIVE;
      moveCursor(s, 1, 0);
      press(s);
      r.draw(s, 0, 100);
      moveCursor(s, 0, 1);
      // a hint, drawn through its whole beat
      s.hintA = fruit; s.hintB = fruit + 1;
      for (let now = 0; now < 1600; now += 100) r.draw(s, 0.5, now);
      // a swap that is no move
      swap(s, 0, 1);
      const events: GameEvent[] = [...tick(s)];
      r.onEvents(events, s, 2000);
      for (let i = 0; i < 20; i++) { tick(s); r.draw(s, 0.5, 2000 + i * 16); }
      // a shuffle, both halves
      s.phase = 'shuffle'; s.phaseLen = 48;
      for (const step of [4, 24, 40]) { s.phaseStep = step; r.draw(s, 0.5, 3000 + step); }
      s.phase = 'idle';
      // every blast there is, a goal reached, bonus points and the end
      r.onEvents([
        { type: 'blast', i: 10, fx: ROW, size: 0, turn: 0, at: 6, n: 1 }, { type: 'blast', i: 10, fx: COL, size: 0, turn: 0, at: 6, n: 1 }, { type: 'blast', i: 10, fx: JAR, size: 0, turn: 0, at: 6, n: 1 }, { type: 'blast', i: 10, fx: 4, size: 0, turn: 0, at: 6, n: 1 }, { type: 'blast', i: 10, fx: 5, size: 0, turn: 0, at: 6, n: 1 },
        { type: 'made', i: 12, special: JAR }, { type: 'crate', i: 44 }, { type: 'goal', index: 0 }, { type: 'bonus', left: 3, points: 50 },
        { type: 'clear', at: 10, points: 12345, cascade: 3, count: 9 }, { type: 'won' },
      ], s, 4000);
      for (let now = 4000; now < 4500; now += 50) r.draw(s, 0.5, now);
      s.status = 'lost';
      r.draw(s, 1, 5000);
      s.status = 'won';
      r.draw(s, 1, 5100);
      expect(calls.some(([k]) => k === 'stroke')).toBe(true);
      expect(calls.filter(([k]) => k === 'fillText').length).toBeGreaterThan(0);
    }
  });

  it('paints what lies in a crate before anything has touched it: the little crates’ planks, the leaves, the golden fruit', () => {
    for (const id of ['u3-3', 'u3-6', 'u3-8']) {
      const count = (what: string, change: (s: GameState) => void) => {
        const { r, calls } = make();
        const s = level(id);
        change(s);
        r.resize(390, 600, 1);
        r.reset(s);
        // (a while after the start: nothing on its way any more)
        r.draw(s, 1, 16);
        calls.length = 0;
        r.draw(s, 1, 5000);
        return calls.filter((c) => c[0] === what).length;
      };
      const as = () => {};
      const boxes = level(id).kind.filter((k) => k === CRATE).length;
      expect(boxes, id).toBeGreaterThan(0);
      // two planks and two straps each
      expect(count('fillRect', as) - count('fillRect', (s) => s.kind.forEach((k, i) => { if (k === CRATE) s.kind[i] = -1; })), id).toBe(boxes * 4);
      const leaves = level(id).leavesLeft;
      expect(count('quadraticCurveTo', as) - count('quadraticCurveTo', (s) => s.leaf.fill(0)), id).toBe(leaves * 2);
    }
    const s = level('u3-6');
    const gold = s.special.indexOf(GOLD);
    expect(gold).toBeGreaterThanOrEqual(0);
    const { r, calls } = make();
    r.resize(390, 600, 1);
    r.reset(s);
    const drawn = () => { calls.length = 0; r.draw(s, 1, 5000); return calls.length; };
    const with1 = drawn();
    s.special[gold] = 0;
    expect(with1).toBeGreaterThan(drawn());
  });

  it('takes a little crate out of the picture once it has been hit, and has it back in a new run', () => {
    const { r, calls } = make();
    const s = level('u3-3');
    const i = s.kind.indexOf(CRATE);
    r.resize(390, 600, 1);
    r.reset(s);
    const planks = () => { calls.length = 0; r.draw(s, 1, 16); return calls.filter((c) => c[0] === 'fillRect').length; };
    const all = planks();
    (r as unknown as { hitAt: Float64Array }).hitAt[i] = -20;
    expect(planks()).toBe(all - 4);
    r.reset(s);
    expect(planks()).toBe(all);
  });

  it('draws every crate of the adventure at rest on a phone and on a wide screen', () => {
    for (const l of LEVELS) {
      for (const [w, h] of [[390, 600], [844, 300]] as const) {
        const { r, calls } = make();
        r.resize(w, h, 2, BLEED);
        const s = createGame(configFromLevel(l));
        r.reset(s);
        r.draw(s, 0, 500);
        expect(calls.length, l.id).toBeGreaterThan(100);
      }
    }
  });
});

describe('the other child’s twig, where two play at once', () => {
  const seen = (picked: number, hop: number, [w, h]: readonly [number, number] = [512, 655], leaves = 0) => {
    const { r } = make();
    r.resize(w, h, 1);
    const drawn: { x: number; y: number; r: number; look: string }[] = [];
    const now = [picked, hop];
    const other = { now, was: now, share: 1, at: (i: number) => now[i]!, shape: () => {}, band: () => {}, mark: () => {},
      figure: (_c: unknown, x: number, y: number, reach: number, look: string) => { drawn.push({ x, y, r: reach, look }); } } as unknown as Ghost;
    const s = createGame(configForEndless('calm', 4));
    s.leavesLeft = leaves;
    r.draw(s, 1, 1000, other);
    return { r, drawn };
  };
  it('grows as they pick and never fills, and stays off the crate and the leaves’ token at every size', () => {
    for (const box of [[512, 655], [384, 560], [768, 400], [1024, 300], [800, 520]] as const) {
      let last = -1;
      for (const picked of [0, 10, 40, 100, 200, 500]) {
        const { r, drawn } = seen(picked, 0.5, box, 3);
        const fruit = drawn.filter((d) => d.look === 'fruit').length;
        expect(fruit).toBeGreaterThanOrEqual(last);
        expect(fruit).toBeLessThan(10);
        last = fruit;
        expect(drawn.at(-1)!.look).toBe('glad');
        const wide = box[0] > box[1] * 1.4;
        for (const d of drawn) {
          expect(r.cellAt(d.x, d.y)).toBe(-1);
          // beside the crate, or in the strip over it and left of the middle, where the token stands
          if (wide) expect(d.x + d.r).toBeLessThan(r.x0); else { expect(d.y + d.r).toBeLessThan(r.y0); expect(d.x + d.r).toBeLessThan(box[0] / 2 - 50); }
        }
      }
      expect(last).toBeGreaterThan(8);
    }
    expect(seen(0, 0).drawn.map((d) => d.look)).toEqual(['mimi']);
  });
});
