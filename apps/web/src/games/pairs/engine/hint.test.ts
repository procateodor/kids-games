import { describe, expect, it } from 'vitest';
import { configFromLevel } from './config';
import { createGame, partnerOf, tick, turn } from './game';
import { pairToShow, whereByRule } from './hint';
import { LEVELS } from './levels';
import type { GameState } from './types';

const start = (s: GameState) => { for (let i = 0; i < 1200 && s.stage !== 'play'; i++) tick(s); };

describe('the pair that is shown', () => {
  it('finishes every board when it is followed, without one mistake', () => {
    for (const level of LEVELS) for (const seed of [3, 17]) {
      const s = createGame(configFromLevel(level, seed));
      start(s);
      for (let i = 0; i < 60 && s.status === 'playing'; i++) {
        const two = pairToShow(s);
        if (!two) { tick(s); continue; }
        expect(two[0].pair).toBe(two[1].pair);
        for (const c of two) if (!c.up) turn(s, c.id);
      }
      expect(s.status, level.id).toBe('won');
      expect(s.mistakes, level.id).toBe(0);
    }
  });

  it('shows the open card its partner, and else a pair already seen before one nobody has seen', () => {
    const s = createGame(configFromLevel(LEVELS.find((l) => !l.board.peekMs && !l.swapEverySec && l.board.pairs > 3)!, 5));
    start(s);
    for (const c of s.cards) c.seen = false;
    const a = s.cards[4]!;
    a.seen = partnerOf(s, a).seen = true;
    s.cards[0]!.seen = true;
    expect(pairToShow(s)!.map((c) => c.pair)).toEqual([a.pair, a.pair]);
    turn(s, 0);
    expect(pairToShow(s)!.map((c) => c.id)).toEqual([0, partnerOf(s, s.cards[0]!).id]);
  });

  it('leaves two cards about to trade places alone', () => {
    const s = createGame(configFromLevel(LEVELS.find((l) => l.swapEverySec)!, 5));
    start(s);
    const [a] = pairToShow(s)!;
    const other = s.cards.find((c) => c.pair !== a.pair)!;
    s.swap = { a: a.id, b: other.id, atMs: s.timeMs + 1000 };
    const next = pairToShow(s);
    if (next) expect([a.pair, other.pair]).not.toContain(next[0].pair);
  });
});

describe('where the rule says the partner lies', () => {
  it('always holds the partner, on every board with a rule', () => {
    let boards = 0;
    for (const level of LEVELS.filter((l) => l.board.lay && !l.swapEverySec)) for (const seed of [1, 2, 9]) {
      const s = createGame(configFromLevel(level, seed));
      start(s);
      for (const c of s.cards) {
        s.picked = [c.id];
        const among = whereByRule(s);
        expect(among.map((o) => o.id), level.id).toContain(partnerOf(s, c).id);
        expect(among.length).toBeLessThan(s.cards.length - 1);
      }
      boards++;
    }
    expect(boards).toBeGreaterThan(5);
  });
});
