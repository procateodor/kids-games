import { beforeAll, describe, expect, it } from 'vitest';
import type { Bleed } from '../../kit/run';
import { botMove } from '../engine/bot';
import { configForEndless, configFromLevel } from '../engine/config';
import { PILOT_IDS, ROCKET_IDS } from '../engine/data';
import { FIELD, createGame, tick } from '../engine/game';
import { LEVELS } from '../engine/levels';
import type { GameEvent } from '../engine/types';
import { LOOKS, type PaintId } from '../looks';
import { CLOUD_LOOK, drawCloud, drawGift, drawHazard, drawRocket } from './art';
import { drawBackdrop } from './backdrop';
import { drawBoss } from './bossArt';
import { readPalette } from './palette';
import { GuardiansRenderer } from './renderer';

/** A 2D context that does nothing but note its calls (jsdom has no 2D canvas). */
function fakeContext() {
  const calls: Array<[string, number[]]> = [];
  const ctx = new Proxy({} as Record<string | symbol, unknown>, {
    get: (t, k) => (k in t ? t[k] : k === 'measureText' ? () => ({ width: 80 }) : (...a: number[]) => { calls.push([String(k), a]); }),
    set: (t, k, v) => { t[k] = v; return true; },
  });
  return { ctx: ctx as unknown as CanvasRenderingContext2D, calls };
}
function fakeCanvas() {
  const f = fakeContext();
  const canvas = { width: 0, height: 0, getContext: () => f.ctx } as unknown as HTMLCanvasElement;
  return { canvas, calls: f.calls };
}
const BLEED: Bleed = { top: 92, right: 0, bottom: 104, left: 0 };
const make = () => { const f = fakeCanvas(); return { r: new GuardiansRenderer(f.canvas, readPalette(document.body)), ...f }; };

/** Whether the small pictures (the second canvases a browser gives) have a context: the tests run both ways. */
let sprites = false;
beforeAll(() => {
  const spare = fakeContext();
  HTMLCanvasElement.prototype.getContext = (() => (sprites ? spare.ctx : null)) as unknown as typeof HTMLCanvasElement.prototype.getContext;
});

describe('Sky Guardians’ picture', () => {
  it('fits the whole field in the box at any shape, on its side only where it is low and wide, and maps a pointer and a slide across it', () => {
    for (const [w, h, side] of [[390, 560, false], [320, 500, false], [768, 900, false], [1280, 680, false], [1920, 960, false], [1024, 660, false], [600, 320, true], [844, 300, true], [600, 420, true]] as const) {
      const { r } = make();
      r.resize(w, h, 2, BLEED);
      expect(r.turned, `${w}x${h}`).toBe(side);
      expect(r.unit * (side ? FIELD.h : FIELD.w)).toBeLessThanOrEqual(w + 0.01);
      expect(r.unit * (side ? FIELD.w : FIELD.h)).toBeLessThanOrEqual(h + 0.01);
      // (on its side it stands ten pixels lower, clear of the bar's fade)
      const mid = h / 2 + (side ? 5 : 0);
      expect(r.fieldX(w / 2, mid)).toBeCloseTo(FIELD.w / 2);
      expect(r.fieldY(w / 2, h / 2)).toBeCloseTo(FIELD.h / 2);
      // upright: right is right. On its side: the clouds are to the right, the field's left is the top
      const u = r.unit;
      expect(r.fieldX(w / 2 + u, mid)).toBeCloseTo(FIELD.w / 2 + (side ? 0 : 1));
      expect(r.fieldY(w / 2 + u, h / 2)).toBeCloseTo(FIELD.h / 2 - (side ? 1 : 0));
      expect([r.slideX(u, 0), r.slideY(u, 0)].map((n) => Math.round(n) + 0)).toEqual(side ? [0, -1] : [1, 0]);
      expect([r.slideX(0, u), r.slideY(0, u)].map((n) => Math.round(n) + 0)).toEqual(side ? [1, 0] : [0, 1]);
    }
  });

  it('on a phone held sideways the rocket is at least 28 pixels either way, and the field takes most of the width', () => {
    // (the boxes under the bar at 844 by 390 and 667 by 375, with the column for the key and the pills)
    for (const [w, h] of [[844, 330], [667, 315]] as const) {
      const { r } = make();
      r.resize(w, h, 2, BLEED);
      r.setKeyRoom(88, 88, 124);
      expect(r.turned).toBe(true);
      // the first rocket's picture: 0.92 units from wing to wing, 1.16 from its nose to its bell
      expect(r.unit * 0.92, `${w}`).toBeGreaterThanOrEqual(28);
      expect((r.unit * FIELD.h) / w).toBeGreaterThan(0.6);
      // the column stays free
      expect(r.fieldY(w - 124, h / 2)).toBeLessThanOrEqual(0.01);
    }
  });

  it('does not turn back and forth when a box near the border changes a little', () => {
    const { r } = make();
    r.resize(600, 470, 1);
    const at = r.turned;
    for (const h of [480, 465, 478, 468]) { r.resize(600, h, 1); expect(r.turned).toBe(at); }
    // (a phone that turns does turn the field, in the middle of a run too)
    r.resize(844, 330, 1);
    expect(r.turned).toBe(true);
    r.resize(390, 700, 1);
    expect(r.turned).toBe(false);
  });

  it('keeps the field clear of a key in the lower right corner where the field would reach under it', () => {
    // a phone held upright: the field is as wide as the box, so it ends above the key
    const { r } = make();
    r.resize(390, 680, 2, BLEED);
    const free = r.unit;
    r.setKeyRoom(88, 88);
    expect(r.unit).toBeLessThan(free);
    expect(r.fieldY(0, 680 - 88)).toBeCloseTo(FIELD.h);
    expect(r.fieldX(195, 0)).toBeCloseTo(FIELD.w / 2);
    // held sideways the key stands beside the field: it only moves over
    const wide = make();
    wide.r.resize(844, 300, 2, BLEED);
    const before = wide.r.unit;
    wide.r.setKeyRoom(88, 88);
    expect(wide.r.unit).toBe(before);
    expect(wide.r.fieldX(0, 155)).toBeCloseTo(FIELD.w / 2);
    expect(wide.r.fieldY(844 - 88, 150)).toBeLessThanOrEqual(0);
    // and with no key the room is given back
    r.setKeyRoom(0, 0);
    expect(r.unit).toBe(free);
  });

  it('lays the field out by the box alone, whatever the margin, and paints the sky to the screen’s edges', () => {
    const a = make(); a.r.resize(390, 560, 2);
    const b = make(); b.r.resize(390, 560, 2, BLEED);
    expect(b.r.unit).toBe(a.r.unit);
    expect(b.r.fieldX(100, 50)).toBe(a.r.fieldX(100, 50));
    expect([b.canvas.width, b.canvas.height]).toEqual([780, (560 + 92 + 104) * 2]);
    b.r.draw(createGame(configFromLevel(LEVELS[0]!)), 1, 16);
    expect(b.calls.find(([k]) => k === 'setTransform')![1]).toEqual([2, 0, 0, 2, 0, 92 * 2]);
    // the sky's upper band starts above the box, at the screen's own top
    expect(b.calls.some(([k, v]) => k === 'fillRect' && v[1] === -92)).toBe(true);
  });

  it('draws whole runs in several skies, with and without motion, stamped from small pictures or drawn directly', () => {
    const runs = [
      { level: 0, still: false, small: true, paint: 'sun', w: 390 },
      { level: 15, still: true, small: false, paint: 'meadow', w: 1280 },
      { level: 47, still: false, small: false, paint: 'night', w: 844 },
      { level: 95, still: false, small: true, paint: 'rainbow', w: 600 },
      { level: -1, still: true, small: true, paint: 'berry', w: 390 },
    ] as const;
    runs.forEach((run, n) => {
      sprites = run.small;
      const { r, calls } = make();
      r.reducedMotion = run.still;
      r.setLook(run.paint as PaintId);
      r.setCrew(ROCKET_IDS[n % 4]!, PILOT_IDS[n % 4]!);
      r.resize(run.w, 700, 1, BLEED);
      const s = createGame(run.level < 0 ? configForEndless('turbo', 7) : configFromLevel(LEVELS[run.level]!));
      r.reset();
      let now = 0;
      for (let i = 0; i < 60 * 70 && s.status === 'playing'; i++) {
        botMove(s);
        const ev = tick(s);
        now += 1000 / 60;
        if (ev.length) r.onEvents(ev, now);
        if (i % 9 === 0) r.draw(s, 0.5, now);
      }
      for (let k = 1; k < 40; k++) r.draw(s, 1, now + k * 50);
      expect(calls.length).toBeGreaterThan(1500);
      // stamped where the browser gives a second canvas, drawn directly where it does not
      expect(calls.some(([k]) => k === 'drawImage')).toBe(run.small);
    });
    sprites = false;
  }, 60_000);

  it('fetches the big clouds’ pictures and a later sky’s own things when a run needs them, and draws without them until they come', async () => {
    sprites = false;
    const { r, calls } = make();
    r.resize(390, 700, 1);
    // the eighth stage of the second sky: a later sky, and a big cloud at its end
    const s = createGame(configFromLevel(LEVELS[15]!));
    for (let i = 0; i < 60 * 240 && !s.boss && s.status === 'playing'; i++) { botMove(s); tick(s); }
    expect(s.boss).not.toBeNull();
    const count = (): number => { const from = calls.length; r.draw(s, 1, 16); return calls.length - from; };
    const plain = count();
    await import('./bossArt');
    await import('./backdropFar');
    for (let i = 0; i < 5; i++) await Promise.resolve();
    // the lake, its big cloud's hat and what the little clouds carry are drawn now
    expect(count()).toBeGreaterThan(plain);
  });

  it('takes a new palette and a new size in the middle of a run', () => {
    sprites = true;
    const { r, calls } = make();
    r.resize(390, 560, 1);
    const s = createGame(configFromLevel(LEVELS[8]!));
    for (let i = 0; i < 400; i++) { botMove(s); r.onEvents(tick(s), i * 16); }
    r.draw(s, 1, 6400);
    r.setPalette(readPalette(document.body), 'Nunito');
    r.resize(1280, 680, 2, BLEED);
    const before = calls.length;
    r.draw(s, 1, 6420);
    expect(calls.length).toBeGreaterThan(before);
    sprites = false;
  });

  it('a big cloud’s name stands over the sky for a moment as it comes, and the sky lightens as it is cheered up', async () => {
    sprites = false;
    const { r, calls } = make();
    r.resize(390, 700, 1);
    const s = createGame(configFromLevel(LEVELS[7]!));
    r.draw(s, 1, 0);
    expect(r.announce('Moș', 0)).toBe(false);
    await import('./bossArt');
    for (let i = 0; i < 5; i++) await Promise.resolve();
    for (let i = 0; i < 60 * 240 && !s.boss && s.status === 'playing'; i++) { botMove(s); tick(s); }
    expect(r.announce('Moș', 1000)).toBe(true);
    const words = (now: number): number => { calls.length = 0; r.draw(s, 1, now); return calls.filter(([k]) => k === 'fillText').length; };
    expect(words(2000)).toBe(3);
    expect(words(3000)).toBe(0);
    // (two banks of heavy air under the top of the sky while it sulks; none once it is glad and gone)
    const banks = (): number => calls.filter(([k, a]) => k === 'rect' && a[2]! >= 390 && a[3]! > 100).length;
    const sulky = banks();
    s.boss = null;
    for (let i = 0; i < 120; i++) words(4000 + i * 50);
    expect(sulky - banks()).toBe(2);
  });

  it('a big cloud of the endless sky keeps its own looks while it floats away glad', () => {
    sprites = false;
    const { r } = make();
    r.resize(390, 700, 1);
    const s = createGame(configForEndless('classic', 5));
    for (let i = 0; i < 60 * 900 && !s.boss && s.status === 'playing'; i++) { s.rocket.bubbles = 3; botMove(s); tick(s); }
    const looks = (now: number): number => { r.draw(s, 1, now); return (r as unknown as { pBoss: number }).pBoss; };
    const own = s.boss!.id;
    expect(looks(0)).toBe(own);
    expect(own).not.toBe(s.sky);
    s.boss = null;
    expect(looks(16)).toBe(own);
  });

  it('what goes by close to the rocket is a near miss: told once, and not when it is further off or has just hit', () => {
    const run = (dx: number, bumped = false): number => {
      const { r } = make();
      let n = 0;
      r.onDodge = () => { n++; };
      r.resize(390, 700, 1);
      const s = createGame(configFromLevel(LEVELS[3]!));
      for (const e of s.enemies) e.on = false;
      const h = s.hazards[0]!;
      if (bumped) r.onEvents([{ type: 'bump', x: s.rocket.x, y: s.rocket.y, left: 2 } as GameEvent], 990);
      Object.assign(h, { on: true, kind: 'hail', r: 0.2, x: s.rocket.x + dx, px: s.rocket.x + dx, py: s.rocket.y - 0.05, y: s.rocket.y + 0.05 });
      r.draw(s, 1, 1000);
      r.draw(s, 1, 1016);
      return n;
    };
    expect(run(0.8)).toBe(1);
    expect(run(-0.8)).toBe(1);
    expect(run(1.6)).toBe(0);
    expect(run(0.8, true)).toBe(0);
  });

  it('the clouds made glad come to watch: more heads over the edge of the lower air with every wave', async () => {
    await import('./backdropFar');
    const pal = readPalette(document.body);
    const heads = (done: number): number => {
      const { ctx, calls } = fakeContext();
      drawBackdrop(ctx, 1, pal, { l: 0, t: -40, r: 390, b: 700 }, 39, 3, 0, false, { x: 195, y: 500, joy: 0, gasp: false, still: false, done, grows: false, pilot: 'sori', side: 0 });
      return calls.filter(([k]) => k === 'arc').length;
    };
    const none = heads(0);
    const some = heads(0.4);
    const all = heads(1);
    expect(some).toBeGreaterThan(none);
    expect(all).toBeGreaterThan(some);
  });

  it('draws every cloud, big cloud, rocket, gift, falling thing and sky by itself', () => {
    const { ctx, calls } = fakeContext();
    const pal = readPalette(document.body);
    for (const k of Object.keys(CLOUD_LOOK) as Array<keyof typeof CLOUD_LOOK>) for (const m of [0, 1, 2, 3] as const) { drawCloud(ctx, k, 20, m, pal); drawCloud(ctx, k, 20, m, pal, Math.PI / 2); }
    expect(Object.keys(CLOUD_LOOK).length).toBeGreaterThanOrEqual(18);
    for (let i = 0; i < 12; i++) for (const m of [0, 1, 2, 3] as const) drawBoss(ctx, i, 40, m, pal);
    for (const id of ROCKET_IDS) for (const l of LOOKS) for (const p of PILOT_IDS) drawRocket(ctx, id, pal.paint[l.id as PaintId], p, 48, pal);
    for (const g of ['sun', 'spark', 'bubble', 'firefly', 'ribbon', 'shield', 'magnet', 'slow', 'double'] as const) drawGift(ctx, g, 16, pal, 'sans-serif');
    for (const h of ['hail', 'snow', 'bolt', 'meteor', 'flake', 'pebble', 'puff', 'icicle', 'star'] as const) drawHazard(ctx, h, 10, pal);
    for (let sky = 0; sky < 12; sky++) drawBackdrop(ctx, sky, pal, { l: 0, t: -40, r: 390, b: 700 }, 30, sky * 3.3, 0.4, false, { x: 195, y: 500, joy: 0.5, gasp: false, still: false, done: 0.6, grows: true, pilot: 'sori', side: sky % 2 ? 200 : 0 });
    expect(calls.length).toBeGreaterThan(5000);
    // flat shapes only: no gradients, no blur, no pictures from files
    expect(calls.some(([k]) => /Gradient|createPattern/.test(k))).toBe(false);
  });
});
