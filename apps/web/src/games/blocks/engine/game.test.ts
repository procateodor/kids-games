import { describe, expect, it } from 'vitest';
import { configForEndless, configFromLevel, readPlot } from './config';
import { BED_POINTS, CHAIN_GAP, DEW, PLANT_POINTS, SWEEP_POINTS, WATER_POINTS, advance, canPlace, createGame, mixAt, patchesLeft, pickPoints, place, plantable } from './game';
import { botMove } from './bot';
import { LEVELS } from './levels';
import { FULL, N, fits, fullBeds, pick, put, taken, wouldPick } from './plot';
import { adventureStars, endlessStars, goalProgress, outcomeOf } from './scoring';
import { BY_TIER, CAN, SHAPES, shapeById } from './shapes';
import { FREE, WEED, type GameConfig, type GameState, type Goal } from './types';

/** A run on a plot drawn as eight lines, with the tray set by hand to the shapes named. */
function game(plot: string[] | null, tray: string[], over: Partial<GameConfig> = {}): GameState {
  const base = configFromLevel(LEVELS[0]!, 7);
  const s = createGame({ ...base, plot: plot ? readPlot(plot) : [], goal: null, mode: 'endless', ...over });
  s.tray = [0, 1, 2].map((i) => (tray[i] ? { shape: shapeById(tray[i]).index, id: 100 + i } : null));
  return s;
}
const EMPTY = ['........', '........', '........', '........', '........', '........', '........', '........'];
const withRow = (y: number, line: string) => EMPTY.map((l, i) => (i === y ? line : l));

describe('the patches', () => {
  it('every shape is drawn from its own cells: size, width, height and rows agree', () => {
    for (const s of SHAPES) {
      expect(s.cells.length, s.id).toBe(s.size);
      for (const [x, y] of s.cells) { expect(x).toBeLessThan(s.w); expect(y).toBeLessThan(s.h); expect(s.rows[y]! & (1 << x)).not.toBe(0); }
      expect(s.size).toBeGreaterThanOrEqual(1);
      expect(s.kind).toBeGreaterThanOrEqual(1);
      expect(s.kind).toBeLessThan(WEED);
    }
    // no two patches are the same outline (a patch is never turned, so each way of lying is its own)
    expect(new Set(SHAPES.map((s) => s.rows.join(','))).size).toBe(SHAPES.length);
  });

  it('every tier has families to deal from, and the tiers grow', () => {
    const sizes = (['tiny', 'small', 'mid', 'big'] as const).map((t) => BY_TIER[t].flat().map((i) => SHAPES[i]!.size));
    for (const s of sizes) expect(s.length).toBeGreaterThan(0);
    expect(Math.max(...sizes[0]!)).toBeLessThanOrEqual(2);
    expect(Math.min(...sizes[3]!)).toBeGreaterThanOrEqual(5);
  });
});

describe('the plot as bits', () => {
  it('a patch fits on free ground inside the plot only', () => {
    const rows = new Array<number>(N).fill(0);
    const sq = shapeById('square-2');
    expect(fits(rows, sq, 0, 0)).toBe(true);
    expect(fits(rows, sq, 7, 0)).toBe(false);
    expect(fits(rows, sq, -1, 0)).toBe(false);
    put(rows, sq, 0, 0);
    expect(taken(rows)).toBe(4);
    expect(fits(rows, sq, 1, 1)).toBe(false);
    expect(fits(rows, sq, 2, 0)).toBe(true);
  });

  it('finds full rows and columns, and picking frees exactly them', () => {
    const rows = new Array<number>(N).fill(0);
    rows[2] = FULL;
    for (let y = 0; y < N; y++) rows[y]! |= 1 << 5;
    const mask = fullBeds(rows);
    expect(mask & FULL).toBe(1 << 2);
    expect(mask >> N).toBe(1 << 5);
    pick(rows, mask);
    expect(taken(rows)).toBe(0);
  });

  it('says beforehand which beds a patch would complete, without planting it', () => {
    const rows = readPlot(withRow(7, '111111..')).reduce((acc, c, i) => { if (c) acc[(i / N) | 0]! |= 1 << (i % N); return acc; }, new Array<number>(N).fill(0));
    expect(rows[7]).toBe(0b00111111);
    const line = shapeById('line-2-h');
    expect(wouldPick(rows, line, 6, 7)).toBe(1 << 7);
    expect(wouldPick(rows, line, 6, 6)).toBe(0);
    expect(rows[7]).toBe(0b00111111);
  });
});

describe('planting and picking', () => {
  it('a patch goes down whole, scores a point a cell, and empties its place in the tray', () => {
    const s = game(null, ['square-2', 'dot', 'line-3-h']);
    const ev = place(s, 0, 3, 3);
    expect(ev[0]).toMatchObject({ type: 'plant', slot: 0, x: 3, y: 3, points: 4 * PLANT_POINTS });
    expect(s.tray[0]).toBeNull();
    expect(s.cells[3 * N + 3]).toBe(shapeById('square-2').kind);
    expect(s.placed).toBe(1);
    expect(s.score).toBe(4);
  });

  it('refuses a place that is taken or off the plot, and an empty place of the tray, and reports nothing', () => {
    const s = game(withRow(0, '1.......'), ['square-2', 'dot']);
    expect(place(s, 0, 0, 0)).toEqual([]);
    expect(place(s, 0, 7, 7)).toEqual([]);
    expect(place(s, 2, 3, 3)).toEqual([]);
    expect(canPlace(s, 0, 1, 0)).toBe(true);
    expect(s.placed).toBe(0);
  });

  it('a full row is picked at once; two beds at once pay three times one', () => {
    const one = game(withRow(7, '1111111.'), ['dot', 'dot', 'dot']);
    const ev = place(one, 0, 7, 7);
    const pickEv = ev.find((e) => e.type === 'pick');
    expect(pickEv).toMatchObject({ beds: 1, chain: 1, points: BED_POINTS });
    expect(one.beds).toBe(1);
    expect(taken(one.rows)).toBe(0);
    expect(one.cells.every((c) => c === FREE)).toBe(true);
    // the plot was left bare: a sweep
    expect(ev.some((e) => e.type === 'sweep')).toBe(true);
    expect(one.score).toBe(1 + BED_POINTS + SWEEP_POINTS);

    const plot = EMPTY.map(() => '.......1');
    plot[7] = '1111111.';
    const two = game(plot, ['dot', 'dot', 'dot']);
    const ev2 = place(two, 0, 7, 7);
    expect(ev2.find((e) => e.type === 'pick')).toMatchObject({ beds: 2, rows: 1 << 7, cols: 1 << 7, points: pickPoints(2, 1) });
    expect(pickPoints(2, 1)).toBe(3 * BED_POINTS);
    expect(pickPoints(3, 1)).toBe(6 * BED_POINTS);
  });

  it('picks that follow one another make a chain, worth more at every step; planting without a pick ends it', () => {
    expect(pickPoints(1, 2)).toBe(BED_POINTS * 1.5);
    expect(pickPoints(1, 3)).toBe(BED_POINTS * 2);
    const plot = [...EMPTY];
    plot[0] = '1111111.';
    plot[1] = '1111111.';
    plot[2] = '1111111.';
    plot[7] = '1.......';
    const s = game(plot, ['dot', 'dot', 'dot']);
    place(s, 0, 7, 0);
    expect(s.chain).toBe(1);
    const ev = place(s, 1, 7, 1);
    expect(ev.find((e) => e.type === 'pick')).toMatchObject({ chain: 2, points: pickPoints(1, 2) });
    expect(s.maxChain).toBe(2);
    // patches planted with no pick: the chain holds for CHAIN_GAP - 1 of them, then ends
    s.tray = [0, 1, 2].map((i) => ({ shape: shapeById('dot').index, id: 200 + i }));
    for (let i = 0; i < CHAIN_GAP - 1; i++) place(s, i, 3 + i, 5);
    expect(s.chain).toBe(2);
    const end = place(s, CHAIN_GAP - 1, 1, 6);
    expect(end.some((e) => e.type === 'chainEnd')).toBe(true);
    expect(s.chain).toBe(0);
  });

  it('weeds go only with their bed, and are counted', () => {
    const s = game(withRow(4, '#######.'), ['dot', 'dot', 'dot']);
    expect(s.weedsAtStart).toBe(7);
    const ev = place(s, 0, 7, 4);
    expect(ev.find((e) => e.type === 'pick')).toMatchObject({ weeds: 7 });
    expect(s.weedsLeft).toBe(0);
  });

  it('three more come when all three are planted', () => {
    const s = game(null, ['dot', 'dot', 'dot']);
    place(s, 0, 0, 0);
    place(s, 1, 2, 0);
    expect(s.tray[2]).not.toBeNull();
    const ev = place(s, 2, 4, 0);
    expect(ev.some((e) => e.type === 'deal')).toBe(true);
    expect(s.tray.every((p) => p !== null)).toBe(true);
  });

  it('the run is lost when nothing offered fits any more', () => {
    // a checkerboard: single cells free everywhere, no two by two; a seedling goes down and only a square is left
    const t = game(['1.1.1.1.', '.1.1.1.1', '1.1.1.1.', '.1.1.1.1', '1.1.1.1.', '.1.1.1.1', '1.1.1.1.', '.1.1.1..'], ['dot', 'square-2']);
    t.tray[2] = null;
    expect(t.status).toBe('playing');
    const ev = place(t, 0, 7, 7);
    expect(t.status).toBe('lost');
    expect(t.cause).toBe('stuck');
    expect(ev.at(-1)).toEqual({ type: 'lose', cause: 'stuck' });
  });

  it('a level with a budget is lost when its patches run out before the goal', () => {
    const def = LEVELS.find((l) => l.budget)!;
    const s = createGame({ ...configFromLevel(def), budget: 3 });
    for (let i = 0; i < 3; i++) {
      const slot = s.tray.findIndex((p) => p !== null);
      let done = false;
      for (let y = 0; y < N && !done; y++) for (let x = 0; x < N && !done; x++) if (canPlace(s, slot, x, y)) { place(s, slot, x, y); done = true; }
    }
    expect(s.status).toBe('lost');
    expect(s.cause).toBe('budget');
  });

  it('the clock counts only while the run is on', () => {
    const s = game(null, ['dot']);
    advance(s);
    expect(s.tick).toBe(1);
    s.status = 'lost';
    advance(s);
    expect(s.tick).toBe(1);
  });
});

describe('the deal', () => {
  it('a run deals the same patches for the same seed, and others for another', () => {
    const a = createGame(configForEndless('classic', 5));
    const b = createGame(configForEndless('classic', 5));
    expect(a.tray).toEqual(b.tray);
    const hand = (seed: number) => createGame(configForEndless('classic', seed)).tray.map((p) => p!.shape).join();
    expect(new Set([1, 2, 3, 4, 5, 6].map(hand)).size).toBeGreaterThan(1);
  });

  it('never deals three patches that cannot all be planted on the plot as it is', () => {
    // a crowded plot: only a few cells free in scattered places
    const plot = ['11.11111', '11111.11', '1.111111', '111111.1', '1111.111', '11111111'.slice(0, 7) + '.', '111.1111', '1111111.'];
    for (const d of ['calm', 'classic', 'turbo'] as const) {
      for (let seed = 1; seed <= 20; seed++) {
        const s = createGame({ ...configForEndless(d, seed), plot: readPlot(plot), weeds: 0 });
        const shapes = s.tray.map((p) => p!.shape);
        expect(plantable(s.rows, shapes), `${d} #${seed}`).toBe(true);
      }
    }
  });

  it('endless moves to its late mix over its first deals', () => {
    const cfg = configForEndless('classic', 1);
    expect(mixAt(cfg, 0)).toEqual(cfg.mix);
    expect(mixAt(cfg, cfg.rampDeals)).toEqual(cfg.mixLate);
    expect(configForEndless('turbo', 1).weeds).toBeGreaterThan(0);
    const t = createGame(configForEndless('turbo', 3));
    expect(t.weedsAtStart).toBe(configForEndless('turbo', 3).weeds);
    // no row nor column starts with more than three weeds
    for (let i = 0; i < N; i++) {
      let row = 0;
      let col = 0;
      for (let j = 0; j < N; j++) { if (t.cells[i * N + j] === WEED) row++; if (t.cells[j * N + i] === WEED) col++; }
      expect(row).toBeLessThanOrEqual(3);
      expect(col).toBeLessThanOrEqual(3);
    }
  });
});

describe('scoring', () => {
  const won = (goal: Goal, par: GameConfig['par'], over: Partial<GameState>): GameState => {
    const s = createGame({ ...configFromLevel(LEVELS[2]!), goal, par });
    Object.assign(s, { status: 'won', ...over });
    return s;
  };

  it('stars: one for finishing, one for few patches, one for the score (or the chain where the goal is a score)', () => {
    expect(adventureStars(won({ kind: 'beds', count: 4 }, { patches: 10, score: 300 }, { placed: 12, score: 200 }))).toBe(1);
    expect(adventureStars(won({ kind: 'beds', count: 4 }, { patches: 10, score: 300 }, { placed: 10, score: 200 }))).toBe(2);
    expect(adventureStars(won({ kind: 'beds', count: 4 }, { patches: 10, score: 300 }, { placed: 10, score: 300 }))).toBe(3);
    expect(adventureStars(won({ kind: 'score', score: 900 }, { patches: 10, chain: 3 }, { placed: 9, score: 900, maxChain: 2 }))).toBe(2);
    expect(adventureStars(won({ kind: 'score', score: 900 }, { patches: 10, chain: 3 }, { placed: 9, score: 900, maxChain: 3 }))).toBe(3);
    const lost = won({ kind: 'beds', count: 4 }, { patches: 10, score: 1 }, { status: 'lost', placed: 1, score: 50 });
    expect(adventureStars(lost)).toBe(0);
  });

  it('the outcome reports the chain as the combo, and endless stars by its thresholds', () => {
    const s = createGame(configForEndless('calm', 1));
    s.score = s.cfg.starsAt![1];
    s.maxChain = 4;
    s.status = 'lost';
    s.cause = 'stuck';
    expect(endlessStars(s)).toBe(2);
    const o = outcomeOf(s, 10);
    expect(o).toMatchObject({ mode: 'endless', stars: 2, maxCombo: 4, newBest: true, won: true, difficulty: 'calm', cause: 'stuck' });
    expect(goalProgress(s)).toBeNull();
    const l = createGame(configFromLevel(LEVELS[0]!));
    expect(goalProgress(l)).toEqual({ value: 0, max: 2 });
  });
});

describe('the dewdrop and the watering can', () => {
  it('the bed picked through the dewdrop brings the can with the next deal; another bed does not', () => {
    const plot = [...withRow(7, '1111111.')];
    plot[6] = '1111111.';
    const s = game(plot, ['dot', 'dot', 'dot'], { dew: [2, 7] });
    const other = place(s, 0, 7, 6);
    expect(other.some((e) => e.type === 'dewPicked')).toBe(false);
    const ev = place(s, 1, 7, 7);
    expect(ev).toContainEqual({ type: 'dewPicked', x: 2, y: 7 });
    expect([s.dew, s.cans]).toEqual([-1, 1]);
    place(s, 2, 0, 0);
    expect(s.tray.map((p) => p!.shape === CAN)).toEqual([false, false, true]);
    expect(s.cans).toBe(0);
  });

  it('a column through it counts as well, and a level’s counted patches are still all dealt', () => {
    const plot = EMPTY.map((_, y) => (y ? '1.......' : '........'));
    const s = game(plot, ['dot', 'dot', 'dot'], { dew: [0, 4], budget: 9 });
    place(s, 0, 0, 0);
    expect(s.cans).toBe(1);
    place(s, 1, 3, 3);
    place(s, 2, 5, 5);
    // the can is a gift: two of the nine come with it and four are still to come
    expect(s.dealt).toBe(5);
    expect(patchesLeft(s)).toBe(6);
  });

  it('the can frees nine places wherever it is poured, weeds too, and is no patch planted, no bed and no break of the chain', () => {
    const s = game(['11......', '1#2.....', '.33.....', '........', '........', '........', '........', '........'], ['dot', 'dot'], { goal: null });
    s.tray[2] = { shape: CAN, id: -1 };
    s.chain = 2; s.idle = 1;
    expect(canPlace(s, 2, 0, 0)).toBe(true);
    expect(canPlace(s, 2, 6, 0)).toBe(false);
    const ev = place(s, 2, 0, 0);
    expect(ev).toHaveLength(1);
    expect(ev[0]).toMatchObject({ type: 'water', x: 0, y: 0, points: 7 * WATER_POINTS, weeds: 1 });
    expect(taken(s.rows)).toBe(0);
    expect(s.cells.every((c) => c === FREE)).toBe(true);
    expect([s.placed, s.beds, s.chain, s.idle, s.weedsLeft, s.tray[2]]).toEqual([0, 0, 2, 1, 0, null]);
    expect(outcomeOf(s).powerUpsUsed).toBe(1);
  });

  it('pulls the last weed of a level, and while it is in hand the run cannot be stuck', () => {
    const s = game(withRow(3, '...#....'), [], { goal: { kind: 'weeds' }, mode: 'adventure' });
    s.tray[2] = { shape: CAN, id: -1 };
    place(s, 2, 2, 2);
    expect(s.status).toBe('won');
    // every other place taken in a pattern no patch fits: the can still does, and frees room
    const full = Array.from({ length: 8 }, (_, y) => (y % 2 ? '1.1.1.1.' : '.1.1.1.1'));
    const t = game(full, ['square-2', 'square-2']);
    t.tray[2] = { shape: CAN, id: -1 };
    place(t, 2, 0, 0);
    expect(t.status).toBe('playing');
    expect(botMove(t)).not.toBeNull();
  });

  it('settles in endless after the first beds, one at a time, and never by itself in a level', () => {
    const s = createGame(configForEndless('classic', 3));
    let drops = 0;
    let used = 0;
    while (s.status === 'playing' && s.placed < 160) {
      const m = botMove(s)!;
      for (const e of place(s, m.slot, m.x, m.y)) {
        if (e.type === 'dew') { drops++; expect(s.beds).toBeGreaterThanOrEqual(DEW.first); }
        if (e.type === 'water') used++;
      }
    }
    expect(drops).toBeGreaterThan(2);
    expect(used).toBeGreaterThan(1);
    expect(s.watered).toBe(used);
    const level = createGame(configFromLevel(LEVELS[7]!));
    while (level.status === 'playing') { const m = botMove(level)!; expect(place(level, m.slot, m.x, m.y).some((e) => e.type === 'dew')).toBe(false); }
  });
});
