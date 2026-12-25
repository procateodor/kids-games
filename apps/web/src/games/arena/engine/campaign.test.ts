import { describe, expect, it } from 'vitest';
import { hashString } from '../../kit/rng';
import { GEAR, HATS, power } from './data';
import { LEVELS } from './levels';
import { EMPTY_SAVE, applyRewards, levelOfSave, whyNotBuy, type Save } from './save';
import { whyNotHat } from './shop';
import { adventureStars } from './scoring';
import { after, carelessPicker, patientPicker, playMatch as playOne, powerOf } from './sim';

/**
 * The balance, played (D-199). Two players go down the whole road, each from an empty save and with its own coins.
 * The sharp one is the bot: it places its points by the camp's suggestion and buys the best gear it can pay for after
 * every match; a match that does not give three stars at once is tried again (other dice), and at most once a league
 * an earlier match is played again for its coins. The careless one never reads a chance, never braces, rests only
 * when it has no breath for anything, and wears what the sharp one had two matches ago; a lost match is tried again
 * with the crowd's support, as the game gives it. The table is printed once: it is the economy's curve.
 */
describe('the road, played from an empty save', () => {
  const rows: string[] = [];
  /** Every match played here, by either player, is checked against its length; those the referee called are counted. */
  const tooLong: string[] = [];
  let played = 0;
  let called = 0;
  const playMatch: typeof playOne = (level, ...rest) => {
    const s = playOne(level, ...rest);
    played++;
    if (s.status === 'playing' || s.turns > s.cfg.limit || s.last.n > 2 * s.cfg.limit) tooLong.push(level.id);
    if (s.out?.cause === 'call') called++;
    return s;
  };
  const replays: number[] = Array.from({ length: 12 }, () => 0);
  const sharpStars: number[] = [];
  const sharpTries: number[] = [];
  const carelessStars: number[] = [];
  const carelessTries: number[] = [];
  /** The champion the sharp one brings to each match. */
  const saves: Save[] = [];

  it('plays all 96 matches two ways', () => {
    let save: Save = EMPTY_SAVE;
    const before: Save[] = [];
    LEVELS.forEach((level, i) => {
      before.push(save);
      saves.push(save);
      const seed = hashString(level.id);
      const attempt = () => {
        let best = playMatch(level, save, seed);
        let tries = 1;
        while (adventureStars(best) < 3 && tries < 3) {
          const s = playMatch(level, save, seed + tries * 7919);
          tries++;
          if (adventureStars(s) > adventureStars(best)) best = s;
        }
        return { best, tries };
      };
      let { best, tries } = attempt();
      if (adventureStars(best) < 3 && i > 0) {
        // not three stars: an earlier match once more for its coins and experience, the camp, and again
        replays[level.unit - 1]!++;
        const again = LEVELS[i - 1]!;
        save = after(save, again, playMatch(again, save, seed + 1));
        ({ best, tries } = attempt());
      }
      sharpStars.push(adventureStars(best));
      sharpTries.push(tries);
      // the careless child, in what the sharp one wore two matches ago
      let old = before[Math.max(0, i - 2)]!;
      let c = playMatch(level, old, seed + 13, carelessPicker(seed));
      let ct = 1;
      while (c.status !== 'won' && ct < 4) {
        old = applyRewards(old, { stage: level.stage, boss: level.boss, won: false, stars: 0 }).save;
        c = playMatch(level, old, seed + 13 + ct * 104729, carelessPicker(seed + ct));
        ct++;
      }
      carelessStars.push(adventureStars(c));
      carelessTries.push(ct);
      const me = best.side[0];
      rows.push(`${level.id.padEnd(6)}| lvl ${String(levelOfSave(save)).padStart(2)} power ${String(powerOf(save)).padStart(3)} | rival ${String(power(level.rival.stats)).padStart(3)} ${level.rival.personality.padEnd(7)} | ${adventureStars(best)}* in ${tries} ${String(best.turns).padStart(2)}/${level.par} turns bal ${String(Math.round((100 * me.balance) / me.maxBalance)).padStart(3)}% ${best.out?.cause ?? ''} | careless ${adventureStars(c)}* in ${ct}${c.out?.cause === 'call' ? ' call' : ''} | coins ${save.coins}`);
      save = after(save, level, best);
    });
    rows.push(`matches played: ${played}; ended by the referee's call: ${called}; longer than their length: ${tooLong.length}`);
    console.log(`match | the champion's level and stats in all | the rival's stats and manner | sharp bot: stars, tries, turns/par, balance left, how it ended | careless | coins kept\n${rows.join('\n')}`);
    expect(rows).toHaveLength(97);
  }, 120_000);

  it('the sharp bot has three stars everywhere, with at most one replay a league', () => {
    expect(sharpStars.filter((n) => n < 3)).toEqual([]);
    expect(Math.max(...replays)).toBeLessThanOrEqual(1);
  });

  it('no match of the road, sharp or careless, runs past its length', () => {
    expect(played).toBeGreaterThan(190);
    expect(tooLong).toEqual([]);
  });

  it('a careless child wins every match of the first two leagues, and nearly all the rest', () => {
    expect(carelessStars.slice(0, 16).filter((n) => n < 1)).toEqual([]);
    expect(carelessStars.filter((n) => n >= 1).length).toBeGreaterThanOrEqual(86);
  });

  it('the white flag is a plan that works: a child who reads the blue pips wins by it one time in five, more against the bold', () => {
    // (from the sixth match on, when the lesson about breath has been given and every move is open but the cheer)
    let n = 0; let won = 0; let flags = 0; let bold = 0; let boldFlags = 0; let stars = 0;
    LEVELS.slice(5).forEach((level, i) => {
      for (let k = 0; k < 6; k++) {
        const s = playOne(level, saves[i + 5]!, hashString(level.id) + 31 * k, patientPicker);
        const flag = s.status === 'won' && s.out?.cause === 'flag';
        n++; stars += adventureStars(s);
        if (s.status === 'won') won++;
        if (flag) flags++;
        if (level.rival.personality === 'bold') { bold++; if (flag) boldFlags++; }
      }
    });
    console.log(`the patient child: won ${won} of ${n}, by the flag ${flags}; against the bold ${boldFlags} of ${bold}; stars a match ${(stars / n).toFixed(2)}`);
    expect(won / n).toBeGreaterThan(0.9);
    expect(flags / n).toBeGreaterThan(0.17);
    expect(boldFlags / bold).toBeGreaterThan(0.28);
    expect(stars / n).toBeGreaterThan(2.5);
  });

  it.each([[4, 32], [9, 72]])('the champion of league %i, who curls up and gets its balance back, is beaten by a patient child in most first matches (D-234)', (_league, stage) => {
    let won = 0;
    for (let k = 0; k < 40; k++) if (playOne(LEVELS[stage - 1]!, saves[stage - 1]!, 4217 + 31 * k, patientPicker).status === 'won') won++;
    expect(won / 40).toBeGreaterThanOrEqual(0.8);
  });

  it('there is always something to save up for, from the second match to the last, and never a heap of coins with nothing to want', () => {
    for (const [i, save] of saves.entries()) {
      if (i < 2) continue;
      const wants = [...GEAR.filter((g) => whyNotBuy(save, g) === 'coins').map((g) => g.price), ...HATS.filter((h) => whyNotHat(save, h) === 'coins').map((h) => h.price)];
      expect(wants.length, `before match ${i + 1}, with ${save.coins} coins`).toBeGreaterThan(0);
    }
  });
});
