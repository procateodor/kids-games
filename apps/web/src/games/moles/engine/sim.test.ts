import { describe, it } from 'vitest';
import { SHARP, SMALL, botMove, type Skill } from './bot';
import { configFromLevel } from './config';
import { createGame, tick } from './game';
import { LEVELS } from './levels';
import { adventureStars } from './scoring';

const SLOWER: Skill = { react: 75, every: 70 };
const MID: Skill = { react: 30, every: 28 };
describe('sim', () => {
  it('robust', () => {
    for (const def of LEVELS) {
      let line = `${def.id} ${def.goal.kind}:${def.goal.n}`.padEnd(18);
      for (const [name, skill] of [['sharp', SHARP], ['mid', MID], ['small', SMALL], ['slower', SLOWER]] as const) {
        const own = createGame(configFromLevel(def));
        while (own.status === 'playing') { botMove(own, skill); tick(own); }
        let wins = 0; let minT = 999; let minC = 9; const stars = [0, 0, 0, 0];
        for (let seed = 1; seed <= 30; seed++) {
          const s = createGame(configFromLevel(def, seed * 7919));
          while (s.status === 'playing') { botMove(s, skill); tick(s); }
          if (s.status === 'won') wins++;
          stars[adventureStars(s)]!++;
          minT = Math.min(minT, s.tickled); minC = Math.min(minC, s.carrots);
        }
        line += ` | ${name}: ${own.status === 'won' ? 'W' : 'L-' + own.cause}*${adventureStars(own)} t=${own.tickled} c=${own.carrots} sc=${own.score} ; 30 seeds: wins ${wins} stars ${stars.join('/')} minT=${minT} minC=${minC}`;
      }
      console.log(line);
    }
  });
});
