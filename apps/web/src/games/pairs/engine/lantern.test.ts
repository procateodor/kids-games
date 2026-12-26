import { describe, expect, it } from 'vitest';
import { botTurn } from './bot';
import { configForEndless, configFromLevel } from './config';
import { LANTERNS_FROM, LANTERN_FROM, LIGHT_MS, PARTY, PARTY_EVERY, POINTS, STEP_MS, createGame, tick, turn } from './game';
import { cellOf, roundOf, shapeOf } from './layout';
import { LEVELS, levelById } from './levels';
import { outcomeOf } from './scoring';
import type { Card, GameConfig, GameState, PairsEvent } from './types';

const plain = (pairs: number, lanterns: number, more: Partial<GameConfig> = {}): GameConfig => ({
  mode: 'adventure', levelId: 'test', seed: 5, boards: [{ pairs, kind: 'same', peekMs: 0, lanterns }], turnLimit: 0, clockMs: 0, clockPerPairMs: 0,
  clockCapMs: 0, clockPerMistakeMs: 0, mistakeBudget: 0, swapEveryMs: 0, par: { three: 1, two: 2 }, ...more,
});
const lampOf = (s: GameState): [Card, Card] => s.cards.filter((c) => c.lantern) as [Card, Card];
const light = (s: GameState) => { const [a, b] = lampOf(s); turn(s, a.id); return turn(s, b.id).find((e): e is Extract<PairsEvent, { type: 'light' }> => e.type === 'light'); };

describe('the lantern (D-254)', () => {
  it('knows the cards that lie round a card, corners too, over the empty cell and never past an edge', () => {
    for (const pairs of [4, 6, 7, 12]) {
      const [cols, rows] = shapeOf(pairs);
      const grid = { across: true, cols, rows };
      for (let slot = 0; slot < pairs * 2; slot++) {
        const here = cellOf(slot, pairs, grid);
        const near = Array.from({ length: pairs * 2 }, (_, i) => i).filter((i) => {
          const c = cellOf(i, pairs, grid);
          return i !== slot && Math.abs(c.col - here.col) <= 1 && Math.abs(c.row - here.row) <= 1;
        });
        expect(roundOf(slot, pairs).sort((a, b) => a - b), `${pairs} pairs, slot ${slot}`).toEqual(near);
      }
    }
  });

  it('lies on both cards of a pair and leaves the deal of the seed as it was', () => {
    const with1 = createGame(plain(7, 1));
    const none = createGame(plain(7, 0));
    const [a, b] = lampOf(with1);
    expect(a.pair).toBe(b.pair);
    expect(with1.cards.filter((c) => c.lantern)).toHaveLength(2);
    expect(with1.cards.map((c) => [c.face, c.slot])).toEqual(none.cards.map((c) => [c.face, c.slot]));
    expect(with1.rng).toBe(none.rng);
  });

  it('found, it shows the cards round its two for a moment; they are not turned, and nobody is held to have seen them', () => {
    const s = createGame(plain(7, 1));
    const [a, b] = lampOf(s);
    const round = new Set([...roundOf(a.slot, 7), ...roundOf(b.slot, 7)]);
    const ev = light(s)!;
    expect(ev.ids.length).toBeGreaterThan(2);
    for (const c of s.cards) expect(s.lit.includes(c.id), `card ${c.id}`).toBe(round.has(c.slot) && !c.matched);
    expect(s.cards.filter((c) => s.lit.includes(c.id)).every((c) => !c.up && !c.seen)).toBe(true);
    expect(outcomeOf(s).powerUpsUsed).toBe(1);
    // a card can be turned in its light, and two that differ out of it are the board being learnt, not a mistake
    const [x] = s.lit.map((id) => s.cards[id]!);
    const y = s.cards.find((c) => !c.matched && c.pair !== x!.pair)!;
    turn(s, x!.id);
    expect(x!.up).toBe(true);
    turn(s, y.id);
    expect(s.mistakes).toBe(0);
    let out = 0;
    for (let i = 0; i < LIGHT_MS / STEP_MS + 2; i++) if (tick(s).some((e) => e.type === 'lightEnd')) out++;
    expect(out).toBe(1);
    expect(s.lit).toEqual([]);
  });

  it('stops a clock while it shines, and one with nothing left to show shows nothing', () => {
    const s = createGame(plain(6, 1, { clockMs: 60_000 }));
    light(s);
    const at = s.clockMs;
    for (let i = 0; i < 60; i++) tick(s);
    expect(s.clockMs).toBe(at);
    while (s.litUntilMs) tick(s);
    tick(s);
    expect(s.clockMs).toBeLessThan(at);
    const last = createGame(plain(3, 1));
    for (let p = 0; p < 3; p++) { const two = last.cards.filter((c) => c.pair === p); if (!two[0]!.lantern) two.forEach((c) => turn(last, c.id)); }
    expect(light(last)).toBeUndefined();
    expect(last.status).toBe('won');
  });

  it('is met with a tip in the first unit’s last board, then where many cards lie face down', () => {
    expect(LEVELS.filter((l) => l.board.lanterns).map((l) => [l.id, l.board.lanterns])).toEqual([['u1-8', 1], ['u2-4', 1], ['u2-8', 2], ['u3-7', 1]]);
    expect(levelById('u1-8')!.tip!.ro).toContain('felinar');
    expect(lampOf(createGame(configFromLevel(levelById('u1-8')!, 3)))).toHaveLength(2);
  });
});

describe('the party table (D-254)', () => {
  /** Plays on with the bot until the next deal. */
  const next = (s: GameState): Extract<PairsEvent, { type: 'deal' }> => {
    for (let i = 0; i < 60 * 300; i++) {
      const id = botTurn(s);
      if (id !== null) turn(s, id);
      const e = tick(s).find((x): x is Extract<PairsEvent, { type: 'deal' }> => x.type === 'deal');
      if (e) return e;
    }
    throw new Error('no deal');
  };

  it('comes after every four boards of endless and takes no board’s place; the others have lanterns by their size', () => {
    const s = createGame(configForEndless('classic', 11));
    const list = s.cfg.boards;
    for (let n = 1, plainOnes = 1; n < 12; n++) {
      const e = next(s);
      expect(e.party, `deal ${n}`).toBe((n + 1) % (PARTY_EVERY + 1) === 0);
      if (e.party) expect(s.spec).toBe(PARTY);
      else expect(s.spec).toBe(list[Math.min(plainOnes++, list.length - 1)]);
      const lamps = s.cards.filter((c) => c.lantern).length / 2;
      expect(lamps).toBe(e.party || s.spec.pairs < LANTERN_FROM ? 0 : s.spec.pairs < LANTERNS_FROM ? 1 : 2);
    }
  });

  it('shows its cards first, stops the clock, counts no mistake, and leaves the row of pairs as it was', () => {
    const s = createGame(configForEndless('turbo', 4));
    while (!next(s).party);
    expect(s.stage).toBe('peek');
    expect(s.cards.every((c) => c.up)).toBe(true);
    while (s.stage === 'peek') tick(s);
    const clock = s.clockMs;
    const { mistakes, streak } = s;
    expect(s.streak).toBeGreaterThan(1);
    const [a, b] = [s.cards[0]!, s.cards.find((c) => c.pair !== s.cards[0]!.pair)!];
    turn(s, a.id);
    const ev = turn(s, b.id);
    expect(ev.find((e) => e.type === 'miss')).toMatchObject({ mistake: false });
    for (let i = 0; i < 90; i++) tick(s);
    expect(s.clockMs).toBe(clock);
    expect([s.streak, s.mistakes]).toEqual([streak, mistakes]);
    turn(s, a.id);
    const pair = turn(s, s.cards.find((c) => c.pair === a.pair && c !== a)!.id).find((e) => e.type === 'pair');
    expect(pair).toMatchObject({ points: POINTS.party });
  });
});
