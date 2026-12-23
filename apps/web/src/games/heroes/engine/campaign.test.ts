import { describe, expect, it } from 'vitest';
import { botMove, carelessMove } from './bot';
import { teamPower } from './data';
import { ready } from './game';
import { LEVELS } from './levels';
import { EMPTY_SAVE, ownedIds, readSave, teamOf, totalStars, type Save } from './save';
import { adventureStars, allUp, inTime } from './scoring';
import { HABITS, after, playStage, spend, walk } from './sim';
import type { GameState, HeroId } from './types';

/**
 * The balance, played (D-197). Two players walk the whole road, each from an empty save and with what its own stages
 * gave: the sharp bot, which chooses the moment of every special (it catches the told moves) and spends in the camp by
 * the simulated player's rule; and a careless one, which presses „best team”, leaves the specials on auto (which never
 * catches a moment) and spends the same way. The careless way is also played with the sharp bot's own team, stage by
 * stage: that is the plain measure of what the moments are worth. The tables are printed once. Below, the road is
 * walked by plain habits of spending, and with every rival stronger than the game makes it.
 */
describe('the road, played from an empty save', () => {
  const rows: string[] = [];
  const replays: number[] = Array.from({ length: 12 }, () => 0);
  const sharp: GameState[] = [];
  /** The careless way with the sharp bot's team, and with its own. */
  const same: GameState[] = [];
  const careless: GameState[] = [];
  const carelessReplays: number[] = [];
  const tight = (i: number): boolean => !!LEVELS[i]!.boss || !!LEVELS[i]!.great;

  it('plays all 96 stages', () => {
    let save: Save = EMPTY_SAVE;
    let care: Save = EMPTY_SAVE;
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
      const team = teamOf(save);
      const told = (g: GameState): string => `${adventureStars(g)}* ${String(Math.round(g.timeMs / 1000)).padStart(3)}s sat ${g.rested}`;
      rows.push(`${def.id.padEnd(6)}${tight(i) ? '!' : ' '}| L${String(save.level).padStart(2)} gear ${save.gear.join('')} heroes ${String(ownedIds(save).length).padStart(2)} stars ${String(totalStars(save)).padStart(3)} power ${String(teamPower(team)).padStart(4)}/${String(def.power).padEnd(4)} | ${told(s)} par ${String(def.parSec).padEnd(3)} caught ${s.caught} +${String(def.coins).padStart(4)} | same team, careless ${told(same[i]!)} | careless L${String(care.level).padStart(2)} ${told(c)} | coins kept ${String(save.coins).padStart(4)} sparkles ${save.sparks}`);
      save = after(save, i + 1, s);
      care = after(care, i + 1, c);
    });
    // sharp against careless, land by land: stars of 24 and the mean time of a stage; then the same on the stages that ask for the moments
    const sum = (list: number[]): number => list.reduce((x, y) => x + y, 0);
    const of = (list: GameState[], u: number, pick: (i: number) => boolean = () => true): GameState[] => list.filter((_, i) => Math.floor(i / 8) === u && pick(i));
    const stars = (list: GameState[]): string => `${String(sum(list.map(adventureStars))).padStart(2)}/${String(list.length * 3).padEnd(2)}`;
    const mean = (list: GameState[]): string => `${String(Math.round(sum(list.map((g) => g.timeMs / 1000)) / Math.max(1, list.length))).padStart(3)}s`;
    const line = (u: number): string => `L${String(u + 1).padStart(2)}  | ${stars(of(sharp, u))} ${mean(of(sharp, u))} | ${stars(of(same, u))} ${mean(of(same, u))} | ${stars(of(careless, u))} ${mean(of(careless, u))} | ${stars(of(sharp, u, tight))} ${mean(of(sharp, u, tight))} | ${stars(of(same, u, tight))} ${mean(of(same, u, tight))} | ${adventureStars(sharp[u * 8 + 7]!)} ${adventureStars(same[u * 8 + 7]!)} ${adventureStars(careless[u * 8 + 7]!)}`;
    console.log(`land | sharp: stars, mean time | careless, same team | careless, own team | stages that ask for the moments: sharp | careless, same team | the boss's stars: sharp, careless same team, careless own\n${Array.from({ length: 12 }, (_, u) => line(u)).join('\n')}`);
    console.log(`stage (! asks for the moments) | the sharp bot's team: level, gear tiers by role, heroes, stars, power/recommended | stars, time, heroes that sat down, par, moments caught, first-win coins | the careless way with that team | careless with its own | kept\n${rows.join('\n')}`);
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
    // the careless way has three stars on none of them, not with the very same team either
    expect(asks.filter((i) => adventureStars(same[i]!) === 3).map((i) => LEVELS[i]!.id)).toEqual([]);
    expect(asks.filter((i) => adventureStars(careless[i]!) === 3).map((i) => LEVELS[i]!.id)).toEqual([]);
    // over the whole road that is worth fifty stars and more
    const sum = (list: GameState[]): number => list.reduce((n, g) => n + adventureStars(g), 0);
    expect(sum(sharp) - sum(same)).toBeGreaterThanOrEqual(50);
    expect(sum(sharp) - sum(careless)).toBeGreaterThanOrEqual(50);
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
});

const mean = (list: readonly number[]): number => list.reduce((a, b) => a + b, 0) / Math.max(1, list.length);

describe('no way of spending is a dead end', () => {
  // each habit is kept for all 96 stages by a careless player (auto, never a caught moment): the hardest way to keep it.
  // `most`: the tries the hardest stage may take; `usual`: the tries a stage takes on average
  it.each([
    ['only team levels', HABITS.levels, 4, 2.2],
    ['always the cheapest', HABITS.cheapest, 2, 1.1],
    ['only gear', HABITS.gear, 5, 2.6],
    ['only talents', HABITS.talents, 6, 3.4],
    ['never opens the camp', HABITS.nothing, 7, 4],
  ] as const)('%s', (name, camp, most, usual) => {
    const w = walk(LEVELS, EMPTY_SAVE, camp, carelessMove);
    console.log(`${name}: ${w.stars.reduce((a, b) => a + b, 0)} stars, level ${w.save.level}; tries a stage, land by land: ${Array.from({ length: 12 }, (_, u) => w.tries.slice(u * 8, u * 8 + 8).join('')).join(' ')}`);
    expect(w.tries).toHaveLength(96);
    expect(w.tries).not.toContain(0);
    expect(Math.max(...w.tries)).toBeLessThanOrEqual(most);
    expect(mean(w.tries)).toBeLessThan(usual);
    // the way on is by playing, and it shows in the stars: well short of the sharp player's 288
    expect(w.stars.reduce((a, b) => a + b, 0)).toBeLessThan(250);
  }, 60_000);

  it('the first five friends for ever', () => {
    const first: Partial<Record<HeroId, number>> = { tup: 2, martinel: 5, ilinca: 3, zuzu: 0, oac: 8 };
    const loyal = (save: Save): Save => {
      const lineup: (HeroId | '')[] = ['', '', '', '', '', '', '', '', ''];
      for (const [id, cell] of Object.entries(first) as Array<[HeroId, number]>) if (save.heroes[id]) lineup[cell] = id;
      return readSave({ ...spend(save), lineup });
    };
    const w = walk(LEVELS, EMPTY_SAVE, loyal, (s) => { if (s.stage === 'place') { s.auto = true; ready(s); } });
    expect(w.tries).toHaveLength(96);
    expect(Math.max(...w.tries)).toBeLessThanOrEqual(2);
    expect(w.tries).not.toContain(0);
  }, 60_000);
});

describe('the balance is not on a knife\'s edge', () => {
  it.each([1.1, 1.2])('with every Grump %s times as strong the road is still walked, by the sharp player and the careless one', (rivals) => {
    const s = walk(LEVELS, EMPTY_SAVE, spend, botMove, rivals);
    expect(s.tries).toHaveLength(96);
    expect(Math.max(...s.tries)).toBe(1);
    const c = walk(LEVELS, EMPTY_SAVE, spend, carelessMove, rivals);
    expect(c.tries).toHaveLength(96);
    expect(c.tries).not.toContain(0);
    expect(Math.max(...c.tries)).toBeLessThanOrEqual(3);
    // the thinking player keeps most of the stars, and stays well ahead
    const stars = (w: { stars: number[] }): number => w.stars.reduce((a, b) => a + b, 0);
    console.log(`rivals x${rivals}: sharp ${stars(s)} stars, careless ${stars(c)} stars, tries at most ${Math.max(...c.tries)}`);
    expect(stars(s)).toBeGreaterThanOrEqual(rivals > 1.1 ? 230 : 260);
    expect(stars(s) - stars(c)).toBeGreaterThanOrEqual(40);
  }, 60_000);
  it('a player who only buys team levels gets through even when every Grump is a tenth stronger', () => {
    const w = walk(LEVELS, EMPTY_SAVE, HABITS.levels, carelessMove, 1.1);
    expect(w.tries).toHaveLength(96);
    expect(w.tries).not.toContain(0);
    expect(Math.max(...w.tries)).toBeLessThanOrEqual(5);
  }, 60_000);
});
