import { describe, expect, it } from 'vitest';
import { mulberry } from '../../kit/testChild';
import { botMove } from './bot';
import { configFromLevel } from './config';
import { createGame, dropInto, heldThing, hover, rightBin, tick } from './game';
import { LEVELS } from './levels';
import { rulesKept } from './scoring';
import { DOMAIN } from './types';

describe('the third star of a long level', () => {
  it.each(LEVELS.filter((l) => l.unit > 3).map((l) => [l.id, l] as const))('%s: a child who puts one thing in ten into the wrong container has it now and then', (_id, def) => {
    let stars = 0;
    for (let k = 0; k < 40; k++) {
      const r = mulberry(k * 53 + 11);
      const s = createGame(configFromLevel(def, k * 7919 + 3));
      while (s.status === 'playing' && s.timeMs < 1_200_000) {
        const held = s.phase === 'play' && s.step % 15 === 0 ? heldThing(s) : null;
        if (held && r() < 0.05) {
          // (a turn of the hand is two moves, so one in twenty of them is one thing in ten)
          const wrong = (rightBin(s, held) + 1) % s.bins.length;
          hover(s, wrong);
          dropInto(s, wrong);
        } else botMove(s);
        tick(s);
      }
      if (rulesKept(s)[1]) stars++;
    }
    expect(stars / 40).toBeGreaterThanOrEqual(0.25);
  });
});

describe('„Etichete noi!”', () => {
  it('is said only of labels that differ, and colours, shapes and kinds of the round before come back only when there are no others', () => {
    let alike = 0;
    let rounds = 0;
    for (const def of LEVELS) {
      for (let seed = 1; seed <= 12; seed++) {
        const s = createGame(configFromLevel(def, seed * 101));
        let was = s.bins.map((b) => b.rule);
        while (s.status === 'playing' && s.timeMs < 1_200_000) {
          botMove(s);
          for (const e of tick(s)) {
            if (e.type !== 'signs') continue;
            const now = s.bins.map((b) => b.rule);
            const set = (rules: typeof was) => rules.map((r) => JSON.stringify(r)).sort();
            const at = `${def.id}, seed ${seed * 101}, round ${e.round}`;
            expect(e.fresh, at).toBe(set(now).join() !== set(was).join());
            rounds++;
            const round = def.rounds[e.round]!;
            if (!e.fresh) {
              // the same again: nothing is left to choose (sizes, containers that only count, labels the level itself sets)
              alike++;
              expect(round.by.every((a) => a === 'size') || !!round.fixed || !!round.same, at).toBe(true);
            } else if (round.by.length === 1 && round.by[0] !== 'size' && !round.fixed && !round.same) {
              const a = round.by[0]!;
              const [before, after] = [was, now].map((rules) => new Set(rules.map((r) => r[a]).filter((v) => v >= 0)));
              const back = [...after!].filter((v) => before!.has(v)).length;
              expect(back, at).toBeLessThanOrEqual(Math.max(0, after!.size - (DOMAIN[a] - before!.size)));
            }
            was = now;
          }
        }
      }
    }
    expect(rounds).toBeGreaterThan(500);
    expect(alike).toBeLessThan(rounds / 4);
  });
});
