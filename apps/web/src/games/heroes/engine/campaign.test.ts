import { describe, expect, it } from 'vitest';
import { botMove, carelessMove } from './bot';
import { teamPower } from './data';
import { LEVELS } from './levels';
import { EMPTY_SAVE, buyLevel, ownedIds, teamOf, totalStars, type Save } from './save';
import { adventureStars, allUp, inTime } from './scoring';
import { after, playStage } from './sim';
import { applyRewards } from './save';
import type { GameState } from './types';

/**
 * The balance, played (D-197). Three players walk the whole road, each from an empty save and with what its own
 * stages gave: the sharp bot, which chooses the moment of every special (it catches the told moves) and spends in the
 * camp by the simulated player's rule; a careless one, which presses „best team”, leaves the specials on auto (which
 * never catches a moment) and spends the same way; and a thrifty one, careless too, which only ever buys team levels
 * (no gear, no talents, no friendship). The careless way is also played with the sharp bot's own team, stage by
 * stage: that is the plain measure of what the moments are worth. The tables are printed once.
 */
describe('the road, played from an empty save', () => {
  const rows: string[] = [];
  const replays: number[] = Array.from({ length: 12 }, () => 0);
  const sharp: GameState[] = [];
  /** The careless way with the sharp bot's team, and with its own. */
  const same: GameState[] = [];
  const careless: GameState[] = [];
  const carelessReplays: number[] = [];
  const thriftyStars: number[] = [];
  const tight = (i: number): boolean => !!LEVELS[i]!.boss || !!LEVELS[i]!.great;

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
      sharp.push(s);
      same.push(playStage(def, save, carelessMove));
      let c = playStage(def, care, carelessMove);
      let again = 0;
      // not won: once more (the save counts the tries, and the Grumps are a little gentler each time: nobody is ever stuck)
      while (c.status !== 'won' && again < 6) { again++; care = after(care, i + 1, c); c = playStage(def, care, carelessMove); }
      careless.push(c);
      carelessReplays.push(again);
      let t = playStage(def, thrift, carelessMove);
      // (the thrifty one tries a stage up to three times, and buys a level between tries when it can)
      for (let tries = 1; t.status !== 'won' && tries < 3; tries++) {
        thrift = applyRewards(thrift, { stage: i + 1, won: false, stars: 0 }).save;
        for (let next = buyLevel(thrift); next; next = buyLevel(thrift)) thrift = next;
        t = playStage(def, thrift, carelessMove);
      }
      thriftyStars.push(adventureStars(t));
      const team = teamOf(save);
      const told = (g: GameState): string => `${adventureStars(g)}* ${String(Math.round(g.timeMs / 1000)).padStart(3)}s sat ${g.rested}`;
      rows.push(`${def.id.padEnd(6)}${tight(i) ? '!' : ' '}| L${String(save.level).padStart(2)} gear ${save.gear.join('')} heroes ${String(ownedIds(save).length).padStart(2)} stars ${String(totalStars(save)).padStart(3)} power ${String(teamPower(team)).padStart(4)}/${String(def.power).padEnd(4)} | ${told(s)} par ${String(def.parSec).padEnd(3)} caught ${s.caught} +${String(def.coins).padStart(4)} | same team, careless ${told(same[i]!)} | careless L${String(care.level).padStart(2)} ${told(c)} | thrifty L${String(thrift.level).padStart(2)} ${adventureStars(t)}* ${String(Math.round(t.timeMs / 1000)).padStart(3)}s | coins kept ${String(save.coins).padStart(4)} sparkles ${save.sparks}`);
      save = after(save, i + 1, s);
      care = after(care, i + 1, c);
      // the thrifty one: what the stage gave, then team levels and nothing else
      thrift = applyRewards(thrift, { stage: i + 1, won: t.status === 'won', stars: adventureStars(t) }).save;
      for (let next = buyLevel(thrift); next; next = buyLevel(thrift)) thrift = next;
    });
    // sharp against careless, land by land: stars of 24 and the mean time of a stage; then the same on the stages that ask for the moments
    const sum = (list: number[]): number => list.reduce((x, y) => x + y, 0);
    const of = (list: GameState[], u: number, pick: (i: number) => boolean = () => true): GameState[] => list.filter((_, i) => Math.floor(i / 8) === u && pick(i));
    const stars = (list: GameState[]): string => `${String(sum(list.map(adventureStars))).padStart(2)}/${String(list.length * 3).padEnd(2)}`;
    const mean = (list: GameState[]): string => `${String(Math.round(sum(list.map((g) => g.timeMs / 1000)) / Math.max(1, list.length))).padStart(3)}s`;
    const line = (u: number): string => `L${String(u + 1).padStart(2)}  | ${stars(of(sharp, u))} ${mean(of(sharp, u))} | ${stars(of(same, u))} ${mean(of(same, u))} | ${stars(of(careless, u))} ${mean(of(careless, u))} | ${stars(of(sharp, u, tight))} ${mean(of(sharp, u, tight))} | ${stars(of(same, u, tight))} ${mean(of(same, u, tight))} | ${adventureStars(sharp[u * 8 + 7]!)} ${adventureStars(same[u * 8 + 7]!)} ${adventureStars(careless[u * 8 + 7]!)} | ${String(sum(thriftyStars.slice(u * 8, u * 8 + 8))).padStart(2)}/24`;
    console.log(`land | sharp: stars, mean time | careless, same team | careless, own team | stages that ask for the moments: sharp | careless, same team | the boss's stars: sharp, careless same team, careless own | thrifty\n${Array.from({ length: 12 }, (_, u) => line(u)).join('\n')}`);
    console.log(`stage (! asks for the moments) | the sharp bot's team: level, gear tiers by role, heroes, stars, power/recommended | stars, time, heroes that sat down, par, moments caught, first-win coins | the careless way with that team | careless with its own | thrifty | kept\n${rows.join('\n')}`);
    expect(rows).toHaveLength(96);
  }, 180_000);

  it('the sharp bot has three stars everywhere, with at most one replay a land', () => {
    expect(sharp.map(adventureStars).filter((n) => n < 3)).toEqual([]);
    expect(Math.max(...replays)).toBeLessThanOrEqual(1);
  });

  it('a match is neither a blink nor a wait', () => {
    const times = sharp.map((s) => s.timeMs / 1000);
    expect(Math.min(...times)).toBeGreaterThan(15);
    expect(Math.max(...times)).toBeLessThan(110);
    const mean = times.reduce((a, b) => a + b, 0) / times.length;
    expect(mean).toBeGreaterThan(30);
    expect(mean).toBeLessThan(70);
  });

  it('the time of the third star is the careful player\'s and a margin: a fifth where the moments count, a half elsewhere', () => {
    sharp.forEach((s, i) => {
      const sec = s.timeMs / 1000;
      const par = LEVELS[i]!.parSec;
      expect(par - sec, LEVELS[i]!.id).toBeGreaterThanOrEqual(3);
      if (tight(i)) expect(par / sec, LEVELS[i]!.id).toBeLessThan(1.4);
      else expect(par / sec, LEVELS[i]!.id).toBeGreaterThan(1.3);
    });
  });

  it('the moments count: on a boss\'s stage and on a third of the others the careless way loses stars the sharp one keeps', () => {
    const asks = LEVELS.map((_, i) => i).filter(tight);
    // (twelve bosses and 26 of the 84 other stages)
    expect(asks).toHaveLength(38);
    expect(asks.filter((i) => !LEVELS[i]!.boss)).toHaveLength(26);
    // the sharp bot catches a moment on every one of them
    expect(asks.filter((i) => sharp[i]!.caught < 1)).toEqual([]);
    // auto never catches one
    expect(same.filter((s) => s.caught > 0)).toEqual([]);
    // with the very same team the careless way has fewer stars on four in five of them, and on every boss's stage after
    // the first (whose told move is half as big: it is where the moments are learnt)
    const fewer = asks.filter((i) => adventureStars(same[i]!) < 3);
    expect(fewer.length).toBeGreaterThanOrEqual(30);
    expect(asks.filter((i) => i > 8 && LEVELS[i]!.boss && adventureStars(same[i]!) === 3)).toEqual([]);
    // both the second star and the third are in play there
    expect(asks.filter((i) => same[i]!.status === 'won' && !allUp(same[i]!)).length).toBeGreaterThanOrEqual(15);
    expect(asks.filter((i) => same[i]!.status === 'won' && !inTime(same[i]!)).length).toBeGreaterThanOrEqual(20);
    // elsewhere the careless way does as well as before
    const rest = LEVELS.map((_, i) => i).filter((i) => !tight(i));
    expect(rest.filter((i) => adventureStars(same[i]!) === 3).length).toBeGreaterThanOrEqual(50);
  });

  it('a careless player has a star on every stage of the first two lands, and is never stuck', () => {
    expect(careless.slice(0, 16).map(adventureStars).filter((n) => n < 1)).toEqual([]);
    expect(carelessReplays.slice(0, 16).filter((n) => n > 0)).toEqual([]);
    // further on every stage is won, at the worst at the third try
    expect(careless.filter((s) => s.status !== 'won')).toEqual([]);
    expect(Math.max(...carelessReplays)).toBeLessThanOrEqual(2);
  });

  it('a thrifty careless player, who only buys team levels, still gets through the first two lands', () => {
    expect(thriftyStars.slice(0, 16).filter((n) => n < 1)).toEqual([]);
  });
});
