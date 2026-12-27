import { describe, expect, it } from 'vitest';
import { configFromLevel } from './config';
import { createGame, dropOn, targetOf, tick, turn, turnsLeft } from './game';
import { showPiece } from './hint';
import { LEVELS } from './levels';

describe('the piece the hand shows', () => {
  it('done as shown, finishes every level with no wrong drop', () => {
    for (const level of LEVELS) {
      const s = createGame(configFromLevel(level));
      for (let i = 0; i < 4000 && s.status === 'playing'; i++) {
        tick(s);
        if (!showPiece(s)) continue;
        const p = s.pieces[s.hand]!;
        while (turnsLeft(s, p)) turn(s, p.id);
        expect(dropOn(s, p.id, targetOf(s, p)), level.id).toBe('right');
      }
      expect(s.status, level.id).toBe('won');
      expect(s.misses).toBe(0);
    }
  });

  it('is the one in hand, or the one that went wrong most', () => {
    const s = createGame(configFromLevel(LEVELS[2]!));
    while (s.phase !== 'play') tick(s);
    s.pieces[1]!.wrongs = 1;
    showPiece(s);
    expect(s.hand).toBe(1);
    s.held = 0;
    showPiece(s);
    expect(s.hand).toBe(0);
  });
});
