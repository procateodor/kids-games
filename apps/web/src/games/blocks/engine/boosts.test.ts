import { describe, expect, it } from 'vitest';
import { configForEndless } from './config';
import { BOOSTS, applyBoosts, applyHelp, canPlace, createGame, fitsSomewhere, patchesLeft, place } from './game';
import { FULL, N } from './plot';
import { DOT, SHAPES } from './shapes';
import { FREE, SUN, WEED, type BlocksEvent, type GameState } from './types';

/* Peticele's boosts (D-174): a seedling, or a row cleared, the first time nothing fits. */

/**
 * A plot planted all over but for ten single holes, none next to another, with two in the top row and two in the first
 * column; the tray holds a seedling and two larger patches (`shape`) that fit in no hole. Planting the seedling in the
 * top left hole completes no bed, and leaves nothing offered that fits: the run is stuck.
 */
function nearlyStuck(shape: number): GameState {
  const s = createGame(configForEndless('calm', 1));
  for (let y = 0; y < N; y++) {
    s.rows[y] = FULL;
    for (let x = 0; x < N; x++) s.cells[y * N + x] = 1;
  }
  const holes = [[0, 0], [3, 0], [2, 1], [4, 2], [6, 3], [1, 4], [0, 5], [3, 5], [5, 6], [7, 7]];
  for (const [x, y] of holes) { s.rows[y!] = s.rows[y!]! & ~(1 << x!); s.cells[y! * N + x!] = FREE; }
  s.tray = [{ shape: DOT, id: 100 }, { shape, id: 101 }, { shape, id: 102 }];
  return s;
}
/** A square of four: it never fits in a row of holes or a cleared row. A line of four: it fits in a cleared row. */
const SQUARE = SHAPES.findIndex((sh) => sh.w === 2 && sh.h === 2 && sh.size === 4);
const LINE = SHAPES.findIndex((sh) => sh.w === 4 && sh.h === 1);
const plantDot = (s: GameState): BlocksEvent[] => place(s, 0, 0, 0);

describe('Peticele\'s boosts', () => {
  it('offers the seedling and the clearing', () => {
    expect(BOOSTS).toEqual(['seedling', 'clearing']);
  });

  it('without them the run ends when nothing fits', () => {
    const s = nearlyStuck(SQUARE);
    plantDot(s);
    expect(s.status).toBe('lost');
  });

  it('the seedling is offered the first time nothing fits, in an empty place of the tray', () => {
    const s = nearlyStuck(SQUARE);
    applyBoosts(s, ['seedling']);
    const ev = plantDot(s);
    expect(ev).toContainEqual({ type: 'rescue', kind: 'seedling', slot: 0 });
    expect(s.status).toBe('playing');
    expect(s.tray[0]!.shape).toBe(DOT);
    expect(fitsSomewhere(s, 0)).toBe(true);
    expect(s.rescues.seedling).toBe(0);
    // planted (in a hole that completes no bed), and stuck again: no second rescue
    place(s, 0, 3, 5);
    expect(s.status).toBe('lost');
  });

  it('the clearing empties the fullest row, for no points, the first time nothing fits', () => {
    const s = nearlyStuck(LINE);
    applyBoosts(s, ['clearing']);
    const score = s.score;
    const ev = plantDot(s);
    const r = ev.find((e) => e.type === 'rescue');
    expect(r).toMatchObject({ type: 'rescue', kind: 'clearing' });
    const row = (r as { row: number }).row;
    expect(s.rows[row]).toBe(0);
    for (let x = 0; x < N; x++) expect(s.cells[row * N + x]).toBe(FREE);
    expect(s.status).toBe('playing');
    // the dot planted is its only point
    expect(s.score).toBe(score + 1);
  });

  it('the clearing leaves a sunflower standing in its row (D-283)', () => {
    const s = nearlyStuck(LINE);
    // (one in every row, on ground that is taken)
    for (let y = 0; y < N; y++) { const x = s.cells.slice(y * N, y * N + N).findIndex((c) => c !== FREE); s.cells[y * N + x] = SUN; s.suns[y] = 1 << x; }
    applyBoosts(s, ['clearing']);
    const r = plantDot(s).find((e) => e.type === 'rescue') as { row: number; cells: { cell: number }[] };
    expect(r.cells.some((c) => c.cell === SUN)).toBe(false);
    expect(s.suns[r.row]).toBeGreaterThan(0);
    expect(s.rows[r.row]).toBe(s.suns[r.row]);
  });

  it('with both, the seedling comes first and the clearing waits for the next time', () => {
    const s = nearlyStuck(SQUARE);
    applyBoosts(s, ['clearing', 'seedling']);
    plantDot(s);
    expect(s.rescues).toEqual({ seedling: 0, clearing: 1 });
  });

  it('the seedling is a gift: it takes none of a level’s counted patches', () => {
    // three patches of the budget of five are out; one is planted, and the seedling comes in its empty place
    const s = nearlyStuck(SQUARE);
    s.cfg = { ...s.cfg, budget: 5 };
    applyBoosts(s, ['seedling']);
    expect([s.dealt, patchesLeft(s)]).toEqual([3, 5]);
    plantDot(s);
    expect(s.tray.filter(Boolean)).toHaveLength(3);
    // four of the level's own are still to come, and the gift
    expect([s.dealt, patchesLeft(s)]).toEqual([3, 5]);
    expect(s.tray[0]!.id).toBeLessThan(0);
  });

  it('a row cleared with the last weeds in it wins the level that asks for them', () => {
    const s = nearlyStuck(LINE);
    // with the seedling planted the top row has one hole left: the fullest there is, and the one that is cleared
    s.cells[1] = WEED;
    s.cfg = { ...s.cfg, goal: { kind: 'weeds' } };
    s.weedsAtStart = s.weedsLeft = 1;
    applyBoosts(s, ['clearing']);
    const ev = plantDot(s);
    expect(s.weedsLeft).toBe(0);
    expect(s.status).toBe('won');
    expect(ev.filter((e) => e.type === 'win')).toHaveLength(1);
  });

  it('after a loss each step of help holds one rescue more, a second row cleared the last (D-206)', () => {
    const held = [0, 1, 2, 3].map((help) => {
      const s = nearlyStuck(SQUARE);
      applyHelp(s, help);
      return s.rescues.seedling + s.rescues.clearing;
    });
    expect(held).toEqual([0, 1, 2, 3]);
    // and all three come, one each time nothing fits
    const s = nearlyStuck(LINE);
    applyHelp(s, 3);
    const came: string[] = [];
    let ev = plantDot(s);
    for (let n = 0; n < 80 && s.status === 'playing'; n++) {
      for (const e of ev) if (e.type === 'rescue') came.push(e.kind);
      const slot = s.tray.findIndex((p, i) => p && fitsSomewhere(s, i));
      ev = [];
      find: for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (canPlace(s, slot, x, y)) { ev = place(s, slot, x, y); break find; }
    }
    expect(came.slice(0, 3)).toEqual(['seedling', 'clearing', 'clearing']);
  });

  it('a run with none of its boosts is the run as it was', () => {
    const a = createGame(configForEndless('classic', 5));
    const b = createGame(configForEndless('classic', 5));
    applyBoosts(b, ['shield', 'time']);
    expect(b).toEqual(a);
  });
});
