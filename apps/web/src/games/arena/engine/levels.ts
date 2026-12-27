import type { Text } from '../../kit/types';
import { PACE } from './game';
import { CALL_AFTER, animalGifts } from './data';
import { CHAMPIONS, CHAMPION_TIP, LEAGUES, LESSONS, OWN_TIP, nickname, twistTip } from './names';
import type { Corner, GameConfig, Look, MoveId, Personality, Stats, Twist } from './types';

/**
 * The road (D-199): twelve leagues of eight matches, the eighth against the league's champion. Nothing here is
 * written match by match: a league is a row of a table (its animals, its champion), a rival is made from its place on
 * the road (its animal, colours, personality and name from lists, its stats from the budget of its stage), and only
 * the first league's seven lessons have words of their own. From the second league on every match but a league's first
 * and its champion's has something different about it (`WAYS`): measured, 77 of the 84 had only another rival.
 */

export interface RivalDef {
  name: Text;
  look: Look;
  stats: Stats;
  personality: Personality;
  /** How often it follows its rules rather than doing something plain (0 to 1). */
  wit: number;
  /** Its signature move (a champion's), or -1. */
  sig: number;
}

export interface LevelDef {
  id: string;
  unit: number;
  index: number;
  boss: boolean;
  /** 1 to 96 along the road. */
  stage: number;
  title: Text;
  tip?: Text;
  rival: RivalDef;
  /** The moves the child has in this match (the first league opens them one lesson at a time). */
  moves: readonly MoveId[];
  /** What is different about the match, for both alike. */
  twists?: readonly Twist[];
  /** The own move is met from the first champion on: how many of its flowers are open from the start. */
  own?: number;
  /** The turns the third star allows. */
  par: number;
}

export const LEAGUE_COUNT = 12;
export const MATCHES = 8;

/** Each league's own animals (its seven rivals take them in turn), and its champion: animal, colours, hat, manner, and a friend of Poiana where it is one. */
const TABLE: readonly { animals: readonly number[]; champ: readonly [number, number, number, Personality, string?] }[] = [
  { animals: [9, 2, 10, 0], champ: [9, 1, 1, 'careful'] },
  { animals: [10, 9, 5, 6], champ: [10, 5, 2, 'tricky'] },
  { animals: [2, 9, 5, 4], champ: [2, 0, 0, 'showy', 'oac'] },
  { animals: [4, 6, 3, 7], champ: [4, 2, 3, 'careful'] },
  { animals: [8, 5, 1, 10], champ: [8, 3, 4, 'bold'] },
  { animals: [1, 11, 0, 3], champ: [1, 0, 0, 'bold', 'martinel'] },
  { animals: [6, 4, 10, 0], champ: [6, 4, 5, 'tricky'] },
  { animals: [5, 8, 2, 11], champ: [5, 1, 6, 'showy'] },
  { animals: [7, 11, 1, 3], champ: [7, 3, 7, 'careful'] },
  { animals: [7, 9, 6, 0], champ: [0, 0, 0, 'tricky', 'nori'] },
  { animals: [3, 7, 4, 10], champ: [3, 5, 8, 'tricky'] },
  { animals: [11, 1, 3, 5], champ: [11, 4, 9, 'bold'] },
];
/** The turns the third star allows, by the rival's manner: the careful and the tricky make a match longer. Most wins are within them, but not nearly all: a star nobody misses says nothing. */
const PAR: Record<Personality, number> = { careful: 17, bold: 10, tricky: 13, showy: 10 };
const MANNERS: readonly Personality[] = ['careful', 'bold', 'tricky', 'showy'];
/** How a manner spreads a rival's stats: strength, agility, skill, guard, stamina, charm. */
const SPREAD: Record<Personality, readonly number[]> = {
  careful: [0.8, 1, 1, 1.35, 1.2, 0.65],
  bold: [1.35, 0.85, 1, 0.95, 1.1, 0.75],
  tricky: [0.85, 1.3, 1.2, 0.85, 0.8, 1],
  showy: [1, 0.9, 1.1, 0.75, 0.85, 1.4],
};
/** A rival's stats as a share of what a champion who keeps up has by that stage: the first league is gentler, a champion is a match. */
const SHARE: readonly number[] = [0.78, 0.8, 0.82, 0.84, 0.86, 0.88, 0.9, 0.94];
const FIRST_SHARE: readonly number[] = [0.28, 0.34, 0.4, 0.46, 0.52, 0.58, 0.64, 0.72];
/**
 * The ninth league's champion has a little less (D-234): a careless child won a quarter of its first tries
 * against it, half against the champions beside it. By stage: u9-8 (still its league's strongest).
 */
const MILDER: Readonly<Record<number, number>> = { 72: 0.96 };
/** What a champion who keeps up has in all six stats at a stage. */
export const expectedPower = (stage: number): number => 26 + 2.4 * stage;

function statsFor(budget: number, manner: Personality, animal: number): Stats {
  const w = SPREAD[manner].slice();
  for (const i of animalGifts(animal)) w[i]! += 0.15;
  const sum = w.reduce((a, b) => a + b, 0);
  return w.map((x) => Math.max(1, Math.round((budget * x) / sum))) as unknown as Stats;
}

/** The moves the first league opens, lesson by lesson; from the champion on, all nine. */
const ALL: readonly MoveId[] = ['fwd', 'back', 'hop', 'tap', 'push', 'shove', 'brace', 'cheer', 'rest'];
const OPEN: readonly (readonly MoveId[])[] = [
  ['fwd', 'back', 'hop', 'push', 'rest'],
  ['fwd', 'back', 'hop', 'tap', 'push', 'rest'],
  ['fwd', 'back', 'hop', 'tap', 'push', 'shove', 'rest'],
  ['fwd', 'back', 'hop', 'tap', 'push', 'shove', 'rest'],
  ['fwd', 'back', 'hop', 'tap', 'push', 'shove', 'rest'],
  ['fwd', 'back', 'hop', 'tap', 'push', 'shove', 'brace', 'rest'],
  ALL,
];

/**
 * What is different about each league's second to seventh match, a word a match, a letter a twist: they come one by one
 * in the second and the third league, two together now and then, and after that no two matches near each other are alike.
 */
const SIGNS: Readonly<Record<string, Twist>> = { f: 'far', n: 'near', w: 'wet', l: 'loud', a: 'air', t: 'tired', s: 'spur' };
const WAYS: readonly string[] = [
  '',
  'f n l s fl ns',
  'w t a wf tl an',
  's wa f lt w ns',
  't fs l aw n tf',
  'fw s ta wl f as',
  'n lt fa s wt l',
  'wl a ns t fl w',
  'a tf w sn la nt',
  'fl w ts a nl wf',
  'l ta fs n ws al',
  'wa f ls tn a fw',
];
const twistsOf = (league: number, match: number): Twist[] => [...(WAYS[league - 1]!.split(' ')[match - 2] ?? '')].map((c) => SIGNS[c]!);

function build(): LevelDef[] {
  const out: LevelDef[] = [];
  for (let league = 1; league <= LEAGUE_COUNT; league++) {
    const row = TABLE[league - 1]!;
    for (let match = 1; match <= MATCHES; match++) {
      const stage = (league - 1) * MATCHES + match;
      const boss = match === MATCHES;
      const n = stage - league;
      const budget = expectedPower(stage) * (league === 1 ? FIRST_SHARE : SHARE)[match - 1]! * (MILDER[stage] ?? 1);
      const gearTier = Math.min(7, Math.floor((stage - 1) / 12));
      let rival: RivalDef;
      if (boss) {
        const [animal, palette, hat, manner, friend] = row.champ;
        rival = {
          name: CHAMPIONS[league - 1]!.name, personality: manner, wit: Math.min(0.97, 0.5 + 0.045 * league), sig: league - 1,
          stats: statsFor(budget, manner, animal),
          look: { animal, palette, pattern: league % 4, hat, gear: [gearTier, -1, gearTier, gearTier, gearTier, gearTier], ...(friend ? { friend } : {}) },
        };
      } else {
        const animal = row.animals[(match - 1) % row.animals.length]!;
        const manner = league === 1 ? MANNERS[match % 2]! : MANNERS[(n + league) % 4]!;
        rival = {
          name: nickname(n % 16, (7 * (n % 16) + Math.floor(n / 16)) % 16), personality: manner, wit: league === 1 ? 0.06 * match : Math.min(0.92, 0.3 + 0.055 * league), sig: -1,
          stats: statsFor(budget, manner, animal),
          look: { animal, palette: (n * 5 + league) % 6, pattern: n % 4, hat: 0, gear: [gearTier, (n % 3 === 0 ? -1 : gearTier - (n % 2)), stage > 6 ? gearTier : -1, stage > 3 ? gearTier : -1, stage > 9 ? gearTier : -1, -1] },
        };
      }
      const lesson = league === 1 && !boss ? LESSONS[match - 1] : undefined;
      const twists = twistsOf(league, match);
      out.push({
        id: `u${league}-${match}`, unit: league, index: match, boss, stage,
        title: lesson ? lesson.title : rival.name,
        ...(lesson ? { tip: lesson.tip } : league === 1 ? { tip: CHAMPION_TIP } : stage === MATCHES + 1 ? { tip: OWN_TIP } : twists.length ? { tip: twistTip(twists), twists } : {}),
        rival,
        moves: league === 1 && !boss ? OPEN[match - 1]! : ALL,
        // (two are open as it is met: the first nudge that lands shows what they are for)
        ...(stage >= MATCHES && { own: stage === MATCHES ? 2 : 0 }),
        par: PAR[rival.personality] + (boss ? 2 : 0),
      });
    }
  }
  return out;
}

export const LEVELS: readonly LevelDef[] = build();
export const UNITS: ReadonlyArray<{ unit: number; title: Text; about: Text }> = LEAGUES.map((l, i) => ({ unit: i + 1, title: l.title, about: l.about }));

const BY_ID = new Map(LEVELS.map((l) => [l.id, l] as const));
/** A match's length in turns each: twice the turns its third star allows and twenty more. Then the referee calls it. */
export const limitOf = (par: number): number => 2 * par + CALL_AFTER;
export const levelById = (id: string): LevelDef | undefined => BY_ID.get(id);

/** The run's configuration for a match: the level's rival, the child's champion as the camp has it, the crowd's support. */
export function configFromLevel(level: LevelDef, player: Corner, seed = 1, support = 0, pace: GameConfig['pace'] = PACE): GameConfig {
  return {
    mode: 'adventure', levelId: level.id, seed, stage: level.stage, league: level.unit, match: level.index, boss: level.boss,
    player, rival: { stats: level.rival.stats, look: level.rival.look, personality: level.rival.personality, wit: level.rival.wit, sig: level.rival.sig },
    moves: level.moves, ...(level.own !== undefined && { own: level.own }), ...(level.twists && { twists: level.twists }), par: level.par, limit: limitOf(level.par), support: Math.max(0, Math.min(3, support)), pace,
  };
}
