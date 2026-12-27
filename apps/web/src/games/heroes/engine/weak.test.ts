import { describe, expect, it } from 'vitest';
import { configForEndless, configFromLevel } from './config';
import { bestTeam, createGame, ready, setAuto, tick } from './game';
import { LEVELS } from './levels';
import { EMPTY_SAVE, applyRewards, gentle, teamOf, type Save } from './save';

/** A stage played by a child who only presses „Cea mai buna echipa” and lets the specials release themselves. */
function plays(save: Save, stage: number): boolean {
  const def = LEVELS[stage - 1]!;
  const s = createGame(configFromLevel(def, teamOf(save), 11 + save.lostN, gentle(save, stage)));
  bestTeam(s);
  setAuto(s, true);
  ready(s);
  for (let i = 0; i < 60 * 600 && s.status === 'playing'; i++) tick(s);
  return s.status === 'won';
}

describe('a team that was left weak', () => {
  // (the three friends of the first day, who never got a level, a star or a hat)
  it.each([[8], [24], [48], [72]])('wins stage %i in the end, however weak it is', (stage) => {
    let save: Save = { ...EMPTY_SAVE };
    let tries = 0;
    while (tries < 14 && !plays(save, stage)) { tries++; save = applyRewards(save, { stage, won: false, stars: 0 }).save; }
    expect(tries).toBeLessThanOrEqual(10);
  });

  it('finds the endless tower as it is, however often a stage was lost', () => {
    const lost: Save = { ...EMPTY_SAVE, lostAt: 24, lostN: 9 };
    expect(configForEndless('classic', 5, teamOf(lost))).toEqual(configForEndless('classic', 5, teamOf(EMPTY_SAVE)));
  });
});
