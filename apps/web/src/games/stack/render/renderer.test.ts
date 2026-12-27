import { describe, expect, it } from 'vitest';
import type { Ghost } from '../../kit/duel';
import type { Bleed } from '../../kit/run';
import { botMove } from '../engine/bot';
import { configForEndless, configFromLevel } from '../engine/config';
import { FIELD, applyBoosts, createGame, drop, tick } from '../engine/game';
import { LEVELS, levelById } from '../engine/levels';
import type { GameState } from '../engine/types';
import { LOOKS } from '../looks';
import { readPalette } from './palette';
import { StackRenderer } from './renderer';

/** A canvas whose 2D context does nothing but note its calls (jsdom has no 2D canvas). */
function fakeCanvas() {
  const calls: Array<[string, number[]]> = [];
  const ctx = new Proxy({} as Record<string | symbol, unknown>, {
    get: (t, k) => (k in t ? t[k] : (...a: number[]) => { calls.push([String(k), a]); }),
    set: (t, k, v) => { t[k] = v; return true; },
  });
  const canvas = { width: 0, height: 0, getContext: () => ctx } as unknown as HTMLCanvasElement;
  return { canvas, calls };
}
const BLEED: Bleed = { top: 92, right: 0, bottom: 104, left: 0 };
const make = () => { const f = fakeCanvas(); return { r: new StackRenderer(f.canvas, readPalette(document.body)), ...f }; };

/** Plays `seconds` of a run, the picture following it; `play` chooses when to drop. */
function film(r: StackRenderer, s: GameState, seconds: number, play: (s: GameState) => void = botMove): void {
  r.reset();
  let now = 0;
  for (let i = 0; i < 60 * seconds && s.status === 'playing'; i++) {
    play(s);
    const ev = tick(s);
    now += 1000 / 60;
    if (ev.length) r.onEvents(ev, now, s);
    if (i % 5 === 0) r.draw(s, 0.5, now);
  }
  // the loop keeps drawing after the end: the last picture, a few times over
  for (let i = 1; i < 5; i++) r.draw(s, 1, now + i * 200);
}

describe('the Tower’s picture', () => {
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

  it('fits the field’s width in the box at any shape, with room for floors under the plank being laid', () => {
    for (const [w, h] of [[390, 600], [844, 300], [820, 1000], [1280, 680], [1920, 960], [320, 480], [200, 120]] as const) {
      const { r } = make();
      r.resize(w, h, 2, BLEED);
      expect(r.unit * FIELD.w).toBeLessThanOrEqual(w + 1e-9);
      expect(r.unit * 8.6).toBeLessThanOrEqual(Math.max(h, 8 * 8.6) + 1e-9);
      expect(r.floorsInView).toBeGreaterThan(3);
    }
    // a phone held upright: the field is the whole width, so the first plank is over half of it
    const { r } = make();
    r.resize(390, 600, 3);
    expect(r.unit).toBe(39);
    expect((configFromLevel(LEVELS[0]!).width * r.unit) / 390).toBeGreaterThan(0.55);
  });

  it('lays the field out by the box alone, whatever the margin, and paints the sky to the screen’s edges', () => {
    const a = make(); a.r.resize(390, 560, 2);
    const b = make(); b.r.resize(390, 560, 2, BLEED);
    expect(b.r.unit).toBe(a.r.unit);
    expect(b.r.floorsInView).toBe(a.r.floorsInView);
    expect([b.canvas.width, b.canvas.height]).toEqual([780, (560 + 92 + 104) * 2]);
    b.r.draw(createGame(configFromLevel(LEVELS[0]!)), 1, 16);
    expect(b.calls.find(([k]) => k === 'setTransform')![1]).toEqual([2, 0, 0, 2, 0, 92 * 2]);
    expect(b.calls.some(([k, v]) => k === 'fillRect' && v[0] === 0 && v[1] === -92 && v[2] === 390 && v[3] === 560 + 92 + 104)).toBe(true);
  });

  it('draws whole runs: every wood, every kind of plank, the wind and the landings, with and without motion', () => {
    const runs: Array<[string, () => GameState, number, number]> = [
      ['pine', () => createGame(configFromLevel(levelById('u3-8')!)), 390, 600],
      ['paint', () => createGame(configFromLevel(levelById('u2-8')!)), 1280, 700],
      ['birch', () => { const s = createGame(configForEndless('turbo', 4)); applyBoosts(s, ['slow', 'chance', 'double', 'shield']); return s; }, 844, 300],
      ['gold', () => createGame(configForEndless('classic', 7)), 820, 1000],
    ];
    expect(runs.map((x) => x[0])).toEqual(LOOKS.map((l) => l.id));
    for (const still of [false, true]) {
      for (const [look, start, w, h] of runs) {
        const { r, calls } = make();
        r.reducedMotion = still;
        r.setLook(look as never);
        r.setPalette(readPalette(document.body), 'sans-serif');
        r.resize(w, h, 1, BLEED);
        const s = start();
        film(r, s, 50);
        expect(s.floors.length).toBeGreaterThan(20);
        expect(calls.length).toBeGreaterThan(5000);
        expect(calls.some(([k]) => k === 'roundRect')).toBe(true);
        // the height marks are numbers, and nothing else is written on the picture
        const words = calls.filter(([k]) => k === 'fillText').map(([, a]) => String(a[0]));
        expect(words).toContain('5');
        expect(words.every((x) => /^[+x]?\d+$/.test(x))).toBe(true);
      }
    }
  });

  it('draws what goes wrong as gently as what goes well: a miss, the rope, a fresh plank, a tower that slides, the end', () => {
    for (const still of [false, true]) {
      const { r, calls } = make();
      r.reducedMotion = still;
      r.resize(600, 420, 1);
      // drops with no aim: planks beside the tower, thin ones, and the slips running out
      const blind = createGame(configFromLevel(levelById('u3-4')!));
      applyBoosts(blind, ['shield']);
      film(r, blind, 60, (s) => { if (s.step % 23 === 0) drop(s); });
      expect(blind.slips).toBeGreaterThan(0);
      // logs laid ever further to one side: the tower leans, then its top slides off
      const lean = createGame({ ...configFromLevel(levelById('u2-3')!), plan: { kinds: 'l', motions: 's' }, width: 3, start: 3, lives: 2 });
      film(r, lean, 60, (s) => { if (s.phase === 'moving' && s.mover.t > 8 && Math.abs(s.mover.x - (s.floors[s.floors.length - 1]!.x + 0.8)) < 0.1) drop(s); });
      expect(lean.status).toBe('lost');
      expect(calls.length).toBeGreaterThan(5000);
    }
  });
});

/** The other child's play, noting what is drawn of it and with what. */
const shade = (calls: (readonly [string, unknown[]])[], now: number[]): Ghost => {
  const note = (what: string) => (...with_: unknown[]) => { (calls as [string, unknown[]][]).push([what, with_.slice(1)]); };
  return { now, was: now, share: 1, at: (i) => now[i]!, shape: note('ghost shape'), band: note('ghost band'), mark: note('ghost mark'), figure: note('ghost figure') };
};

describe('the other child’s tower, where two play at once', () => {
  const tall = () => { const s = createGame(configForEndless('calm', 3)); while (s.floors.length < 12) { botMove(s); tick(s); } return s; };
  const parts = (s: GameState, now: number[]) => {
    const { r, calls } = make();
    r.two = true;
    r.resize(512, 600, 1);
    r.draw(s, 1, 5000, shade(calls, now));
    return calls.filter(([k]) => (k as string).startsWith('ghost')).map(([k, v]) => { const [x, y, , look] = v as unknown[]; return { k: k as string, x: x as number, y: y as number, look: look as string }; });
  };
  it('is small, stands at the side at its true height, and its plank slides over it', () => {
    const s = tall();
    const [tower, slat] = parts(s, [10, 3, 5, 5, 5, 1, 0]);
    expect(tower).toMatchObject({ k: 'ghost figure', look: 'tower 5' });
    expect(slat).toMatchObject({ k: 'ghost figure', look: 'slat 5' });
    // far to the side, out of the way of the plank's middle; a floor higher is a floor higher
    expect(tower!.x).toBeLessThan(512 * 0.15);
    expect(slat!.y).toBeLessThan(tower!.y);
    expect(parts(s, [10, 7, 5, 5, 5, 1, 0])[1]!.x).toBeGreaterThan(slat!.x);
    expect(parts(s, [11, 3, 5, 5, 5, 1, 0])[0]!.y).toBeLessThan(tower!.y);
    // between two planks there is none; one that falls comes down to the tower
    expect(parts(s, [10, 3, 5, 5, 5, 0, 0])).toHaveLength(1);
    expect(parts(s, [10, 3, 5, 5, 5, 1, 1])[1]!.y).toBeGreaterThan(slat!.y);
  });
  it('never lies on a sign that counts the floors, nor on the tower, at any height and in the narrowest halves', () => {
    const s = tall();
    for (const [w, h] of [[512, 600], [512, 690], [1024, 300], [1024, 384], [768, 420]] as const) {
      for (const own of [1, 3, 6, 9, 12]) {
        const { r, calls } = make();
        r.two = true;
        r.resize(w, h, 1);
        const run = { ...s, floors: s.floors.slice(0, own) };
        for (let floors = 0; floors < 24; floors += 0.5) for (const at of [1.4, 5, 8.6]) {
          calls.length = 0;
          r.draw(run, 1, 5000, shade(calls, [floors, at, 5.6, 5, 5.6, 1, 0]));
          const signs = calls.flatMap(([k, v], i) => (k === 'fillText' && /^\d+$/.test(String(v[0])) ? [calls.slice(0, i).reverse().find(([what]) => what === 'roundRect')![1]] : []));
          const left = (w - 10 * r.unit) / 2;
          for (const [, v] of calls.filter(([k]) => k === 'ghost figure')) {
            const [x, y, reach, look] = v as unknown as [number, number, number, string];
            // (a tower widens by half a unit in each of its three floors)
            const half = ((Number(look.split(' ')[1]) + (look.startsWith('tower') ? 1 : 0)) / 2) * (reach / 3.6);
            expect(x - half).toBeGreaterThanOrEqual(left);
            expect(x + half).toBeLessThan(left + 2.2 * r.unit);
            for (const [sx, sy, sw, sh] of signs) expect(x + half < sx! || x - half > sx! + sw! || y + reach < sy! || y - reach > sy! + sh!).toBe(true);
          }
        }
        if (own > 5) expect(calls.some(([k, v]) => k === 'fillText' && /^\d+$/.test(String(v[0])))).toBe(true);
      }
    }
  });
  it('waits at the edge of the picture where it is out of it, with a mark that points to it', () => {
    const s = tall();
    for (const [floors, way] of [[1, 1], [60, -1]] as const) {
      const [mark, tower] = parts(s, [floors, 3, 5, 5, 5, 1, 0]);
      expect(mark!.k).toBe('ghost mark');
      expect(tower!.y).toBeGreaterThan(0);
      expect(tower!.y).toBeLessThan(600);
      expect(Math.sign(mark!.y - tower!.y)).toBe(way);
    }
  });
  it('makes no more pictures than are kept, however wide the planks are', () => {
    const s = tall();
    const looks = new Set<string>();
    for (let w = 0.5; w <= 5.6; w += 0.013) for (const p of parts(s, [10, 3, w, 5, w, 1, 0])) looks.add(p.look);
    expect(looks.size).toBeLessThanOrEqual(25);
  });
});
