import { GAMES, type GameMeta } from '@/games/registry';
import { ACHIEVEMENTS, MATERIALS, gameRecord, tierOf, type AchievementDef, type AchievementId, type GamificationData, type Material } from '@/platform/gamification';

/**
 * The medals (D-271): one for each game, which grows along its path, and one for each kind of feat across the games. What
 * a medal is made of is read from the record each time, never kept: only the day a step was won is (store.ts).
 */
export interface MedalView {
  /** The game's id, or the feat's. No feat is named like a game (steps.test.ts). */
  id: string;
  game?: GameMeta;
  feat?: AchievementId;
  /** What it is made of now; null before its first step. */
  made: Material | null;
  /** How many of its steps are won, and what they are all made of, in order. */
  step: number;
  steps: readonly Material[];
  /** What the next step asks for: so many of so many, in levels or stars for a game. Null when the medal is whole (or no longer asked for). */
  next: Next | null;
}
export interface Next { made: Material; have: number; of: number; count: 'play' | 'levels' | 'stars' | 'feat' }

/** Levels to a unit in every game (the album counts by it too; steps.test.ts holds the two together). */
export const UNIT = 8;

/**
 * How many levels bring each step of a game's medal: the first win (or a run without end) makes it a leaf, the first unit
 * wood, half of the path silver, all of it gold; every star of it makes it crystal. Whole units, so it changes as a unit's
 * last level is won.
 */
export const levelSteps = (levels: number): readonly [number, number, number, number] =>
  [1, UNIT, Math.ceil(levels / UNIT / 2) * UNIT, levels];

/** What each step of a game's medal asks for. */
export const askOf = (game: GameMeta, made: Material): Pick<Next, 'of' | 'count'> => {
  const at = MATERIALS.indexOf(made);
  return at === 4 ? { of: game.levelCount * 3, count: 'stars' } : { of: levelSteps(game.levelCount)[at]!, count: at ? 'levels' : 'play' };
};

export function gameMedal(d: GamificationData, game: GameMeta): MedalView {
  const record = gameRecord(d, game.id);
  let done = 0;
  let stars = 0;
  for (const l of Object.values(record.levels)) if (l.completed) { done += 1; stars += l.stars; }
  let step = levelSteps(game.levelCount).filter((n) => done >= n).length;
  if (step === 0 && Object.values(record.endlessBest).some((n) => n > 0)) step = 1;
  if (step === 4 && stars >= game.levelCount * 3) step = 5;
  const made = MATERIALS[step];
  const ask = made && askOf(game, made);
  return { id: game.id, game, made: MATERIALS[step - 1] ?? null, step, steps: MATERIALS, next: ask ? { made: made!, have: ask.count === 'stars' ? stars : done, ...ask } : null };
}

/** The rank below which a feat's medal never stands, for a child who had it before there were medals (store.ts). */
export type Floor = Readonly<Partial<Record<string, Material>>>;

export const featSteps = (def: AchievementDef): Material[] => def.made.filter((m, i) => i === 0 || m !== def.made[i - 1]);
/** What a step of a feat asks for: the first threshold that brings its material. */
export const featAsks = (def: AchievementDef, made: Material): number => def.tiers[def.made.indexOf(made)]!;

export function featMedal(d: GamificationData, def: AchievementDef, floor: Floor = {}): MedalView {
  const value = def.value(d);
  const kept = d.achievements[def.id] ?? 0;
  const tier = def.old ? Math.min(kept, def.tiers.length) : Math.max(kept, tierOf(def, value));
  const steps = featSteps(def);
  const step = Math.max(steps.indexOf(def.made[Math.min(tier, def.tiers.length) - 1]!), steps.indexOf(floor[def.id]!)) + 1;
  const goal = def.old ? undefined : steps[step];
  return { id: def.id, feat: def.id, made: steps[step - 1] ?? null, step, steps, next: goal ? { made: goal, have: value, of: featAsks(def, goal), count: 'feat' } : null };
}

/** The badges there were before the medals, after the first (silver, gold, legendary), as what must not look smaller now. */
const BEFORE: readonly Material[] = ['silver', 'gold', 'crystal'];
/**
 * The floor of a record from before there were medals: a badge that was silver, gold or legendary is silver, gold or
 * crystal from the first day, even where the medal now asks for more; its next step is the first one over it.
 */
export function floorOf(d: GamificationData): Record<string, Material> {
  const floor: Record<string, Material> = {};
  for (const def of ACHIEVEMENTS) {
    const tier = Math.max(d.achievements[def.id] ?? 0, tierOf(def, def.value(d)));
    if (!tier) continue;
    const was = tier === 1 ? def.made[0]! : BEFORE[Math.min(tier - 2, BEFORE.length - 1)]!;
    if (MATERIALS.indexOf(featMedal(d, def).made!) < MATERIALS.indexOf(was)) floor[def.id] = was;
  }
  return floor;
}

/** The medals of the games, in the games' own order: a medal's place on the shelf never changes. */
export const gameMedals = (d: GamificationData): MedalView[] => GAMES.map((g) => gameMedal(d, g));
/** Those of the feats; one no longer asked for only for who has won it. */
export const featMedals = (d: GamificationData, floor?: Floor): MedalView[] => ACHIEVEMENTS.map((a) => featMedal(d, a, floor)).filter((m) => m.next || m.step > 0);
export const allMedals = (d: GamificationData, floor?: Floor): MedalView[] => [...gameMedals(d), ...featMedals(d, floor)];

/** How far along its next step a medal is, 0 to 1. */
export const share = (n: Next): number => Math.max(0, Math.min(1, n.have / n.of));

/** The most precious first; of one material, those of the games first, in their own order. */
export const byWorth = (a: MedalView, b: MedalView): number => MATERIALS.indexOf(b.made!) - MATERIALS.indexOf(a.made!);

/** What a run (or anything else) has brought: the medals that stand higher than `told` says, the most precious first. */
export const grown = (medals: readonly MedalView[], told: Readonly<Record<string, number>>): MedalView[] => medals.filter((m) => m.step > (told[m.id] ?? 0)).sort(byWorth);
export const stepsOf = (medals: readonly MedalView[]): Record<string, number> => Object.fromEntries(medals.filter((m) => m.step).map((m) => [m.id, m.step]));

/**
 * The medal nearest to its next step: the one that asks for the least more, counted as a share of what it asks. A medal
 * begun comes before one never touched, and the days in a row are never the thing to do next. Of equals, the game played last.
 */
export function nearest(medals: readonly MedalView[], played: Readonly<Record<string, number>> = {}): MedalView | null {
  const open = medals.filter((m) => m.next && m.feat !== 'streak');
  const worth = (m: MedalView) => share(m.next!) + (m.step ? 0 : -1);
  return open.reduce<MedalView | null>((a, m) => (!a || worth(m) > worth(a) || (worth(m) === worth(a) && (played[m.id] ?? 0) > (played[a.id] ?? 0)) ? m : a), null);
}
