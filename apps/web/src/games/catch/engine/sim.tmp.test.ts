import { it } from 'vitest';
import { botMove } from './bot';
import { configForEndless, configFromLevel, expectedFruit } from './config';
import { createGame, tick, mistakes } from './game';
import { LEVELS } from './levels';
import { adventureStars } from './scoring';

it('sim', () => {
  for (const l of LEVELS) {
    const s = createGame(configFromLevel(l));
    while (s.status === 'playing' && s.timeMs < 600000) { botMove(s); tick(s); }
    console.log(l.id, s.status, 'stars', adventureStars(s), 'score', s.score, 'par', s.cfg.par.score, 'caught', s.caught, 'exp', expectedFruit(l), 'missed', s.missed, 'rotten', s.rotten, 'gold', s.goldens, 'pw', s.powerUpsUsed, 't', Math.round(s.timeMs / 1000), 'combo', s.maxCombo);
  }
  for (const d of ['calm', 'classic', 'turbo'] as const) for (const seed of [1, 2, 3, 4, 5]) {
    const s = createGame(configForEndless(d, seed));
    while (s.status === 'playing' && s.timeMs < 300000) { botMove(s); tick(s); }
    console.log(d, seed, s.status, 'score', s.score, 'wave', s.wave, 'caught', s.caught, 'missed', s.missed, 'rotten', s.rotten, 'slips', s.slips, 't', Math.round(s.timeMs / 1000), mistakes(s));
  }
});
