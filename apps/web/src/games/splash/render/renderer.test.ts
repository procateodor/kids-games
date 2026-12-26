import { describe, expect, it } from 'vitest';
import type { Bleed } from '../../kit/run';
import { makeBot } from '../engine/bot';
import { configForEndless, configFromLevel } from '../engine/config';
import { BOSSES, KIND_IDS, SKILL_IDS } from '../engine/data';
import { choose, createGame, tick } from '../engine/game';
import { LEVELS, levelById } from '../engine/levels';
import { spawnMud } from '../engine/mud';
import { BASE_LOADOUT, HERO_IDS, ITEM_IDS } from '../engine/save';
import type { GameEvent, GameState } from '../engine/types';
import { drawItem } from '../camp/itemArt';
import { EASY_POSE, HERO_AT_EASE, drawHero, drawMudling, drawPick, drawSprite } from './art';
import { Garden } from './garden';
import { GAIN_MS, drawGain, drawSkill } from './skillArt';
import { drawBoss } from './bossArt';
import { readPalette } from './palette';
import { buildRoom } from '../engine/rooms';
import { gateOf } from '../engine/world';
import { CORNER, FIT_UNIT, HERO_MIN, HERO_TILES, MIN_UNIT, SplashRenderer } from './renderer';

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
const pal = () => readPalette(document.body);
const make = () => { const f = fakeCanvas(); return { r: new SplashRenderer(f.canvas, pal()), ...f }; };
/** No number that reached the canvas is NaN (a picture that draws nothing for a bad number hides a bug). */
const sound = (calls: Array<[string, number[]]>): boolean => calls.every(([, a]) => a.every((v) => typeof v !== 'number' || !Number.isNaN(v)));

describe('Splash Trail’s picture', () => {
  it('keeps the hero 44 pixels tall wherever its tiles allow it, and never over 1.4 of them; maps a pointer to the room', () => {
    for (const [w, h] of [[390, 560], [1280, 620], [844, 300], [667, 290], [568, 240], [320, 420]] as const) {
      const { r } = make();
      r.resize(w, h, 2, BLEED);
      const s = createGame(configFromLevel(LEVELS[0]!));
      r.draw(s, 1, 16);
      expect(r.unit).toBeGreaterThanOrEqual(FIT_UNIT);
      expect(r.heroPx).toBeGreaterThanOrEqual(Math.min(HERO_MIN, r.unit * HERO_TILES) - 0.01);
      expect(r.heroPx / r.unit).toBeLessThanOrEqual(HERO_TILES + 0.01);
      expect(r.worldX(w / 2 + r.unit) - r.worldX(w / 2)).toBeCloseTo(1);
      expect(r.worldY(h / 2 + r.unit) - r.worldY(h / 2)).toBeCloseTo(1);
    }
  });

  it('shows the whole room where it fits and follows the hero where it does not', () => {
    const s = createGame(configFromLevel(LEVELS[0]!));
    const tall = make();
    tall.r.resize(390, 620, 2, BLEED);
    tall.r.draw(s, 1, 16);
    // upright: the room's width is all on screen
    expect(tall.r.worldX(0)).toBeLessThanOrEqual(0.01);
    expect(tall.r.worldX(390)).toBeGreaterThanOrEqual(s.room.w - 0.01);
    const wide = make();
    wide.r.resize(844, 300, 2, BLEED);
    wide.r.draw(s, 1, 16);
    // on its side the room is taller than the screen: the hero is on it all the same
    const top = wide.r.worldY(0);
    const bottom = wide.r.worldY(300);
    expect(s.hero.y).toBeGreaterThan(top + 0.6);
    expect(s.hero.y).toBeLessThan(bottom - 0.3);
  });

  it('paints to the screen’s edges under the bar', () => {
    const { r, canvas, calls } = make();
    r.resize(390, 560, 2, BLEED);
    expect([canvas.width, canvas.height]).toEqual([780, (560 + 92 + 104) * 2]);
    r.draw(createGame(configFromLevel(LEVELS[0]!)), 1, 16);
    expect(calls.find(([k]) => k === 'setTransform')![1]).toEqual([2, 0, 0, 2, 0, 92 * 2]);
  });

  it('draws every Mudling in every state, every big one, the hero in every hat, and all that flies', () => {
    for (const still of [false, true]) {
      const { r, calls } = make();
      r.reducedMotion = still;
      r.resize(390, 560, 2, BLEED);
      const s = createGame(configFromLevel(levelById('u5-3')!));
      s.muds.length = 0;
      KIND_IDS.forEach((k, i) => {
        const m = spawnMud(s, k, -1, 1 + (i % 5) * 2, 2 + Math.floor(i / 5) * 2, 1, 1);
        m.state = (['idle', 'wind', 'act', 'rest', 'spawn'] as const)[i % 5]!;
        m.t = 20; m.total = 40;
      });
      r.setCrew('mimi', 'crown', 'bubbler');
      r.setStick(100, 300, 130, 320);
      const all: GameEvent[] = [];
      for (let i = 0; i < 240; i++) {
        if (s.choice) choose(s, 0);
        const ev = tick(s);
        all.push(...ev);
        r.onEvents(ev, i * 16);
        if (i % 6 === 0) r.draw(s, 0.5, i * 16);
      }
      expect(calls.length).toBeGreaterThan(2000);
      expect(sound(calls)).toBe(true);
    }
  });

  it('draws a whole trail as the simulated player walks it, a big Mudling at its end, upright and on its side', () => {
    for (const [w, h, id] of [[390, 560, 'u1-8'], [844, 300, 'u3-8']] as const) {
      const { r, calls } = make();
      r.resize(w, h, 2, BLEED);
      const s = createGame(configFromLevel(levelById(id)!, BASE_LOADOUT));
      const bot = makeBot({ every: 6, wobble: 0 });
      const kinds = new Set<string>();
      for (let i = 0; i < 60 * 240 && s.status === 'playing'; i++) {
        bot(s);
        const ev = tick(s);
        for (const e of ev) kinds.add(e.type);
        r.onEvents(ev, i * 16);
        if (i % 4 === 0) r.draw(s, 1, i * 16);
      }
      expect(s.status).toBe('won');
      r.draw(s, 1, 1e6);
      expect(kinds.has('room') && kinds.has('wash') && kinds.has('won')).toBe(true);
      expect(sound(calls)).toBe(true);
    }
  }, 120_000);

  it('draws the long trail, its places changing, with every skill gathered', () => {
    const { r, calls } = make();
    r.resize(1280, 620, 1, BLEED);
    const s: GameState = createGame(configForEndless('classic', 7, BASE_LOADOUT));
    for (const id of SKILL_IDS) s.skills[id] = 1;
    const bot = makeBot({ every: 6, wobble: 0 });
    for (let i = 0; i < 60 * 90 && s.status === 'playing'; i++) {
      bot(s);
      r.onEvents(tick(s), i * 16);
      if (i % 4 === 0) r.draw(s, 1, i * 16);
    }
    expect(s.room.index).toBeGreaterThan(2);
    expect(sound(calls)).toBe(true);
  }, 120_000);

  it('a room on its side is shown whole where its tiles can be 25 pixels, and is followed where they cannot', () => {
    const side = () => createGame(configFromLevel(LEVELS[0]!, BASE_LOADOUT, undefined, true));
    // the board's box (under the bar) of a phone on its side, of a small one, of a desk, and of a phone turned upright in the middle of a trail
    for (const [w, h, whole, unit] of [[844, 330, true, 32], [667, 315, true, 31], [568, 260, true, 25], [1280, 680, true, 63], [1024, 648, true, 60], [390, 674, true, 31], [300, 500, false, MIN_UNIT]] as const) {
      const { r, calls } = make();
      r.resize(w, h, 2, { top: 60, right: 0, bottom: 0, left: 0 });
      const s = side();
      r.draw(s, 1, 16);
      expect(r.whole, `${w}x${h}`).toBe(whole);
      expect(Math.round(r.unit), `${w}x${h}`).toBe(unit);
      expect(r.unit).toBeGreaterThanOrEqual(FIT_UNIT);
      expect(r.heroPx).toBeGreaterThanOrEqual(35);
      expect([r.boxW, r.boxH]).toEqual([w, h]);
      // the hero is on screen at the way in, and so is the gate once the hero stands by it
      const seen = (x: number, y: number) => r.worldX(0) < x - 0.4 && r.worldX(w) > x + 0.2 && r.worldY(-60) < y - 0.5 && r.worldY(h) > y + 0.5;
      expect(seen(s.hero.x, s.hero.y), `${w}x${h}`).toBe(true);
      if (whole) {
        // all of it: every corner of the room is inside the screen
        expect(r.worldX(0)).toBeLessThanOrEqual(0);
        expect(r.worldX(w)).toBeGreaterThanOrEqual(s.room.w);
        expect(r.worldY(-60)).toBeLessThanOrEqual(0);
        expect(r.worldY(h)).toBeGreaterThanOrEqual(s.room.h);
      }
      const g = gateOf(s.room);
      s.hero.x = g.x - 0.6; s.hero.y = g.y;
      for (let i = 0; i < 200; i++) r.draw(s, 1, 16 + i * 16);
      expect(seen(s.hero.x, s.hero.y), `${w}x${h} at the gate`).toBe(true);
      expect(r.worldX(w), `${w}x${h} at the gate`).toBeGreaterThan(g.x + 0.3);
      expect(sound(calls)).toBe(true);
    }
  });

  it('every room of a phone the right way round for it is shown whole, a big Mudling’s too, with the hero never under 35 pixels', () => {
    // the board's box under the bar: phones held sideways (their rooms long and low), then upright
    for (const [w, h, shape, hero] of [[844, 330, 'low', 44], [667, 315, 'low', 44], [568, 260, 'low', 36], [390, 674, false, 43], [320, 440, false, 35]] as const) {
      for (const id of ['u1-1', 'u1-8', 'u10-8']) {
        const { r } = make();
        r.resize(w, h, 2, { top: 60, right: 0, bottom: 0, left: 0 });
        r.setCorner(shape === 'low');
        const s = createGame(configFromLevel(levelById(id)!, BASE_LOADOUT, undefined, shape));
        for (const last of [false, true]) {
          if (last) { s.muds.length = 0; s.room = buildRoom(s.cfg, s.rooms - 1).room; }
          for (let i = 0; i < 3; i++) r.draw(s, 1, 16 + i * 16);
          const at = `${w}x${h} ${id} ${last ? 'last' : 'first'}`;
          expect(r.whole, at).toBe(true);
          expect(Math.round(r.heroPx), at).toBeGreaterThanOrEqual(hero);
          expect(r.worldX(0), at).toBeLessThanOrEqual(0);
          expect(r.worldX(w), at).toBeGreaterThanOrEqual(s.room.w);
          expect(r.worldY(0), at).toBeLessThanOrEqual(0.01);
          expect(r.worldY(h), at).toBeGreaterThanOrEqual(s.room.h - 0.01);
          // sideways the pills' strip at the left is free
          if (shape === 'low') expect(r.cornerPx, at).toBeGreaterThanOrEqual(56);
        }
      }
    }
  });

  it('the line of a straight ball is drawn as far as the ball flies: to the wall, however wide the room', () => {
    const { r, calls } = make();
    r.resize(844, 330, 2, { top: 60, right: 0, bottom: 0, left: 0 });
    const s = createGame(configFromLevel(levelById('u1-8')!, BASE_LOADOUT, undefined, 'low'));
    r.draw(s, 1, 16);
    s.room.cells.fill(0);
    s.muds.length = 0;
    const m = spawnMud(s, 'longshot', -1, 1, 4, 1, 1);
    m.state = 'wind'; m.t = 10; m.total = 60; m.aim = 0; m.move = 0;
    calls.length = 0;
    r.draw(s, 1, 32);
    const far = Math.max(...calls.filter(([k]) => k === 'lineTo').map(([, a]) => a[0]!));
    expect(s.room.w).toBeGreaterThan(11);
    expect(far).toBeGreaterThan(r.X(s.room.w - 1.5));
  });

  it('where it follows the hero, what is about to come from past the edge has a mark there', () => {
    const { r, calls } = make();
    r.resize(300, 300, 2, { top: 60, right: 0, bottom: 0, left: 0 });
    const s = createGame(configFromLevel(levelById('u1-8')!, BASE_LOADOUT, undefined, 'low'));
    r.draw(s, 1, 16);
    expect(r.whole).toBe(false);
    const turns = () => { calls.length = 0; r.draw(s, 1, 32); return calls.filter(([k]) => k === 'rotate').length; };
    s.muds.length = 0;
    const none = turns();
    s.shots.push({ x: 15, y: 4, px: 15, py: 4, vx: -3, vy: 0, r: 0.2, life: 100, bounce: 0 });
    expect(turns()).toBe(none + 1);
    // on screen it needs none
    s.shots[0]!.x = s.shots[0]!.px = 2;
    expect(turns()).toBe(none);
  });

  it('before it is measured it has no box; on a phone on its side it leaves the lower left corner to the screen’s pills', () => {
    const { r } = make();
    expect([r.boxW, r.boxH]).toEqual([0, 0]);
    const s = createGame(configFromLevel(LEVELS[0]!, BASE_LOADOUT, undefined, true));
    r.resize(667, 315, 2, { top: 60, right: 0, bottom: 0, left: 0 });
    r.draw(s, 1, 16);
    // in the middle: as much either side of the fence
    expect(Math.round(r.cornerPx)).toBe(141);
    r.setCorner(true);
    for (let i = 0; i < 200; i++) r.draw(s, 1, 32 + i * 16);
    // moved right: the strip at the left is as wide as a pill with its words, and the room is still all on screen
    expect(r.cornerPx).toBeGreaterThanOrEqual(CORNER);
    expect(r.worldX(CORNER)).toBeLessThanOrEqual(-0.27);
    expect(r.worldX(667)).toBeGreaterThanOrEqual(s.room.w + 0.28);
    // where the room leaves more than that on both sides it stays in the middle
    r.resize(844, 330, 2, { top: 60, right: 0, bottom: 0, left: 0 });
    for (let i = 0; i < 200; i++) r.draw(s, 1, 4000 + i * 16);
    expect(r.cornerPx).toBeGreaterThan(200);
    expect(r.worldX(422)).toBeCloseTo(s.room.w / 2, 1);
  });

  it('draws trails on their side as the simulated player walks them: the gate shut and open in the right side, a big Mudling at the end', () => {
    for (const [w, h, id] of [[844, 330, 'u1-8'], [1280, 680, 'u2-8'], [667, 315, 'u1-3']] as const) {
      for (const still of [false, true]) {
        const { r, calls } = make();
        r.reducedMotion = still;
        r.resize(w, h, 2, BLEED);
        const s = createGame(configFromLevel(levelById(id)!, BASE_LOADOUT, undefined, true));
        expect(s.room.wide).toBe(true);
        const bot = makeBot({ every: 6, wobble: 0 });
        let open = 0;
        let shut = 0;
        for (let i = 0; i < 60 * 300 && s.status === 'playing'; i++) {
          bot(s);
          r.onEvents(tick(s), i * 16);
          if (i % 4 === 0) { r.draw(s, 1, i * 16); if (s.clear) open++; else shut++; }
        }
        expect(s.status, id).toBe('won');
        expect(open).toBeGreaterThan(10);
        expect(shut).toBeGreaterThan(10);
        expect(sound(calls)).toBe(true);
      }
    }
  }, 120_000);

  it('has a picture for every Mudling, big one, skill, hero, pick and piece of gear', () => {
    const { ctx, calls } = fakeContext();
    const p = pal();
    for (const k of KIND_IDS) { const before = calls.length; drawMudling(ctx, k, 20, EASY_POSE, p); expect(calls.length - before).toBeGreaterThan(8); }
    for (let i = 0; i < BOSSES.length; i++) { const before = calls.length; drawBoss(ctx, i, 40, { ...EASY_POSE, wind: 0.5 }, p); expect(calls.length - before).toBeGreaterThan(12); }
    for (const id of SKILL_IDS) { const before = calls.length; drawSkill(ctx, id, 48, p); expect(calls.length - before).toBeGreaterThan(3); }
    for (const who of HERO_IDS) { const before = calls.length; drawHero(ctx, who, 20, HERO_AT_EASE, p); expect(calls.length - before).toBeGreaterThan(8); }
    for (const kind of ['coin', 'heart', 'tank', 'bubble'] as const) { const before = calls.length; drawPick(ctx, kind, 12, p); expect(calls.length - before).toBeGreaterThan(2); }
    for (const id of ITEM_IDS) { const before = calls.length; drawItem(ctx, id, 40, p); expect(calls.length - before).toBeGreaterThan(3); }
    drawSprite(ctx, 14, 1, p);
    expect(sound(calls)).toBe(true);
  });
});

describe('what the child does is seen on the trail', () => {
  const FLOOR = 0;
  const WALL = 1;
  /** A room of a trail, empty, and a hero standing in the middle of it. */
  const quiet = (id = 'u2-3') => { const s = createGame(configFromLevel(levelById(id)!)); s.muds.length = 0; s.marks.length = 0; return s; };
  const garden = () => {
    const s = quiet();
    const { ctx, calls } = fakeContext();
    let baked = 0;
    const bed = { unit: 38, made: 1, X: (x: number) => x * 38, Y: (y: number) => y * 38, bake: (paint: (c: CanvasRenderingContext2D) => void) => { baked++; paint(ctx); return true; } };
    const g = new Garden();
    const p = pal();
    const show = (now: number) => { calls.length = 0; g.draw(ctx, bed, s.room, 0, p.grounds[0]!, p, now, false); return calls.length; };
    show(0);
    return { s, g, bed, show, calls, baked: () => baked };
  };
  const washed = (x: number, y: number, boss = -1): GameEvent => ({ type: 'wash', x, y, r: 0.4, boss, kind: 'pic', points: 10 } as GameEvent);
  const floorOf = (s: GameState) => { const at: Array<[number, number]> = []; for (let r = 0; r < s.room.h; r++) for (let c = 0; c < s.room.w; c++) if (s.room.cells[r * s.room.w + c] === FLOOR) at.push([c + 0.5, r + 0.5]); return at; };

  it('something grows where a Mudling was washed, on the bare floor only, and is painted once into the room’s kept picture', () => {
    const { s, g, bed, show, baked } = garden();
    const [x, y] = floorOf(s)[20]!;
    g.told([washed(x, y)], 1000);
    expect(g.size).toBe(1);
    s.room.cells[3 * s.room.w + 4] = WALL;
    g.told([washed(4.5, 3.5), washed(4.5, -0.5)], 1000);
    expect(g.size).toBe(1);
    expect(show(1400)).toBeGreaterThan(5);
    expect(baked()).toBe(0);
    show(2500);
    expect(baked()).toBe(2);
    // from then on it costs nothing, until the kept picture is made anew
    expect(show(2600)).toBe(0);
    bed.made++;
    show(2700);
    expect(baked()).toBe(4);
  });

  it('a clean room turns green, thinly on the way and thickly at the trail’s end; the way out stays plain, and the next room begins bare', () => {
    const thin = garden();
    thin.g.told([{ type: 'clear', room: 1, last: false } as GameEvent], 1000);
    const thick = garden();
    thick.g.told([{ type: 'clear', room: 5, last: true } as GameEvent], 1000);
    const floor = floorOf(thin.s).length;
    expect(thin.g.size).toBeGreaterThan(floor * 0.12);
    expect(thin.g.size).toBeLessThan(floor * 0.45);
    expect(thick.g.size).toBeGreaterThan(floor * 0.55);
    thin.show(9000);
    const other = quiet('u2-4');
    const p = pal();
    thin.g.draw(fakeContext().ctx, thin.bed, other.room, 0, p.grounds[0]!, p, 9100, false);
    expect(thin.g.size).toBe(0);
  });

  it('a big one’s name stands on the picture as its room begins and is gone before its first move can be told; the ground is dusky while it is about', async () => {
    const { r, calls } = make();
    r.resize(390, 620, 2, BLEED);
    const s = quiet('u1-8');
    spawnMud(s, 'pic', 0, 5, 3, 1);
    r.draw(s, 1, 0);
    // (its picture has not come yet: the screen says the name beside the bar)
    expect(r.announce('Balta', 0)).toBe(false);
    await import('./bossArt');
    for (let i = 0; i < 5; i++) await Promise.resolve();
    expect(r.announce('Balta', 1000)).toBe(true);
    const words = (now: number) => { calls.length = 0; r.draw(s, 1, now); return calls.filter(([k]) => k === 'fillText').length; };
    expect(words(1900)).toBe(5);
    expect(sound(calls)).toBe(true);
    expect(words(1000 + (54 + 50) * (1000 / 60))).toBe(0);
    const dark = () => calls.filter(([k, a]) => k === 'fill' && String(a[0]) === 'evenodd').length;
    expect(dark()).toBe(2);
    s.muds.length = 0;
    for (let i = 0; i < 80; i++) words(4000 + i * 50);
    expect(dark()).toBe(0);
  });

  it('mud that comes down beside a hero who had just stood there is a dodge: told once, and not when it hit or was never near', () => {
    const land = (x: number, y: number): GameEvent => ({ type: 'land', x, y, r: 0.85, water: false });
    const run = (away: number, stood: boolean, hit = false): number => {
      const { r } = make();
      let n = 0;
      r.onDodge = () => { n++; };
      r.resize(390, 620, 2, BLEED);
      const s = quiet();
      const h = s.hero;
      const at = { x: h.x, y: h.y };
      if (stood) s.marks.push({ x: at.x, y: at.y, r: 0.85, t: 10, total: 60, kind: 'ball', fx: at.x, fy: at.y, owner: 0 });
      r.draw(s, 1, 1000);
      s.marks.length = 0;
      h.x = h.px = at.x + away;
      r.draw(s, 1, 1300);
      r.onEvents([...(hit ? [{ type: 'splat', x: h.x, y: h.y, left: 2, saved: false } as GameEvent] : []), land(at.x, at.y), land(at.x, at.y)], 1310);
      return n;
    };
    expect(run(1.3, true)).toBe(1);
    expect(run(1.3, false)).toBe(0);
    expect(run(0.3, true)).toBe(0);
    expect(run(1.3, true, true)).toBe(0);
    expect(run(4, true)).toBe(0);
  });

  it('a new skill’s picture goes into the hero and leaves nothing behind', () => {
    for (const still of [false, true]) for (const id of SKILL_IDS) {
      const { ctx, calls } = fakeContext();
      for (let t = 0; t < GAIN_MS; t += 90) drawGain(ctx, id, 100, 100, 22, 38, t, pal(), still);
      expect(calls.length, id).toBeGreaterThan(60);
      expect(sound(calls), id).toBe(true);
      calls.length = 0;
      drawGain(ctx, id, 100, 100, 22, 38, GAIN_MS, pal(), still);
      drawGain(ctx, id, 100, 100, 22, 38, -1, pal(), still);
      expect(calls.length, id).toBe(0);
    }
  });
});

describe('the shut gate', () => {
  it('rattles for a moment when it is pushed or tapped, and never with reduced motion', () => {
    for (const still of [false, true]) {
      const { r, calls } = make();
      r.reducedMotion = still;
      r.resize(390, 640, 1, BLEED);
      const s = createGame(configFromLevel(levelById('u1-1')!, BASE_LOADOUT));
      const jolts = (now: number) => { calls.length = 0; r.draw(s, 1, now); return calls.filter(([n, a]) => n === 'translate' && a[1] === 0 && (a[0]! > 0.001 || a[0]! < -0.001)).length; };
      const rest = jolts(1000);
      r.onEvents([{ type: 'shut' }], 2000);
      expect(jolts(2030) - rest, String(still)).toBe(still ? 0 : 2);
      expect(jolts(2600) - rest).toBe(0);
    }
  });
});
