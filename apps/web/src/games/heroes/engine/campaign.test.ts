import { describe, expect, it } from 'vitest';
import { botMove, carelessMove } from './bot';
import { teamPower } from './data';
import { LEVELS } from './levels';
import { EMPTY_SAVE, buyLevel, ownedIds, teamOf, totalStars, type Save } from './save';
import { adventureStars } from './scoring';
import { after, playStage } from './sim';
import { applyRewards } from './save';

/**
 * The balance, played (D-197). Three players walk the whole road, each from an empty save and with what its own
 * stages gave: the sharp bot, which chooses the moment of every special and spends in the camp by the simulated
 * player's rule; a careless one, which presses „best team”, leaves the specials on auto and spends the same way; and
 * a thrifty one, careless too, which only ever buys team levels (no gear, no talents, no friendship). The table is
 * printed once: it is the economy's curve.
 */
describe('the road, played from an empty save', () => {
  const rows: string[] = [];
  const replays: number[] = Array.from({ length: 12 }, () => 0);
  const sharpStars: number[] = [];
  const carelessStars: number[] = [];
  const thriftyStars: number[] = [];
  const times: number[] = [];

  it('plays all 96 stages three ways', () => {
    let save: Save = EMPTY_SAVE;
    let care: Save = EMPTY_SAVE;
    let thrift: Save = EMPTY_SAVE;
    LEVELS.forEach((def, i) => {
      let s = playStage(def, save, botMove);
      if (adventureStars(s) < 3 && i > 0) {
        // not three stars: the stage before once more for its coins, the camp, and again
        replays[def.unit - 1]!++;
        save = after(save, i, playStage(LEVELS[i - 1]!, save, botMove));
        s = playStage(def, save, botMove);
      }
      sharpStars.push(adventureStars(s));
      times.push(s.timeMs / 1000);
      let c = playStage(def, care, carelessMove);
      if (c.status !== 'won' && i > 0) { care = after(care, i, playStage(LEVELS[i - 1]!, care, carelessMove)); care = after(care, i + 1, c); c = playStage(def, care, carelessMove); }
      carelessStars.push(adventureStars(c));
      const t = playStage(def, thrift, carelessMove);
      thriftyStars.push(adventureStars(t));
      const team = teamOf(save);
      rows.push(`${def.id.padEnd(6)}| L${String(save.level).padStart(2)} gear ${save.gear.join('')} heroes ${String(ownedIds(save).length).padStart(2)} stars ${String(totalStars(save)).padStart(3)} power ${String(teamPower(team)).padStart(4)}/${String(def.power).padEnd(4)} | ${adventureStars(s)}* ${String(Math.round(s.timeMs / 1000)).padStart(3)}s/${String(def.parSec).padEnd(3)} sat ${s.rested} +${String(def.coins).padStart(4)} | careless L${String(care.level).padStart(2)} ${adventureStars(c)}* ${String(Math.round(c.timeMs / 1000)).padStart(3)}s sat ${c.rested} | thrifty L${String(thrift.level).padStart(2)} ${adventureStars(t)}* ${String(Math.round(t.timeMs / 1000)).padStart(3)}s | coins kept ${String(save.coins).padStart(4)} sparkles ${save.sparks}`);
      save = after(save, i + 1, s);
      care = after(care, i + 1, c);
      // the thrifty one: what the stage gave, then team levels and nothing else
      thrift = applyRewards(thrift, { stage: i + 1, won: t.status === 'won', stars: adventureStars(t) }).save;
      for (let next = buyLevel(thrift); next; next = buyLevel(thrift)) thrift = next;
    });
    console.log(`stage | the sharp bot's team: level, gear tiers by role, heroes, stars, power/recommended | stars, time/par, heroes that sat down, first-win coins | careless | thrifty | kept\n${rows.join('\n')}`);
    expect(rows).toHaveLength(96);
  }, 120_000);

  it('the sharp bot has three stars everywhere, with at most one replay a land', () => {
    expect(sharpStars.filter((n) => n < 3)).toEqual([]);
    expect(Math.max(...replays)).toBeLessThanOrEqual(1);
  });

  it('a match is neither a blink nor a wait', () => {
    expect(Math.min(...times)).toBeGreaterThan(15);
    expect(Math.max(...times)).toBeLessThan(110);
    const mean = times.reduce((a, b) => a + b, 0) / times.length;
    expect(mean).toBeGreaterThan(30);
    expect(mean).toBeLessThan(70);
  });

  it('a careless player has a star on every stage of the first two lands, and on nearly all the rest', () => {
    expect(carelessStars.slice(0, 16).filter((n) => n < 1)).toEqual([]);
    expect(carelessStars.filter((n) => n >= 1).length).toBeGreaterThanOrEqual(92);
  });

  it('a thrifty careless player, who only buys team levels, still gets through the first two lands', () => {
    expect(thriftyStars.slice(0, 16).filter((n) => n < 1)).toEqual([]);
  });
});
