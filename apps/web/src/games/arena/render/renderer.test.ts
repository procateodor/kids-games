import { beforeAll, describe, expect, it, vi } from 'vitest';
import type { Bleed } from '../../kit/run';
import { botMove } from '../engine/bot';
import { ANIMAL_IDS, GEAR, HATS, LOG_SPOTS, PALETTES, PATTERNS } from '../engine/data';
import { choose, createGame, tick } from '../engine/game';
import { LEVELS, configFromLevel } from '../engine/levels';
import { EMPTY_SAVE, cornerOf } from '../engine/save';
import type { GameEvent, Look } from '../engine/types';
import { POSES, drawContestant, drawGear, drawHat, drawPortrait, lily, newRig, setPose } from './art';
import { readPalette } from './palette';
import { ArenaRenderer, wantOwn, wantSigs } from './renderer';
import { drawOwn, react, setOwn } from '../own';
import { drawSig, setSig } from './sig';
import { drawBackdrop, drawCrowd, drawLog, newFrame, spotX } from './scene';

/** A 2D context that does nothing but note its calls (jsdom has no 2D canvas). */
function fakeContext() {
  const calls: Array<[string, number[]]> = [];
  const ctx = new Proxy({} as Record<string | symbol, unknown>, {
    get: (t, k) => (k in t ? t[k] : (...a: number[]) => { calls.push([String(k), a]); }),
    set: (t, k, v) => { t[k] = v; return true; },
  });
  return { ctx: ctx as unknown as CanvasRenderingContext2D, calls };
}
function fakeCanvas() {
  const f = fakeContext();
  const canvas = { width: 0, height: 0, getContext: () => f.ctx } as unknown as HTMLCanvasElement;
  return { canvas, calls: f.calls };
}
const BLEED: Bleed = { top: 92, right: 0, bottom: 0, left: 0 };
const make = () => { const f = fakeCanvas(); return { r: new ArenaRenderer(f.canvas, readPalette(document.body)), ...f }; };
const bad = (calls: Array<[string, number[]]>) => calls.filter(([, a]) => a.some((n) => typeof n === 'number' && !Number.isFinite(n)));

// (a file apart, asked for by the first renderer)
beforeAll(async () => { await Promise.all([wantSigs(), wantOwn()]); });

describe('The Tournament’s picture', () => {
  // (it did, by the call for the finer drawing: each visit left the last one's two canvases behind, 30 MB on a tablet, and its whole page)
  it('leaves nothing that would hold it once the child has gone', () => {
    const added = vi.spyOn(Set.prototype, 'add');
    make();
    expect(added.mock.calls.filter(([x]) => typeof x === 'function')).toEqual([]);
    added.mockRestore();
  });

  it('lays all nine spots of the log inside the box, clear of the tray, at every shape', () => {
    for (const [w, h, trayB, trayR] of [[390, 660, 250, 0], [1280, 700, 130, 0], [844, 300, 0, 300], [667, 285, 0, 290], [568, 230, 0, 261], [320, 480, 250, 0]] as const) {
      const { r } = make();
      r.resize(w, h, 2, BLEED);
      r.setTray(trayB, trayR);
      const f = r.frame;
      expect(spotX(f, 0) - f.S / 2).toBeGreaterThanOrEqual(-0.5);
      expect(spotX(f, LOG_SPOTS - 1) + f.S / 2).toBeLessThanOrEqual(w - trayR + 0.5);
      // the log and the water under it stay above the tray
      expect(f.logY + f.S * 0.5).toBeLessThanOrEqual(h - trayB + 0.5);
      // the contestants fit between the bars and the log
      expect(f.logY - r.unit * 3.3).toBeGreaterThanOrEqual(0);
      expect(r.unit).toBeGreaterThan(8);
    }
  });

  it('draws through a phone’s turn, when the tray at the side leaves an upright box almost no width for a frame', () => {
    const { r, calls } = make();
    r.resize(390, 752, 2, BLEED);
    r.setTray(0, 304);
    const s = createGame(configFromLevel(LEVELS[0]!, cornerOf(EMPTY_SAVE), 1));
    r.draw(s, 1, 100);
    // (the browser throws on a negative radius, and the rest of the frame is not drawn)
    const radii = calls.filter(([k]) => k === 'roundRect').map(([, a]) => a[4]!);
    expect(radii.length).toBeGreaterThan(10);
    expect(Math.min(...radii)).toBeGreaterThanOrEqual(0);
  });

  it('draws the two large on an upright phone, inside the picture, and farther apart the more spots there are between them', () => {
    for (const [w, h, trayB, trayR, tall] of [[390, 752, 304, 0, 150], [320, 476, 262, 0, 90], [844, 298, 0, 304, 100], [1280, 708, 130, 0, 250]] as const) {
      const { r } = make();
      r.resize(w, h, 2, BLEED);
      r.setTray(trayB, trayR);
      // (a contestant is three units tall, its ears and its hat not counted)
      expect(r.unit * 3, `${w}x${h}`).toBeGreaterThanOrEqual(tall);
      const s = createGame(configFromLevel(LEVELS[0]!, cornerOf(EMPTY_SAVE), 1));
      s.phase = 'choose';
      for (const mine of [0, 3, 7]) {
        let last = 0;
        for (let d = 1; d <= Math.min(5, LOG_SPOTS - 1 - mine); d++) {
          s.side[0].pos = mine; s.side[1].pos = mine + d;
          r.draw(s, 1, 1000);
          const [a, b] = r.stand;
          expect(a - r.unit * 0.8).toBeGreaterThanOrEqual(-0.5);
          expect(b + r.unit * 0.8).toBeLessThanOrEqual(w - trayR + 0.5);
          // side by side they do not cover each other
          expect(b - a).toBeGreaterThanOrEqual(r.unit * 1.3);
          expect(b - a).toBeGreaterThan(last + r.frame.S * 0.3);
          last = b - a;
        }
      }
    }
  });

  it('shows each of the twelve champions’ own moves in its own way: no two alike, and none like a plain push', () => {
    const { ctx, calls } = fakeContext();
    const pal = readPalette(document.body);
    const steps = Array.from({ length: 20 }, (_, i) => i / 20);
    const rig = newRig();
    const trace = (pose: (p: number) => unknown) => JSON.stringify(steps.map((p) => Object.values(pose(p) as object).map((n) => Math.round(Number(n) * 20))));
    const seen = new Set(POSES.map((pose) => trace((p) => setPose(rig, pose, p, 0))));
    const plain = seen.size;
    const air = new Set<string>();
    for (let sig = 0; sig < 12; sig++) {
      seen.add(trace((p) => setSig(rig, sig, p, 0)));
      const from = calls.length;
      for (const p of steps) drawSig(ctx, sig, p, setSig(rig, sig, p, 0), 100, 180, 200, 40, 1, pal, false);
      expect(calls.length, `sig ${sig}`).toBeGreaterThan(from + 10);
      air.add(JSON.stringify(calls.slice(from)));
      // it ends as it began: standing on the log
      expect(setSig(rig, sig, 1, 0)).toMatchObject({ dx: 0, dy: expect.closeTo(0, 1) as number, ball: 0, flip: 0, size: 1 });
    }
    expect(seen.size).toBe(plain + 12);
    expect(air.size).toBe(12);
    expect(bad(calls)).toEqual([]);
  });

  it('shows each of the twelve animals’ own moves in its own way, with the rival’s answer to it, and only finite numbers (D-285)', () => {
    const { ctx, calls } = fakeContext();
    const pal = readPalette(document.body);
    const seen = new Set<string>();
    for (let a = 0; a < ANIMAL_IDS.length; a++) {
      const mine = newRig(); const other = newRig(); const from = calls.length; const poses: number[][] = [];
      for (let i = 0; i <= 30; i++) {
        setOwn(mine, a, i / 30, 0); react(other, a, i / 30, 0);
        poses.push([...Object.values(mine as object), ...Object.values(other as object)].map((n) => Math.round(Number(n) * 20)));
        drawOwn(ctx, a, i / 30, mine, 100, 180, 200, 40, 1, pal, false);
      }
      expect(poses.flat().every(Number.isFinite), ANIMAL_IDS[a]).toBe(true);
      seen.add(JSON.stringify(poses) + JSON.stringify(calls.slice(from)));
      // it ends as it began: standing on the log
      expect(setOwn(mine, a, 1, 0)).toMatchObject({ dx: 0, dy: expect.closeTo(0, 1) as number, ball: 0, flip: 0, size: 1 });
    }
    expect(seen.size).toBe(12);
    expect(bad(calls)).toEqual([]);
  });

  it('keeps the log clear of the lily pad over the tray, and shows the medal only once the flowers have come together (D-285)', () => {
    for (const [w, h, trayB] of [[360, 515, 234], [390, 720, 304], [320, 443, 234]] as const) {
      const { r, calls } = make();
      r.resize(w, h, 2, BLEED);
      r.setTray(trayB, 0);
      const top = h - trayB - 56;
      r.setPad(80, top, 200, 56);
      expect(r.frame.logY + r.frame.S * 0.4, `${w}x${h}`).toBeLessThanOrEqual(top + 1);
      const s = createGame(configFromLevel(LEVELS[7]!, cornerOf(EMPTY_SAVE), 1));
      s.phase = 'choose'; s.turn = 0;
      for (let t = 0; t < 300; t += 16) r.draw(s, 1, 1000 + t);
      expect(r.medal).toBe(false);
      s.flowers = 3;
      for (let t = 0; t < 3000; t += 16) r.draw(s, 1, 2000 + t);
      expect(r.medal).toBe(true);
      s.flowers = 0;
      for (let t = 0; t < 400; t += 16) r.draw(s, 1, 6000 + t);
      expect(r.medal).toBe(false);
      expect(bad(calls)).toEqual([]);
    }
  });

  it('the ring that tells where the own move sends the other is whole in the picture, at the log’s end too', () => {
    for (const [w, h, trayB] of [[360, 515, 234], [390, 720, 304], [320, 350, 228]] as const) for (let pos = 4; pos < LOG_SPOTS; pos++) {
      const { r, calls } = make();
      r.resize(w, h, 2, BLEED); r.setTray(trayB, 0); if (h > 350) r.setPad(80, h - trayB - 56, 200, 56); else { r.setRoof(50); r.setPad(8, h - trayB + 6, 128, 52); }
      const s = createGame(configFromLevel(LEVELS[7]!, cornerOf(EMPTY_SAVE), 1));
      s.phase = 'choose'; s.turn = 0; s.flowers = 3; s.side[0].pos = pos - 1; s.side[1].pos = pos;
      for (let t = 0; t < 3000; t += 16) r.draw(s, 1, 1000 + t);
      const from = calls.length;
      r.draw(s, 1, 4100);
      // (the flat ring: the one ellipse that is wide and low, and drawn twice at one place)
      // (on the water, where the match would end, it is a quarter larger)
      const size = pos + 2 < LOG_SPOTS ? 1 : 1.25;
      const rings = calls.slice(from).filter(([k, a]) => k === 'ellipse' && Math.abs(a[2]! / r.unit / size - 0.645) < 0.03 && Math.abs(a[3]! / r.unit / size - 0.177) < 0.012).map(([, a]) => a);
      expect(rings.length, `${w} ${pos}`).toBeGreaterThanOrEqual(2);
      // (and over the tray's line, not under it)
      for (const a of rings) { expect(a[0]! + a[2]!, `${w} ${pos}`).toBeLessThanOrEqual(w); expect(a[1]! + a[3]!, `${w} ${pos}`).toBeLessThanOrEqual(h - trayB); }
    }
  });

  it('while the medal is being made the rival looks down at it, and where the own move would end the match it glances behind', () => {
    const { r } = make();
    r.resize(390, 720, 2, BLEED); r.setTray(304, 0); r.setPad(80, 360, 200, 56);
    const rig = () => (r as unknown as { rigs: Array<{ flip: number; lean: number; eyes: number }> }).rigs[1]!;
    const s = createGame(configFromLevel(LEVELS[7]!, cornerOf(EMPTY_SAVE), 1));
    s.phase = 'choose'; s.turn = 1; s.flowers = 3; s.bloom = true; s.timeMs = 9000; s.last.n = 3;
    for (let t = 0; t < 1000; t += 16) r.draw(s, 1, 1000 + t);
    expect(rig().lean).toBeGreaterThan(0.1);
    const glances = (pos: number) => {
      s.turn = 0; s.bloom = false; s.side[0].pos = pos - 1; s.side[1].pos = pos;
      let n = 0;
      for (let t = 0; t < 4000; t += 16) { r.draw(s, 1, 3000 + t); n += rig().flip; }
      return n;
    };
    expect(glances(4)).toBe(0);
    expect(glances(LOG_SPOTS - 1)).toBeGreaterThan(40);
    r.reducedMotion = true;
    expect(glances(LOG_SPOTS - 1)).toBe(0);
  });

  it('a nudge takes its balance as it lands, not as it begins: the bar’s number and `struck` wait for it', () => {
    const { r, calls } = make();
    r.resize(390, 660, 2, BLEED);
    let seen = 0;
    for (let seed = 1; seed < 20 && seen < 3; seed++) {
      const s = createGame(configFromLevel(LEVELS[0]!, cornerOf(EMPTY_SAVE), seed));
      r.reset();
      let now = 0;
      const drawn = () => { calls.length = 0; r.draw(s, 1, now += 16); return calls.filter(([k]) => k === 'fillText').map(([, a]) => String(a[0])); };
      for (let i = 0; i < 4000 && s.status === 'playing' && seen < 3; i++) {
        const had = s.side.map((c) => c.balance);
        botMove(s);
        const act = tick(s).find((e) => e.type === 'act');
        if (act?.type !== 'act' || !act.a.ok || !(act.a.force > 0) || act.a.move === 'sig') { drawn(); continue; }
        const o = act.a.who === 0 ? 1 : 0;
        const was = String(Math.round(had[o]!));
        const is = String(Math.max(0, Math.round(s.side[o].balance)));
        if (was === is) continue;
        expect(drawn()).toContain(was);
        expect(r.struck).toBe(false);
        let words: string[] = [];
        for (let k = 0; k < 200 && !r.struck; k++) { tick(s); words = drawn(); }
        expect(words).toContain(is);
        seen++;
      }
    }
    expect(seen).toBe(3);
  });

  it('draws a whole match of every league, move by move, with only finite numbers', () => {
    for (let league = 1; league <= 12; league++) {
      const level = LEVELS[league * 8 - 1]!;
      const { r, calls } = make();
      r.resize(league % 2 ? 390 : 1100, league % 2 ? 640 : 620, 2, BLEED);
      r.setTray(league % 2 ? 240 : 120, 0);
      r.reducedMotion = league % 3 === 0;
      // a champion a little stronger than its rival, so the match runs a while and still ends
      const player = { stats: level.rival.stats.map((n) => Math.round(n * 1.15)) as unknown as typeof level.rival.stats, look: cornerOf(EMPTY_SAVE).look };
      const s = createGame(configFromLevel(level, player, 7 + league));
      let now = 0;
      let seen = 0;
      for (let i = 0; i < 60000 && s.status === 'playing'; i++) {
        botMove(s);
        const events = tick(s) as readonly GameEvent[];
        if (events.length) r.onEvents(events, now);
        now += 1000 / 60;
        if (i % 5 === 0) { r.draw(s, 0.5, now); seen++; }
      }
      expect(s.status).not.toBe('playing');
      r.draw(s, 1, now + 500);
      expect(seen).toBeGreaterThan(20);
      expect(calls.length).toBeGreaterThan(2000);
      expect(bad(calls)).toEqual([]);
      r.reset();
    }
  }, 60_000);

  it('draws the referee’s call: the match ends at its length, the referee comes up and nothing is drawn off the numbers', () => {
    for (const [seed, reduced] of [[1, false], [2, true]] as const) {
      const level = LEVELS[9]!;
      const { r, calls } = make();
      r.resize(844, 300, 2, BLEED);
      r.setTray(0, 300);
      r.reducedMotion = reduced;
      const s = createGame({ ...configFromLevel(level, { stats: level.rival.stats, look: cornerOf(EMPTY_SAVE).look }, seed), limit: 3 });
      let now = 0;
      let before = 0;
      let after = 0;
      for (let i = 0; i < 4000 && s.status === 'playing'; i++) {
        if (s.phase === 'choose' && s.turn === 0 && !s.pick) choose(s, 'rest');
        const events = tick(s) as readonly GameEvent[];
        if (events.length) r.onEvents(events, now);
        now += 1000 / 60;
        const n = calls.length;
        r.draw(s, 0.5, now);
        if (s.out?.cause === 'call') after = calls.length - n; else before = calls.length - n;
      }
      expect(s.out?.cause).toBe('call');
      // the referee and the pennant are more drawing than the frame before the whistle had
      expect(after).toBeGreaterThan(before);
      r.draw(s, 1, now + 400);
      expect(bad(calls)).toEqual([]);
    }
  });

  it('draws every animal in every coat, pattern and pose, with gear, hats and the friends who are champions', () => {
    const { ctx, calls } = fakeContext();
    const pal = readPalette(document.body);
    const rig = newRig();
    for (let animal = 0; animal < ANIMAL_IDS.length; animal++) {
      for (const pose of POSES) {
        for (const p of [0, 0.5, 1]) {
          const look: Look = { animal, palette: animal % PALETTES, pattern: animal % PATTERNS, hat: animal % 14, gear: [animal % 8, (animal + 1) % 8, (animal + 2) % 8, animal % 8, animal % 8, animal % 8] };
          const before = calls.length;
          drawContestant(ctx, look, setPose(rig, pose, p, 1234), 100, 200, 30, animal % 2 ? 1 : -1, pal, 1234, animal);
          expect(calls.length).toBeGreaterThan(before + 10);
        }
      }
    }
    for (const level of LEVELS.filter((l) => l.boss)) drawPortrait(ctx, level.rival.look, 64, pal, 'cheer');
    expect(LEVELS.filter((l) => l.boss && l.rival.look.friend).length).toBeGreaterThan(0);
    for (const g of GEAR) drawGear(ctx, g.slot, g.tier, 48, pal);
    lily(ctx, 10, 10, 20, pal);
    // every hat of the shop has its own drawing
    const hats = HATS.map((h) => { const from = calls.length; drawHat(ctx, h.kind, 52, pal); return JSON.stringify(calls.slice(from)); });
    expect(new Set(hats).size).toBe(HATS.length);
    expect(bad(calls)).toEqual([]);
  });

  it('draws the twelve places, their crowds and the log, moving and still', () => {
    const { ctx, calls } = fakeContext();
    const pal = readPalette(document.body);
    const f = newFrame();
    Object.assign(f, { l: 0, t: -92, r: 800, b: 500, cx: 400, horizon: 150, bankY: 260, logY: 320, waterY: 370, S: 62 });
    const counts: number[] = [];
    for (let league = 1; league <= 12; league++) {
      for (const still of [false, true]) {
        const before = calls.length;
        drawBackdrop(ctx, league, f, pal, 5000, still);
        drawCrowd(ctx, league, f, pal, 5000, 0.5, 0.2, still);
        drawLog(ctx, f, pal, 3, 5);
        if (!still) counts.push(calls.length - before);
      }
    }
    for (const n of counts) expect(n).toBeGreaterThan(60);
    // the places are not one picture twelve times
    expect(new Set(counts).size).toBeGreaterThan(6);
    expect(bad(calls)).toEqual([]);
  });
});
