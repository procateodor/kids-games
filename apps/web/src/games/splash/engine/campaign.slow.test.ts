import { describe, expect, it } from 'vitest';
import { makeBot } from './bot';
import { LEVELS } from './levels';
import { EMPTY_SAVE, helpFor, loadoutOf, type Save } from './save';
import { adventureStars } from './scoring';
import { after, playStage } from './sim';

/**
 * The path walked by players who are not sharp (D-198). A careless one looks four times a second, walks a little
 * off, and wears what it had two trails ago; a slow one looks once a second and walks well off its line. A trail lost
 * is tried again (what was gathered is kept and spent, and the trail begins gentler), up to three times.
 */
interface Sample { id: string; place: number; won: boolean }
function walk(opts: { every: number; wobble: number }, lag: number): { won: boolean[]; first: boolean[]; stars: number[]; tries: number; wide: Sample[]; low: Sample[] } {
  let save: Save = EMPTY_SAVE;
  const saves: Save[] = [save];
  const won: boolean[] = [];
  const first: boolean[] = [];
  const stars: number[] = [];
  const wide: Sample[] = [];
  const low: Sample[] = [];
  let tries = 0;
  for (const def of LEVELS) {
    const worn = loadoutOf(saves[Math.max(0, saves.length - 1 - lag)]!);
    // a sample of the path with its rooms on their side (a wide screen) and long and low (a phone held
    // sideways): each place's first trail, the two that bring a new Mudling and its last, with what the player wears at that point
    if (def.index === 1 || def.index === 2 || def.index === 5 || def.index === 8) {
      wide.push({ id: def.id, place: def.unit, won: playStage(def, worn, makeBot(opts), true).status === 'won' });
      low.push({ id: def.id, place: def.unit, won: playStage(def, worn, makeBot(opts), 'low').status === 'won' });
    }
    let s = playStage(def, worn, makeBot(opts));
    first.push(s.status === 'won');
    for (let n = 1; s.status !== 'won' && n < 3; n++) {
      tries++;
      save = after(save, def.stage, s);
      s = playStage(def, loadoutOf(save), makeBot({ ...opts, every: opts.every + n }), false, helpFor(save, def.stage));
    }
    won.push(s.status === 'won');
    stars.push(adventureStars(s));
    save = after(save, def.stage, s);
    saves.push(save);
  }
  return { won, first, stars, tries, wide, low };
}

describe('splash trail: the simulated path, players who are not sharp', () => {
  it('a careless player in old gear finishes every trail, nearly all at the first try', () => {
    const r = walk({ every: 15, wobble: 0.25 }, 2);
    expect(r.won.every(Boolean)).toBe(true);
    expect(r.first.filter(Boolean).length).toBeGreaterThanOrEqual(74);
    expect(r.stars.every((n) => n >= 1)).toBe(true);
    // on a wide screen, at the first try: every place's last trail among the forty of the sample, nearly all in all
    expect(r.wide).toHaveLength(40);
    expect(r.wide.filter((t) => t.won).length).toBeGreaterThanOrEqual(37);
    expect(r.low.filter((t) => t.won).length).toBeGreaterThanOrEqual(37);
    console.log(`careless player: ${r.first.filter(Boolean).length}/80 at the first try upright; rooms on their side: ${r.wide.filter((t) => t.won).length}/40, low: ${r.low.filter((t) => t.won).length}/40 of the sample, not won: ${r.wide.filter((t) => !t.won).map((t) => t.id).join(' ') || 'none'}`);
  }, 120_000);

  it('a slow player finishes all of the first two places at the first try and nearly all of the rest', () => {
    const r = walk({ every: 60, wobble: 0.5 }, 0);
    expect(r.first.slice(0, 16).every(Boolean)).toBe(true);
    expect(r.stars.slice(0, 16).every((n) => n >= 1)).toBe(true);
    expect(r.won.filter(Boolean).length).toBeGreaterThanOrEqual(72);
    // the same on a wide screen: all of the first two places' sample, and most of the rest
    expect(r.wide.filter((t) => t.place <= 2).every((t) => t.won)).toBe(true);
    expect(r.wide.filter((t) => t.won).length).toBeGreaterThanOrEqual(36);
    expect(r.low.filter((t) => t.place <= 2).every((t) => t.won)).toBe(true);
    expect(r.low.filter((t) => t.won).length).toBeGreaterThanOrEqual(36);
    console.log(`slow player, rooms on their side: ${r.wide.filter((t) => t.won).length}/40, low: ${r.low.filter((t) => t.won).length}/40 of the sample at the first try, not won: ${r.wide.filter((t) => !t.won).map((t) => t.id).join(' ') || 'none'}`);
    console.log(`slow player: ${r.won.filter(Boolean).length}/80 trails, ${r.first.filter(Boolean).length} at the first try, ${r.stars.reduce((a, b) => a + b, 0)} stars, ${r.tries} tries again`);
  }, 120_000);
});
