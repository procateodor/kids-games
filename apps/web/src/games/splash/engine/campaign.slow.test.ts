import { describe, expect, it } from 'vitest';
import { makeBot } from './bot';
import { LEVELS } from './levels';
import { EMPTY_SAVE, loadoutOf, type Save } from './save';
import { adventureStars } from './scoring';
import { after, playStage } from './sim';

/**
 * The path walked by players who are not sharp (D-198). A careless one looks four times a second, walks a little
 * off, and wears what it had two trails ago; a slow one looks once a second and walks well off its line. A trail lost
 * is tried again (what was gathered is kept and spent), up to three times.
 */
function walk(opts: { every: number; wobble: number }, lag: number): { won: boolean[]; first: boolean[]; stars: number[]; tries: number } {
  let save: Save = EMPTY_SAVE;
  const saves: Save[] = [save];
  const won: boolean[] = [];
  const first: boolean[] = [];
  const stars: number[] = [];
  let tries = 0;
  for (const def of LEVELS) {
    let s = playStage(def, loadoutOf(saves[Math.max(0, saves.length - 1 - lag)]!), makeBot(opts));
    first.push(s.status === 'won');
    for (let n = 1; s.status !== 'won' && n < 3; n++) {
      tries++;
      save = after(save, def.stage, s);
      s = playStage(def, loadoutOf(save), makeBot({ ...opts, every: opts.every + n }));
    }
    won.push(s.status === 'won');
    stars.push(adventureStars(s));
    save = after(save, def.stage, s);
    saves.push(save);
  }
  return { won, first, stars, tries };
}

describe('splash trail: the simulated path, players who are not sharp', () => {
  it('a careless player in old gear finishes every trail, nearly all at the first try', () => {
    const r = walk({ every: 15, wobble: 0.25 }, 2);
    expect(r.won.every(Boolean)).toBe(true);
    expect(r.first.filter(Boolean).length).toBeGreaterThanOrEqual(74);
    expect(r.stars.every((n) => n >= 1)).toBe(true);
  }, 120_000);

  it('a slow player finishes all of the first two places at the first try and nearly all of the rest', () => {
    const r = walk({ every: 60, wobble: 0.5 }, 0);
    expect(r.first.slice(0, 16).every(Boolean)).toBe(true);
    expect(r.stars.slice(0, 16).every((n) => n >= 1)).toBe(true);
    expect(r.won.filter(Boolean).length).toBeGreaterThanOrEqual(72);
    console.log(`slow player: ${r.won.filter(Boolean).length}/80 trails, ${r.first.filter(Boolean).length} at the first try, ${r.stars.reduce((a, b) => a + b, 0)} stars, ${r.tries} tries again`);
  }, 120_000);
});
