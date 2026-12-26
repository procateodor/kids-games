import { beforeAll, describe, expect, it, vi } from 'vitest';
import type { Bleed } from '../../kit/run';
import { botMove } from '../engine/bot';
import { configFromLevel } from '../engine/config';
import { STEP_MS, TURN_STEPS, act, createGame, dropInto, hover, inReach, lift, moveCursor, putDown, rightBin, setCols, tick } from '../engine/game';
import { LEVELS, levelById } from '../engine/levels';
import type { GameEvent, GameState } from '../engine/types';
import { LOOKS, type LookId } from '../looks';
import { readPalette } from './palette';
import { TidyRenderer } from './renderer';
import { placesOf } from './row';

// whole levels are drawn step by step here: more than vitest's five seconds on a busy machine
vi.setConfig({ testTimeout: 120_000 });

// jsdom has no 2D canvas: the foods' sprites stay blank, and the picture is drawn on the canvas below
beforeAll(() => {
  // (nor a Path2D: what is seen from the window is made of them)
  globalThis.Path2D ??= class {} as unknown as typeof Path2D;
  HTMLCanvasElement.prototype.getContext = (() => null) as unknown as typeof HTMLCanvasElement.prototype.getContext;
});

/** A canvas whose 2D context does nothing but note its calls, and any number handed to it that is not one. */
function fakeCanvas() {
  const calls: Array<[string, unknown[]]> = [];
  const bad: string[] = [];
  const ctx = new Proxy({} as Record<string | symbol, unknown>, {
    get: (t, k) => (k in t ? t[k] : (...a: unknown[]) => {
      calls.push([String(k), a]);
      if (a.some((v) => typeof v === 'number' && !Number.isFinite(v))) bad.push(`${String(k)}(${a.join(', ')})`);
    }),
    set: (t, k, v) => {
      if (typeof v === 'number' && !Number.isFinite(v)) bad.push(`${String(k)} = ${v}`);
      t[k] = v;
      return true;
    },
  });
  const canvas = { width: 0, height: 0, getContext: () => ctx } as unknown as HTMLCanvasElement;
  return { canvas, calls, bad };
}
const BLEED: Bleed = { top: 92, right: 0, bottom: 0, left: 0 };
const make = () => { const f = fakeCanvas(); return { r: new TidyRenderer(f.canvas, readPalette(document.body)), ...f }; };
const game = (id: string, seed?: number): GameState => createGame(configFromLevel(levelById(id)!, seed));
/** Everything goes where it belongs at once, and the pause before the next round passes. */
function nextRound(s: GameState, each?: (events: readonly GameEvent[], i: number) => void): void {
  for (const t of [...s.things]) { s.bins[rightBin(s, t)]!.pile.push(t); s.things.splice(s.things.indexOf(t), 1); }
  for (let i = 0; i <= TURN_STEPS + 1; i++) { const e = tick(s); each?.(e, i); }
}

/** The boards the game is played on: a phone upright and sideways, a small phone, a tablet both ways, a desktop. */
const BOXES = [[390, 700], [844, 300], [320, 470], [768, 900], [1024, 680], [1280, 700], [667, 290]] as const;

describe('The Pantry’s picture', () => {
  it('lays the things and the containers inside the box, apart from each other, at any shape, in every level', () => {
    for (const [w, h] of BOXES) {
      const { r } = make();
      r.resize(w, h, 1);
      for (const def of LEVELS) {
        const s = createGame(configFromLevel(def, 3));
        for (let round = 0; round < def.rounds.length; round++) {
          const things = s.things;
          const boxes = s.bins.map((_, i) => r.binBox(s, i));
          const rim = Math.min(...boxes.map((b) => b.y));
          boxes.forEach((b, i) => {
            expect(b.x, def.id).toBeGreaterThanOrEqual(0);
            expect(b.x + b.w, def.id).toBeLessThanOrEqual(w);
            expect(b.y + b.h, def.id).toBeLessThanOrEqual(h);
            if (i) expect(b.x, def.id).toBeGreaterThanOrEqual(boxes[i - 1]!.x + boxes[i - 1]!.w);
          });
          expect(r.cell, def.id).toBeGreaterThanOrEqual(40);
          if (s.shelf === 0) {
            const spots = things.map((t) => r.thingSpot(s, t));
            for (const p of spots) {
              expect(p.x - p.r, def.id).toBeGreaterThanOrEqual(0);
              expect(p.x + p.r, def.id).toBeLessThanOrEqual(w);
              expect(p.y - p.r, def.id).toBeGreaterThan(0);
              // no thing lies on a container
              expect(p.y + p.r, def.id).toBeLessThan(rim);
            }
            // each has its own place, and they do not touch
            for (let i = 0; i < spots.length; i++) for (let j = i + 1; j < spots.length; j++) {
              expect(Math.hypot(spots[i]!.x - spots[j]!.x, spots[i]!.y - spots[j]!.y), def.id).toBeGreaterThanOrEqual(spots[i]!.r + spots[j]!.r);
            }
          } else {
            // on the shelf a thing rides between the two ends, above the containers
            for (const t of things) { t.x = 0.5; const p = r.thingSpot(s, t); expect(p.y + p.r, def.id).toBeLessThan(rim); expect(p.y - p.r, def.id).toBeGreaterThan(0); }
            const [a, b] = things;
            // where a hand first and last reaches it, all of it is on the screen
            a!.x = 0.02; b!.x = 0.98;
            const first = r.thingSpot(s, a!);
            const last = r.thingSpot(s, b!);
            expect(first.x - first.r, def.id).toBeGreaterThanOrEqual(0);
            expect(last.x + last.r, def.id).toBeLessThanOrEqual(w);
          }
          // on to the next round's layout
          nextRound(s);
        }
      }
    }
  });

  it('gives small fingers big things and wide containers on a phone', () => {
    const { r } = make();
    r.resize(390, 700, 1);
    for (const def of LEVELS) {
      const s = createGame(configFromLevel(def, 9));
      // a place on the table is 64 CSS px and more; with four containers each is 88 px wide and more
      r.thingSpot(s, s.things[0]!);
      expect(r.cell, def.id).toBeGreaterThanOrEqual(64);
      const narrow = Math.min(...s.bins.map((b, i) => (b.rule.size >= 0 && b.rule.hue < 0 && b.rule.shape < 0 && b.rule.food < 0 ? Infinity : r.binBox(s, i).w)));
      if (narrow !== Infinity) expect(narrow, def.id).toBeGreaterThanOrEqual(88);
    }
    const land = make().r;
    land.resize(844, 300, 1);
    for (const id of ['u1-1', 'u2-8', 'u8-8']) {
      const s = game(id);
      land.thingSpot(s, s.things[0]!);
      expect(land.cell).toBeGreaterThanOrEqual(64);
    }
  });

  it('says what lies under a finger: a thing, a container, or neither', () => {
    for (const [w, h] of BOXES) {
      const { r } = make();
      r.resize(w, h, 1);
      const s = game('u1-5', 3);
      expect(s.bins).toHaveLength(4);
      for (const t of s.things) {
        const p = r.thingSpot(s, t);
        expect(r.thingAt(s, p.x, p.y)).toBe(t.id);
        // a little off its middle still takes it
        expect(r.thingAt(s, p.x + p.r * 0.6, p.y - p.r * 0.6)).toBe(t.id);
        expect(r.binAt(s, p.x, p.y)).toBe(-1);
      }
      s.bins.forEach((_, i) => {
        const b = r.binBox(s, i);
        expect(r.binAt(s, b.x + b.w / 2, b.y + b.h / 2)).toBe(i);
        expect(r.binAt(s, b.x + 2, h - 1)).toBe(i);
        expect(r.thingAt(s, b.x + b.w / 2, b.y + b.h * 0.7)).toBe(-1);
        // a thing dragged over it is over it though the finger is still below its rim, and when the finger is on it
        expect(r.binUnder(s, b.x + b.w / 2, b.y + b.h / 2)).toBe(i);
      });
      expect(r.binAt(s, w / 2, 4)).toBe(-1);
      expect(r.thingAt(s, 1, 1)).toBe(-1);
      expect(r.binUnder(s, w / 2, 4)).toBe(-1);
    }
  });

  it('on the shelf only a thing in view is under a finger', () => {
    const { r } = make();
    r.resize(390, 700, 1);
    const s = game('u3-1', 3);
    expect(s.shelf).toBeGreaterThan(0);
    const first = s.things[0]!;
    const hidden = r.thingSpot(s, first);
    expect(r.thingAt(s, hidden.x, hidden.y)).toBe(-1);
    while (!inReach(s, first)) tick(s);
    const p = r.thingSpot(s, first);
    expect(r.thingAt(s, p.x, p.y)).toBe(first.id);
    expect(r.cols).toBe(1);
  });

  it('draws the cloth out to another round’s places, and does not put another one there between two frames', () => {
    for (const still of [false, true]) {
      const { r } = make();
      r.reducedMotion = still;
      r.resize(390, 700, 1);
      const mat = () => (Reflect.get(r, 'mat') as number[])[2]!;
      const s = LEVELS.map((l) => game(l.id)).find((q) => q.slots >= 6 && !q.shelf)!;
      r.draw(s, 1, 0);
      const wide = mat();
      s.slots = 1;
      r.draw(s, 1, 16);
      const first = mat();
      for (let now = 32; now < 700; now += 16) r.draw(s, 1, now);
      const last = mat();
      expect(last).toBeLessThan(wide - 40);
      if (still) expect(first).toBe(last); else expect(wide - first).toBeLessThan((wide - last) / 2);
      r.resize(390, 700, 1);
      r.draw(s, 1, 716);
      expect(mat()).toBe(last);
    }
  });

  it('tells the keys how many columns the table has', () => {
    const { r } = make();
    r.resize(390, 700, 1);
    const s = game('u2-6', 1);
    r.thingSpot(s, s.things[0]!);
    expect(r.cols).toBeGreaterThanOrEqual(2);
    expect(r.cols * Math.ceil(s.slots / r.cols)).toBeGreaterThanOrEqual(s.slots);
    const wide = make().r;
    wide.resize(1280, 700, 1);
    wide.thingSpot(s, s.things[0]!);
    expect(wide.cols).toBeGreaterThan(r.cols);
  });

  it('lays the play out by the box alone, whatever the margin, and paints the pantry to the screen’s edges', () => {
    const a = make(); a.r.resize(390, 600, 2);
    const b = make(); b.r.resize(390, 600, 2, BLEED);
    const s = game('u1-8', 4);
    expect(b.r.thingSpot(s, s.things[3]!)).toEqual(a.r.thingSpot(s, s.things[3]!));
    expect(b.r.binBox(s, 1)).toEqual(a.r.binBox(s, 1));
    expect([b.canvas.width, b.canvas.height]).toEqual([780, (600 + 92) * 2]);
    b.r.draw(s, 1, 16);
    expect(b.calls.find(([k]) => k === 'setTransform')![1]).toEqual([2, 0, 0, 2, 0, 92 * 2]);
    expect(b.calls.some(([k, v]) => k === 'fillRect' && v[0] === 0 && v[1] === -92 && v[2] === 390 && v[3] === 600 + 92)).toBe(true);
    expect(b.bad).toEqual([]);
  });

  it('draws whole levels in every look, with and without motion, upright and sideways, and never a number that is not one', () => {
    const ids = ['u1-8', 'u2-8', 'u3-4', 'u4-5', 'u4-8', 'u8-8'];
    let n = 0;
    for (const look of LOOKS) {
      for (const [w, h] of [[390, 700], [844, 300]] as const) {
        const id = ids[n % ids.length]!;
        const still = n++ % 2 === 1;
        const { r, bad, calls } = make();
        r.reducedMotion = still;
        r.setLook(look.id as LookId);
        r.setPalette(readPalette(document.body), 'sans-serif');
        r.resize(w, h, 2, BLEED);
        const s = game(id, 5);
        let now = 0;
        const seen = new Set<string>();
        while (s.status === 'playing' && s.step < 60_000) {
          if (r.cols !== s.cols) setCols(s, r.cols);
          botMove(s);
          const events: readonly GameEvent[] = tick(s);
          for (const e of events) seen.add(e.type);
          now += STEP_MS;
          r.onEvents(events, s, now);
          if (s.step % 3 === 0) { calls.length = 0; r.draw(s, 0.5, now); }
        }
        expect(s.status, id).toBe('won');
        for (let i = 0; i < 20; i++) { now += 50; r.draw(s, 1, now); }
        expect(bad, `${id} ${look.id}`).toEqual([]);
        expect(seen.has('sorted') && seen.has('round') && seen.has('won')).toBe(true);
        expect(calls.length).toBeGreaterThan(50);
        r.reset();
        r.draw(game(id), 0, now);
        expect(bad).toEqual([]);
      }
    }
    expect(n).toBe(8);
  });

  it('draws what hands do: a thing dragged, tapped, chosen by the keys, put wrong, hinted and put back', () => {
    for (const still of [false, true]) {
      const { r, bad } = make();
      r.reducedMotion = still;
      r.resize(390, 700, 1);
      const s = game('u2-3', 2);
      let now = 0;
      const frame = (n = 4) => { for (let i = 0; i < n; i++) { const e = tick(s); now += STEP_MS; r.onEvents(e, s, now); r.draw(s, 0.3, now); } };
      frame();
      const t = s.things[0]!;
      const p = r.thingSpot(s, t);
      lift(s, t.id);
      r.dragTo(p.x, p.y);
      frame();
      const box = r.binBox(s, 0);
      r.dragTo(box.x + box.w / 2, box.y + 10);
      hover(s, r.binUnder(s, box.x + box.w / 2, box.y + 10));
      expect(s.over).toBe(0);
      frame();
      r.dragEnd();
      putDown(s);
      frame(12);
      // twice wrong: it shakes and hops back, and the right container glows when it is lifted again
      const wrong = (rightBin(s, t) + 1) % s.bins.length;
      for (let i = 0; i < 2; i++) { lift(s, t.id); dropInto(s, wrong); frame(8); }
      lift(s, t.id);
      frame(8);
      dropInto(s, rightBin(s, t));
      frame(8);
      // the keys: the ring, then a thing in hand over the chosen container
      moveCursor(s, 1, 0);
      frame();
      act(s);
      moveCursor(s, 1, 0);
      frame(8);
      act(s);
      frame(30);
      expect(bad).toEqual([]);
    }
  });

  it('a thing its container does not take bounces off the shut lid, seen over the containers, and flies home; taken on its way it comes from where it is', () => {
    const { r, calls, bad } = make();
    r.resize(390, 700, 1);
    const s = game('u1-1');
    const t = s.things[0]!;
    const home = r.thingSpot(s, t);
    const wrong = (rightBin(s, t) + 1) % s.bins.length;
    const box = r.binBox(s, wrong);
    const refuse = (now: number) => { lift(s, t.id); r.onEvents(tick(s), s, now); r.draw(s, 1, now); dropInto(s, wrong); r.onEvents(tick(s), s, now); };
    refuse(1000);
    /** Where the thing's foot is so long after it was let go: it must be drawn after the last container was. */
    const foot = (ms: number) => {
      calls.length = 0;
      r.draw(s, 1, 1000 + ms);
      const moves = calls.filter(([k]) => k === 'translate').map(([, a]) => a as [number, number]);
      const last = moves.findLastIndex(([, y]) => Math.abs(y - (box.y + box.h)) < 0.5);
      expect(last).toBeGreaterThanOrEqual(0);
      const it = moves.slice(last + 1).find(([x, y]) => x > 20 && y > 20);
      expect(it, `${ms} ms`).toBeDefined();
      return { x: it![0], y: it![1] };
    };
    const lid = foot(103);
    expect(Math.abs(lid.x - (box.x + box.w / 2))).toBeLessThan(box.w * 0.3);
    expect(Math.abs(lid.y - (box.y + box.h * 0.12))).toBeLessThan(home.r * 0.3);
    // up in an arc, and down where it lay
    const way = [160, 220, 280, 340, 400, 460, 520].map(foot);
    const rests = home.y + home.r * 0.95;
    expect(Math.min(...way.map((p) => p.y))).toBeLessThan(rests - 5);
    expect(Math.hypot(way.at(-1)!.x - home.x, way.at(-1)!.y - (home.y + home.r))).toBeLessThan(home.r);
    expect(s.things).toContain(t);
    // caught in the air, it does not leap back to its place first
    refuse(3000);
    r.draw(s, 1, 3300);
    lift(s, t.id);
    r.onEvents(tick(s), s, 3310);
    const { hand } = r as unknown as { hand: { x: number; y: number } };
    expect(Math.hypot(hand.x - home.x, hand.y - home.y)).toBeGreaterThan(home.r);
    expect(bad).toEqual([]);
  });

  it('puts the full containers of each round away behind the play, whole inside the box, and keeps them to the end of the level', () => {
    for (const [w, h] of BOXES) for (const def of LEVELS) {
      const { r } = make();
      r.resize(w, h, 1);
      const s = createGame(configFromLevel(def, 3));
      const at = `${def.id} in ${w}x${h}`;
      let now = 0;
      r.binBox(s, 0);
      const { row, ilX, ilU } = r as unknown as { row: { kept: unknown[]; places: number; x: number; y: number; gap: number; h: number }; ilX: number; ilU: number };
      expect(row.places, at).toBe(placesOf(def.rounds));
      for (let n = 0; n < def.rounds.length; n++) {
        if (!s.shelf) for (const t of s.things) { const p = r.thingSpot(s, t); expect(p.y - p.r, at).toBeGreaterThan(row.y); }
        nextRound(s, (e) => { now += STEP_MS; r.onEvents(e, s, now); });
        r.binBox(s, 0);
      }
      expect(s.status, at).toBe('won');
      expect(row.kept, at).toHaveLength(placesOf(def.rounds));
      expect(row.places, at).toBe(placesOf(def.rounds));
      expect(row.x, at).toBeGreaterThanOrEqual(0);
      expect(row.x + row.places * row.gap, at).toBeLessThanOrEqual(w + 0.5);
      expect(row.y - row.h, at).toBeGreaterThanOrEqual(0);
      // (upright, whoever looks on sits on the same shelf)
      if (w <= h * 1.2) expect(row.x + row.places * row.gap, at).toBeLessThanOrEqual(ilX - ilU);
    }
  });

  it('shows every sign there is: colours, shapes, sizes, kinds, two at once, dots that count, the basket for the rest', () => {
    const { r, bad, calls } = make();
    r.resize(1024, 680, 1);
    const kinds = new Set<string>();
    for (const def of LEVELS) {
      const s = createGame(configFromLevel(def, 8));
      for (let round = 0; round < def.rounds.length; round++) {
        for (const b of s.bins) {
          const q = b.rule;
          kinds.add(q.other ? 'other' : [q.hue >= 0 ? 'hue' : '', q.size >= 0 ? 'size' : '', q.shape >= 0 ? 'shape' : '', q.food >= 0 ? 'food' : '', q.count ? 'count' : ''].filter(Boolean).join('+') || 'none');
        }
        calls.length = 0;
        r.draw(s, 1, 1000 + round);
        expect(calls.length).toBeGreaterThan(40);
        nextRound(s, (e, i) => { r.onEvents(e, s, 2000 + i * 16); if (i % 9 === 0) r.draw(s, 0.5, 2000 + i * 16); });
      }
    }
    expect(bad).toEqual([]);
    for (const k of ['hue', 'size', 'shape', 'food', 'other', 'count', 'hue+count']) expect([...kinds]).toContain(k);
    expect([...kinds].some((k) => k.split('+').filter((x) => x !== 'count').length === 2)).toBe(true);
  });
});

describe('the hand for a child who cannot read', () => {
  const frames = (r: TidyRenderer, s: GameState, sec: number, from: number) => { for (let i = 0; i < sec * 25; i++) r.draw(s, 1, from + i * 40); return from + sec * 1000; };
  /** How often the hand was drawn: fills of its own outline (none is made before it first shows). */
  const hands = (r: TidyRenderer, calls: Array<[string, unknown[]]>) => {
    const { handPath } = r as unknown as { handPath: Path2D | null };
    return handPath ? calls.filter(([k, a]) => k === 'fill' && a[0] === handPath).length : 0;
  };
  const start = (id: string) => { const m = make(); m.r.resize(390, 700, 1); const s = game(id); m.r.draw(s, 1, 0); m.calls.length = 0; return { ...m, s }; };

  it('goes from a thing to its container on the first things of the first level, and leaves once it is understood', () => {
    const { r, calls, bad, s } = start('u1-1');
    let now = frames(r, s, 0.8, 40);
    expect(hands(r, calls)).toBe(0);
    now = frames(r, s, 1, now);
    expect(hands(r, calls)).toBeGreaterThan(0);
    for (let i = 0; i < 2; i++) { const t = s.things[0]!; lift(s, t.id); dropInto(s, rightBin(s, t)); r.onEvents(tick(s), s, now); }
    calls.length = 0;
    frames(r, s, 4, now);
    expect(hands(r, calls)).toBe(0);
    expect(bad).toEqual([]);
  });

  it('later waits for nine seconds of nothing, or for a tap on a container with an empty hand', () => {
    const { r, calls, s } = start('u2-3');
    const now = frames(r, s, 8, 40);
    expect(hands(r, calls)).toBe(0);
    frames(r, s, 2, now);
    expect(hands(r, calls)).toBeGreaterThan(0);
    const other = start('u2-3');
    other.r.showHand();
    other.r.draw(other.s, 1, 40);
    expect(hands(other.r, other.calls)).toBeGreaterThan(0);
  });

  it('stays away from the keys’ ring and from a finger that drags', () => {
    const { r, calls, s } = start('u1-1');
    s.keys = true;
    const now = frames(r, s, 3, 40);
    s.keys = false;
    r.dragTo(100, 100);
    frames(r, s, 3, now);
    expect(hands(r, calls)).toBe(0);
  });
});
