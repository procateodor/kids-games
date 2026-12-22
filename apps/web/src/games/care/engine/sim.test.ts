import { it } from 'vitest';
import { botMove } from './bot';
import { configFromLevel, perfectScore } from './config';
import { createGame, tick } from './game';
import { LEVELS } from './levels';
import { adventureStars } from './scoring';

it('sim', () => {
  for (const def of LEVELS) {
    const out: string[] = [];
    for (const seed of [undefined, 1, 2, 3]) {
      const cfg = configFromLevel(def, seed);
      const s = createGame(cfg);
      while (s.status === 'playing' && s.timeMs < 600_000) { botMove(s); tick(s); }
      out.push(`${adventureStars(s)}* ${s.score}/${cfg.par.score} (perfect ${perfectScore(cfg.friends, cfg.first, cfg.last)}) ${Math.round(s.timeMs / 1000)}s miss ${s.misses} pop ${s.popped} sun ${cfg.sunSec}`);
    }
    console.log(def.id, def.title.ro, '|', def.friends.length, 'fr |', out.join(' | '));
  }
});
