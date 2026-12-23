import { describe, expect, it, vi } from 'vitest';
import { botMove } from './bot';
import { configFromLevel } from './config';
import { dealPicture, dealPieces, easier } from './deal';
import { ALIVE_STEPS, GLOW_AFTER, HAND_AFTER, IN_STEPS, POINTS, aim, createGame, dropAt, dropOn, fits, glows, left, letGo, nope, playing, progress, shown, take, targetOf, tick, turn, turnsLeft } from './game';
import { LEVELS, levelById } from './levels';
import { adventureStars, goalProgress, outcomeOf, xpFor } from './scoring';
import { PERIOD, keyOf, standsAs, turnsNeeded } from './shapes';
import { SLIPS, type GameEvent, type GameState, type Slip } from './types';

vi.setConfig({ testTimeout: 60_000 });

const level = (id: string) => levelById(id)!;
const start = (id: string, seed = 7): GameState => {
  const s = createGame(configFromLevel(level(id), seed));
  for (let i = 0; i < IN_STEPS + 2; i++) tick(s);
  return s;
};
const steps = (s: GameState, n: number): GameEvent[] => { const all: GameEvent[] = []; for (let i = 0; i < n; i++) all.push(...tick(s)); return all; };
/** Plays a run to its end with the bot; returns the state (and fails if it never ends). */
function run(id: string, seed: number, careless = false): GameState {
  const s = createGame(configFromLevel(level(id), seed));
  for (let i = 0; i < 60_000 && s.status === 'playing'; i++) { botMove(s, careless); tick(s); }
  return s;
}
/** Puts a piece right, turning it first. */
function solve(s: GameState, id: number): void {
  const p = s.pieces[id]!;
  for (let n = turnsLeft(s, p); n > 0; n--) turn(s, id);
  expect(dropOn(s, id, targetOf(s, p))).toBe('right');
}
/** An empty outline the piece does not look like, or -1. */
const other = (s: GameState, id: number): number => s.picture.slots.findIndex((q, i) => s.filled[i]! < 0 && keyOf(q) !== keyOf(s.pieces[id]!) && aim(s, s.pieces[id]!, q.x, q.y).fit < 0);

describe('a picture', () => {
  it('arrives, then waits for the child for as long as it takes: nothing moves and nothing is lost by waiting', () => {
    const s = createGame(configFromLevel(level('u1-2'), 3));
    expect(s.phase).toBe('in');
    expect(playing(s)).toBe(false);
    expect(take(s, 0)).toBe(false);
    const events = steps(s, IN_STEPS + 1);
    expect(events.map((e) => e.type)).toEqual(['deal', 'ready']);
    expect(playing(s)).toBe(true);
    const before = JSON.stringify({ ...s, step: 0, timeMs: 0 });
    steps(s, 60 * 60 * 5);
    expect(JSON.stringify({ ...s, step: 0, timeMs: 0 })).toBe(before);
    expect(s.status).toBe('playing');
  });

  it('is the same for the same seed, and differs between seeds', () => {
    for (const l of LEVELS) {
      const [a, b] = [createGame(configFromLevel(l, 11)), createGame(configFromLevel(l, 11))];
      expect(JSON.stringify(a), l.id).toBe(JSON.stringify(b));
    }
    const looks = new Set([1, 2, 3, 4, 5, 6, 7, 8].map((seed) => JSON.stringify(createGame(configFromLevel(level('u2-1'), seed)).pieces.map((p) => [p.cell, p.hue]))));
    expect(looks.size).toBeGreaterThan(2);
  });

  it('gives every piece exactly the outlines of its own shape and size: one, or as many as there are equal pieces', () => {
    for (const l of LEVELS) for (const seed of [1, 2, 3]) {
      const s = createGame(configFromLevel(l, seed));
      expect(s.pieces, l.id).toHaveLength(s.cfg.pieces);
      expect(s.pieces.map((p) => p.cell).sort((a, b) => a - b), l.id).toEqual(s.pieces.map((_, i) => i));
      for (const p of s.pieces) {
        const mine = s.picture.slots.filter((slot) => keyOf(slot) === keyOf(p));
        const twins = s.pieces.filter((q) => keyOf(q) === keyOf(p));
        expect(mine.length, `${l.id} ${p.shape}`).toBe(twins.length);
        expect(mine.length, l.id).toBeGreaterThanOrEqual(1);
        expect(keyOf(s.picture.slots[p.home]!), l.id).toBe(keyOf(p));
        // a piece keeps its own colour: the picture's
        expect(p.hue, l.id).toBe(s.picture.slots[p.home]!.hue);
      }
    }
  });

  it('turns only what shows a turn, by as many taps as the level allows; a square and a circle never ask for one', () => {
    let turnedSomewhere = 0;
    for (const l of LEVELS) for (const seed of [1, 2, 3, 4]) {
      const s = createGame(configFromLevel(l, seed));
      const off = s.pieces.filter((p) => !standsAs(p.shape, p.rot, s.picture.slots[p.home]!.rot));
      expect(off.length, `${l.id} seed ${seed}`).toBe(l.turned);
      expect(s.turning, l.id).toBe(l.turned > 0);
      for (const p of s.pieces) {
        const need = turnsNeeded(p.shape, p.rot, s.picture.slots[p.home]!.rot);
        if (PERIOD[p.shape] === 1) expect(need, `${l.id} ${p.shape}`).toBe(0);
        if (PERIOD[p.shape] === 2) expect(need, l.id).toBeLessThanOrEqual(1);
        expect(need, `${l.id} ${p.shape}`).toBeLessThanOrEqual(Math.max(l.turns, 0));
        // exactly that many taps make it stand right, and not fewer
        for (let n = 0; n < need; n++) expect(standsAs(p.shape, p.rot + n, s.picture.slots[p.home]!.rot), l.id).toBe(false);
        expect(standsAs(p.shape, p.rot + need, s.picture.slots[p.home]!.rot), l.id).toBe(true);
      }
      turnedSomewhere += off.length;
    }
    expect(turnedSomewhere).toBeGreaterThan(100);
    // units 1 to 4, 6 (its first levels) and 7 never turn anything
    for (const l of LEVELS.filter((x) => x.unit <= 4 || x.unit === 7)) expect(l.turned, l.id).toBe(0);
  });
});

describe('taking, turning and letting go', () => {
  it('a piece let go near its outline snaps in and never moves again', () => {
    const s = start('u1-1');
    const p = s.pieces[0]!;
    const slot = s.picture.slots[targetOf(s, p)]!;
    // a little off the middle: within half the piece's size
    expect(dropAt(s, 0, slot.x + p.w * 0.3, slot.y - p.h * 0.3)).toBe('right');
    expect(p.at).toBe(targetOf(s, s.pieces[1]!) === 0 ? 1 : p.home);
    expect(s.filled[p.at]).toBe(0);
    expect(s.score).toBe(POINTS.first);
    expect(s.firsts).toBe(1);
    expect(take(s, 0)).toBe(false);
    expect(turn(s, 0)).toBe(false);
    expect(dropOn(s, 0, 1)).toBe('none');
    expect(s.pieces[0]!.at).toBe(p.at);
    const events = steps(s, 1);
    expect(events).toContainEqual({ type: 'right', piece: 0, slot: p.at, first: true, points: POINTS.first, left: 1 });
  });

  it('a piece let go far from any outline simply goes back: nothing is counted', () => {
    const s = start('u1-1');
    expect(dropAt(s, 0, -30, -30)).toBe('back');
    expect(s.misses).toBe(0);
    expect(s.pieces[0]!.wrongs).toBe(0);
    expect(s.pieces[0]!.at).toBe(-1);
    expect(s.last.what).toBe('back');
    expect(steps(s, 1)).toContainEqual({ type: 'back', piece: 0 });
  });

  it('a piece let go at an outline it does not fit goes back to the tray, and that is all', () => {
    const s = start('u1-1');
    const wrong = other(s, 0);
    expect(wrong).toBeGreaterThanOrEqual(0);
    expect(dropOn(s, 0, wrong)).toBe('wrong');
    expect(s.status).toBe('playing');
    expect(s.pieces[0]!.at).toBe(-1);
    expect(s.filled[wrong]).toBe(-1);
    expect(s.misses).toBe(1);
    expect(s.score).toBe(0);
    expect(s.pieces[0]!.wrongs).toBe(1);
    const events = steps(s, 1);
    expect(events).toContainEqual({ type: 'wrong', piece: 0, slot: wrong, slip: 'shape', glow: false, hand: false });
    // put right afterwards it is worth less, and is not a first try
    solve(s, 0);
    expect(s.score).toBe(POINTS.later);
    expect(s.firsts).toBe(0);
  });

  it('its outline glows after two wrong drops and the hand shows the way after three', () => {
    const s = start('u3-4');
    const id = s.pieces.find((p) => other(s, p.id) >= 0)!.id;
    const to = targetOf(s, s.pieces[id]!);
    expect(GLOW_AFTER).toBe(2);
    expect(HAND_AFTER).toBe(3);
    dropOn(s, id, other(s, id));
    expect(glows(s, to)).toBe(false);
    expect(s.hand).toBe(-1);
    dropOn(s, id, other(s, id));
    expect(glows(s, to)).toBe(true);
    expect(s.hand).toBe(-1);
    expect(steps(s, 1).filter((e) => e.type === 'wrong').pop()).toMatchObject({ glow: true, hand: false });
    dropOn(s, id, other(s, id));
    expect(s.hand).toBe(id);
    expect(steps(s, 1).filter((e) => e.type === 'wrong').pop()).toMatchObject({ glow: true, hand: true });
    // no other outline glows
    expect(s.picture.slots.filter((_, i) => glows(s, i))).toHaveLength(1);
    solve(s, id);
    expect(s.hand).toBe(-1);
    expect(s.picture.slots.some((_, i) => glows(s, i))).toBe(false);
    expect(s.status).toBe('playing');
  });

  it('equal pieces are interchangeable: either snaps into either place', () => {
    const s = start('u1-5');
    const twins = s.pieces.filter((p) => s.pieces.some((q) => q !== p && keyOf(q) === keyOf(p)));
    expect(twins).toHaveLength(2);
    const [a, b] = twins as [typeof twins[0], typeof twins[0]];
    // the first goes to the other's home
    expect(dropOn(s, a.id, b.home)).toBe('right');
    expect(a.at).toBe(b.home);
    // and the second is now for the place left
    expect(targetOf(s, b)).toBe(a.home);
    expect(dropOn(s, b.id, a.home)).toBe('right');
    expect(s.misses).toBe(0);
  });

  it('a tap takes a piece, another piece taken puts the first back, and letting go costs nothing', () => {
    const s = start('u2-1');
    expect(take(s, 1)).toBe(true);
    expect(s.held).toBe(1);
    expect(take(s, 2)).toBe(true);
    expect(s.held).toBe(2);
    letGo(s);
    expect(s.held).toBe(-1);
    nope(s);
    expect(s.last.what).toBe('nope');
    expect(s.misses).toBe(0);
    expect(steps(s, 1).map((e) => e.type)).toEqual(['take', 'take', 'nope']);
  });

  it('a turned piece snaps only once it stands as its outline does; at its own outline before that it is a turn forgotten', () => {
    const s = start('u5-1');
    expect(s.turning).toBe(true);
    const p = s.pieces.find((q) => turnsLeft(s, q) > 0)!;
    const to = targetOf(s, p);
    const need = turnsLeft(s, p);
    expect(fits(p, s.picture.slots[to]!)).toBe(false);
    expect(dropOn(s, p.id, to)).toBe('wrong');
    expect(steps(s, 1).filter((e) => e.type === 'wrong').pop()).toMatchObject({ slip: 'turn' });
    expect(s.slips.turn).toBe(1);
    for (let n = 0; n < need; n++) expect(turn(s, p.id)).toBe(true);
    expect(turnsLeft(s, p)).toBe(0);
    expect(dropOn(s, p.id, to)).toBe('right');
    // where nothing lies turned, nothing turns
    const plain = start('u1-1');
    expect(turn(plain, 0)).toBe(false);
    expect(plain.pieces[0]!.rot).toBe(plain.picture.slots[0]!.rot);
  });

  it('names the slip: another shape, another size, a place missed in a shadow', () => {
    const size = start('u4-1');
    const [small, big] = [...size.pieces].sort((a, b) => a.w - b.w) as [typeof size.pieces[0], typeof size.pieces[0], typeof size.pieces[0]];
    dropOn(size, small.id, big.home);
    expect(steps(size, 1).pop()).toMatchObject({ type: 'wrong', slip: 'size' });
    const shadow = start('u7-1');
    expect(shadow.outline).toBe('shadow');
    const id = shadow.pieces.find((p) => other(shadow, p.id) >= 0)!.id;
    const to = targetOf(shadow, shadow.pieces[id]!);
    expect(shown(shadow, to)).toBe(false);
    dropOn(shadow, id, other(shadow, id));
    expect(steps(shadow, 1).pop()).toMatchObject({ type: 'wrong', slip: 'place' });
    // the missed piece's own outline now shows faintly in the shadow; the others do not
    expect(shown(shadow, to)).toBe(true);
    expect(shadow.picture.slots.filter((_, i) => shown(shadow, i))).toHaveLength(1);
  });

  it('a right piece dropped on its own outline snaps even where a smaller outline lies on it', () => {
    // the wall of the house carries a door and a window
    const s = start('u3-3');
    const wall = s.pieces.find((p) => p.shape === 'square')!;
    const door = s.pieces.find((p) => p.shape === 'rect')!;
    const doorSlot = s.picture.slots[door.home]!;
    // let go right over the door's outline: the wall still goes to the wall
    expect(dropAt(s, wall.id, doorSlot.x, doorSlot.y)).toBe('right');
    expect(wall.at).toBe(wall.home);
    // and the door, let go on the wall away from its own place, is a slip
    expect(dropAt(s, door.id, s.picture.slots[wall.home]!.x + (doorSlot.x < s.picture.slots[wall.home]!.x ? 1.8 : -1.8), s.picture.slots[wall.home]!.y - 2.2)).not.toBe('right');
  });
});

describe('the end of a level', () => {
  it('the picture comes alive when its last piece is in, and then the level is won', () => {
    const s = start('u1-1');
    solve(s, 0);
    expect(left(s)).toBe(1);
    expect(progress(s)).toBe(1);
    solve(s, 1);
    expect(s.phase).toBe('alive');
    expect(playing(s)).toBe(false);
    const events = steps(s, ALIVE_STEPS + 1);
    expect(events.map((e) => e.type)).toEqual(['right', 'right', 'alive', 'won']);
    expect(s.status).toBe('won');
    expect(adventureStars(s)).toBe(3);
    expect(goalProgress(s)).toEqual({ value: 2, max: 2 });
    const out = outcomeOf(s);
    expect(out).toMatchObject({ won: true, stars: 3, mode: 'adventure', levelId: 'u1-1', score: 2 * POINTS.first, xp: xpFor(s, 3) });
    expect(out.xp).toBe(25);
    // a finished run stands still
    const before = JSON.stringify(s);
    steps(s, 100);
    expect(JSON.stringify(s)).toBe(before);
  });

  it('the stars reward care, never speed: waiting costs nothing, wrong drops cost the second and third', () => {
    const slow = start('u2-1');
    steps(slow, 60 * 60 * 10);
    for (const p of slow.pieces) solve(slow, p.id);
    steps(slow, ALIVE_STEPS + 1);
    expect(adventureStars(slow)).toBe(3);

    const wild = start('u2-1');
    for (const p of wild.pieces) { const o = other(wild, p.id); if (o >= 0) dropOn(wild, p.id, o); solve(wild, p.id); }
    steps(wild, ALIVE_STEPS + 1);
    // (two wrong shapes bring a practice picture first)
    expect(wild.round).toBe(1);
    for (let i = 0; i < 100; i++) tick(wild);
    for (const p of wild.pieces) solve(wild, p.id);
    steps(wild, ALIVE_STEPS + 1);
    expect(wild.status).toBe('won');
    expect(adventureStars(wild)).toBe(1);
    expect(outcomeOf(wild).won).toBe(true);
  });

  it('a slip that happened twice comes once more in an easier form, and counts for nothing', () => {
    const wants: Record<string, Slip> = { 'u4-1': 'size', 'u5-2': 'turn', 'u7-2': 'place', 'u3-2': 'shape' };
    for (const [id, slip] of Object.entries(wants)) {
      const s = start(id, 5);
      // twice the same kind of slip, then everything right
      let made = 0;
      for (const p of s.pieces) {
        if (made < 2) {
          const wrong = slip === 'turn' ? (turnsLeft(s, p) > 0 ? targetOf(s, p) : -1)
            : slip === 'size' ? s.picture.slots.findIndex((q, i) => s.filled[i]! < 0 && q.shape === p.shape && keyOf(q) !== keyOf(p) && aim(s, p, q.x, q.y).fit < 0)
            : other(s, p.id);
          if (wrong >= 0) { expect(dropOn(s, p.id, wrong), id).toBe('wrong'); made++; }
        }
        solve(s, p.id);
      }
      expect(made, id).toBe(2);
      expect(s.slips[slip], id).toBe(2);
      expect(s.encore, id).toBe(slip);
      const [misses, firsts, pieces] = [s.misses, s.firsts, s.cfg.pieces];
      const events = steps(s, ALIVE_STEPS + 1);
      expect(events.some((e) => e.type === 'won'), id).toBe(false);
      expect(events.filter((e) => e.type === 'deal').pop(), id).toMatchObject({ round: 1 });
      expect(s.round).toBe(1);
      expect(s.picture.key).toBe('easy');
      expect(s.pieces.length, id).toBeLessThanOrEqual(3);
      // the easier form of that kind of match
      if (slip === 'size') { expect(new Set(s.pieces.map((p) => p.shape)).size).toBe(1); expect(s.outline).toBe('colour'); expect(new Set(s.pieces.map((p) => p.hue)).size).toBe(3); }
      if (slip === 'turn') { expect(s.turning).toBe(true); for (const p of s.pieces) expect(turnsNeeded(p.shape, p.rot, s.picture.slots[p.home]!.rot)).toBe(1); }
      if (slip === 'place') { expect(s.outline).toBe('shadow'); expect(s.picture.slots.every((_, i) => shown(s, i))).toBe(true); }
      if (slip === 'shape') { expect(new Set(s.pieces.map((p) => p.shape)).size).toBe(3); expect(s.outline).toBe('colour'); }
      steps(s, IN_STEPS + 1);
      if (slip === 'turn') expect(s.hand).toBeGreaterThanOrEqual(0);
      // the bar stays full; a slip here costs nothing
      expect(goalProgress(s)).toEqual({ value: pieces, max: pieces });
      const o = other(s, 0);
      if (o >= 0) dropOn(s, 0, o);
      for (const p of s.pieces) solve(s, p.id);
      expect([s.misses, s.firsts]).toEqual([misses, firsts]);
      expect(steps(s, ALIVE_STEPS + 1).some((e) => e.type === 'won'), id).toBe(true);
      expect(s.status).toBe('won');
      expect(s.round).toBe(1);
    }
    // without two slips of a kind, no practice picture
    const clean = start('u4-1');
    dropOn(clean, 0, other(clean, 0) >= 0 ? other(clean, 0) : 0);
    for (const p of clean.pieces) if (p.at < 0) solve(clean, p.id);
    expect(clean.encore).toBeNull();
  });

  it('a practice picture is dealt from the seed, small, and solvable for every kind of slip', () => {
    for (const slip of SLIPS) for (let seed = 1; seed <= 20; seed++) {
      const [a, b] = [easier({ rng: seed }, slip), easier({ rng: seed }, slip)];
      expect(a).toEqual(b);
      expect(a.picture.slots.length).toBeGreaterThanOrEqual(2);
      expect(a.picture.slots.length).toBeLessThanOrEqual(3);
      expect(a.picture.w).toBeLessThanOrEqual(10.001);
      const pieces = dealPieces({ rng: seed }, a.picture, a.turned, a.turns, true);
      expect(new Set(a.picture.slots.map(keyOf)).size, `${slip} ${seed}`).toBe(pieces.length);
    }
  });

  it('a level that shows its idea has the hand take the first piece to its outline, once', () => {
    const guides = LEVELS.filter((l) => l.guide);
    expect(guides.map((l) => l.id)).toEqual(['u1-1', 'u3-1', 'u4-1', 'u5-1', 'u7-1', 'u8-1']);
    for (const l of guides) {
      const s = start(l.id, 9);
      const first = s.pieces.find((p) => p.cell === 0)!;
      expect(s.hand, l.id).toBe(first.id);
      // where pieces turn, the piece shown is one that needs turning
      if (l.turned) expect(turnsLeft(s, first), l.id).toBeGreaterThan(0);
      expect(glows(s, targetOf(s, first)), l.id).toBe(true);
      solve(s, first.id);
      expect(s.hand, l.id).toBe(-1);
    }
    expect(start('u1-2').hand).toBe(-1);
  });
});

describe('the bot', () => {
  it('finishes every one of the 64 levels with three stars', () => {
    for (const l of LEVELS) {
      const s = run(l.id, 101 + l.unit * 8 + l.index);
      expect(s.status, l.id).toBe('won');
      expect(adventureStars(s), l.id).toBe(3);
      expect(s.misses, l.id).toBe(0);
      expect(s.round, l.id).toBe(0);
    }
  });

  it('finishes a sample from each unit on three seeds with three stars', () => {
    for (const id of ['u1-3', 'u2-5', 'u3-8', 'u4-6', 'u5-5', 'u5-8', 'u6-7', 'u7-8', 'u8-4', 'u8-8']) for (const seed of [1, 22, 333]) {
      expect(adventureStars(run(id, seed)), `${id} seed ${seed}`).toBe(3);
    }
  });

  it('a careless player (first a wrong outline, then the right one) still finishes every level', () => {
    let [slips, pieces] = [0, 0];
    for (const l of LEVELS) {
      const s = run(l.id, 55 + l.index, true);
      expect(s.status, l.id).toBe('won');
      expect(outcomeOf(s).won, l.id).toBe(true);
      expect(adventureStars(s), l.id).toBeGreaterThanOrEqual(1);
      // it really was careless
      expect(s.misses, l.id).toBeGreaterThanOrEqual(1);
      slips += s.misses;
      pieces += s.cfg.pieces;
    }
    // (the last pieces of a picture have no wrong outline left to try)
    expect(slips / pieces).toBeGreaterThan(0.6);
  });

  it('plays the same run for the same seed', () => {
    const [a, b] = [run('u8-8', 4, true), run('u8-8', 4, true)];
    expect(JSON.stringify(a)).toBe(JSON.stringify(b));
    expect(dealPicture({ rng: 4 }, 'tmeadow')).toEqual(dealPicture({ rng: 4 }, 'tmeadow'));
  });
});
