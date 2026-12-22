import { describe, expect, it } from 'vitest';
import { makeBot } from './bot';
import { LEVELS } from './levels';
import { EMPTY_SAVE, loadoutOf, type Save } from './save';
import { adventureStars } from './scoring';
import { after, playStage, tiers } from './sim';

/**
 * The balance, played (D-200). Three players go through the whole journey, each from an empty save and with its own
 * raindrops: the sharp bot, which buys the best part it can after every stage; a careless one, which plays with the
 * rocket it had two stages ago; and a slow one, which decides once a second and misses its place by half a cloud.
 * The table is printed once: it is the economy's curve.
 */
describe('the journey, played from an empty save', () => {
  const sharp = makeBot();
  const middle = makeBot({ every: 20, wobble: 0.3 });
  const slow = makeBot({ every: 60, wobble: 0.6 });
  const rows: string[] = [];
  const replays: number[] = Array.from({ length: 12 }, () => 0);
  const sharpStars: number[] = [];
  const carelessStars: number[] = [];
  const slowStars: number[] = [];

  it('plays all 96 stages three ways', () => {
    let save: Save = EMPTY_SAVE;
    let slowSave: Save = EMPTY_SAVE;
    const before: Save[] = [];
    LEVELS.forEach((def, i) => {
      before.push(save);
      let s = playStage(def, loadoutOf(save), sharp);
      if (adventureStars(s) < 3 && i > 0) {
        // not three stars: an earlier stage once more for its raindrops, the hangar, and again
        replays[def.unit - 1]!++;
        save = after(save, i, playStage(LEVELS[i - 1]!, loadoutOf(save), sharp));
        s = playStage(def, loadoutOf(save), sharp);
      }
      sharpStars.push(adventureStars(s));
      const careless = playStage(def, loadoutOf(before[Math.max(0, i - 2)]!), middle);
      carelessStars.push(adventureStars(careless));
      const sl = playStage(def, loadoutOf(slowSave), slow);
      slowStars.push(adventureStars(sl));
      rows.push(`${def.id.padEnd(6)}| ${String(tiers(save)).padStart(2)} bub ${loadoutOf(save).bubbles} pow ${loadoutOf(save).power} | hp ${def.hp.toFixed(2)} pace ${def.pace.toFixed(2)} | ${adventureStars(s)}* ${String(s.score).padStart(5)}/${String(def.par).padEnd(5)} bumps ${s.bumps} ${String(Math.round(s.timeMs / 1000)).padStart(3)}s +${String(s.drops).padStart(3)} | careless ${adventureStars(careless)}* b${careless.bumps} | slow ${adventureStars(sl)}* b${sl.bumps} ${String(Math.round(sl.timeMs / 1000)).padStart(3)}s tiers ${tiers(slowSave)} | bank ${save.drops}`);
      save = after(save, i + 1, s);
      slowSave = after(slowSave, i + 1, sl);
    });
    console.log(`stage | parts' tiers, bubbles, power | the clouds | sharp bot: stars, score/par, bumps, time, raindrops | careless | slow | raindrops kept\n${rows.join('\n')}`);
    expect(rows).toHaveLength(96);
  }, 120_000);

  it('the sharp bot has three stars everywhere, with at most one replay a sky', () => {
    expect(sharpStars.filter((n) => n < 3)).toEqual([]);
    expect(Math.max(...replays)).toBeLessThanOrEqual(1);
  });

  it('a careless player still finishes every stage', () => {
    expect(carelessStars.filter((n) => n < 1)).toEqual([]);
  });

  it('a slow player finishes the first two skies, and nearly all the rest', () => {
    expect(slowStars.slice(0, 16).filter((n) => n < 1)).toEqual([]);
    expect(slowStars.filter((n) => n >= 1).length).toBeGreaterThanOrEqual(86);
  });
});
