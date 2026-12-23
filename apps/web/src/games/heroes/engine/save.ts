import { GEAR_PRICES, HERO_IDS, JOINS, MAX_LEVEL, MAX_STARS, MAX_TIER, POOL, ROLES, STARS_PER_CHOICE, STARTERS, STAR_BADGES, TALENT_COUNT, TALENT_PRICES, isHero, levelPrice, talentTier } from './data';
import { LEVELS, STAGES } from './levels';
import type { HeroId, TeamConfig } from './types';

/**
 * What Heroes of the Meadow remembers between stages (D-194, D-197): the coins and the sparkles, the team's one level,
 * who has joined with their stars of friendship and badges, the tier of each role's gear, the talents, who stood where
 * last time, and the best stars of each stage (so a first win's gift is given once). One small plain object, kept by
 * the play screen through the kit's `useGameSave`. Everything here is pure: a save in, a save out.
 */
export interface Save {
  v: 1;
  coins: number;
  /** Talent points: one for each star won for the first time. */
  sparks: number;
  level: number;
  /** Who has joined, each with their stars of friendship (1 to 5). */
  heroes: Partial<Record<HeroId, number>>;
  /** Badges kept for each hero, to raise their friendship with. */
  badges: Partial<Record<HeroId, number>>;
  /** The tier of each role's gear, in the roles' order. */
  gear: number[];
  /** The talents bought: a bit each. */
  talents: number;
  /** The grid as it was last played: nine cells. */
  lineup: (HeroId | '')[];
  /** The best stars of each stage, a digit each, in the road's order. */
  stars: string;
  /** The two switches of a match, as they were left. */
  auto: boolean;
  fast: boolean;
  /** The stage last tried and not won (0: none), and how many tries in a row: its Grumps are a little gentler each time. */
  lostAt: number;
  lostN: number;
}

export const EMPTY_SAVE: Save = {
  v: 1, coins: 0, sparks: 0, level: 1, heroes: { tup: 1, martinel: 1, ilinca: 1 }, badges: {}, gear: [0, 0, 0, 0, 0], talents: 0,
  lineup: ['', '', '', '', '', '', '', '', ''], stars: '', auto: false, fast: false, lostAt: 0, lostN: 0,
};

const whole = (n: unknown, lo: number, hi: number): number => (typeof n === 'number' && Number.isFinite(n) ? Math.max(lo, Math.min(hi, Math.floor(n))) : lo);
const obj = (v: unknown): Record<string, unknown> => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : {});

/** The best stars kept for a stage (from 1 along the road), and all the stars won. */
export const starsOf = (save: Pick<Save, 'stars'>, stage: number): number => Number(save.stars[stage - 1] ?? 0) || 0;
export const totalStars = (save: Pick<Save, 'stars'>): number => { let n = 0; for (const c of save.stars) n += Number(c) || 0; return n; };
/** The stages won so far. */
export const clearedCount = (save: Pick<Save, 'stars'>): number => { let n = 0; for (const c of save.stars) if (c > '0') n++; return n; };

export const owns = (save: Save, id: HeroId): boolean => (save.heroes[id] ?? 0) > 0;
export const ownedIds = (save: Save): HeroId[] => HERO_IDS.filter((id) => owns(save, id));
export const hasTalent = (save: Pick<Save, 'talents'>, i: number): boolean => (save.talents & (1 << i)) !== 0;

/** How many heroes the camp still owes a choice of: one for every twelve stars, while any of the seven is left. */
export function choicesDue(save: Save): number {
  const taken = POOL.filter((id) => owns(save, id)).length;
  return Math.max(0, Math.min(POOL.length, Math.floor(totalStars(save) / STARS_PER_CHOICE)) - taken);
}
/** The three (or fewer) heroes the next choice is among, shown openly: the first of the seven not yet chosen. */
export const offer = (save: Save): HeroId[] => POOL.filter((id) => !owns(save, id)).slice(0, 3);
/** The stars the next choice comes at (0: there is none left). */
export function nextChoiceAt(save: Save): number {
  const taken = POOL.filter((id) => owns(save, id)).length;
  return taken >= POOL.length ? 0 : (taken + 1) * STARS_PER_CHOICE;
}

/**
 * The road teaches the team too: with every eight stages won the first time (a land) the team is at least three levels
 * higher, whatever was bought. Whoever buys team levels is well past it and never notices; for whoever spends on gear
 * or talents alone, or on nothing, it keeps the road open. The camp makes the road quicker and wins its stars; it is
 * never the ticket to the next stage.
 */
export const ROAD_LEVELS = 3;
export const roadLevel = (cleared: number): number => 1 + ROAD_LEVELS * Math.floor(cleared / 8);

/** Whatever was kept (nothing, an old shape, a broken one) as a save that is whole: the only way in. It never throws. */
export function readSave(raw: unknown): Save {
  const r = obj(raw);
  const stars = typeof r.stars === 'string' ? r.stars.slice(0, STAGES).replace(/[^0-3]/g, '0') : '';
  const kept = obj(r.heroes);
  const keptBadges = obj(r.badges);
  const heroes: Save['heroes'] = {};
  const badges: Save['badges'] = {};
  for (const id of HERO_IDS) {
    const n = whole(kept[id], 0, MAX_STARS);
    if (n > 0) heroes[id] = n;
    const b = whole(keptBadges[id], 0, 99);
    if (b > 0) badges[id] = b;
  }
  // the first three are always there; whoever joins after a boss has joined once that boss is cheered up
  for (const id of STARTERS) heroes[id] ??= 1;
  JOINS.forEach((id, i) => { if (stars[i * 8 + 7]! > '0') heroes[id] ??= 1; else delete heroes[id]; });
  // of the seven chosen ones, no more than the stars have earned
  let may = Math.min(POOL.length, Math.floor(totalStars({ stars }) / STARS_PER_CHOICE));
  for (const id of POOL) { if (heroes[id] && may > 0) may--; else delete heroes[id]; }
  const gearIn = Array.isArray(r.gear) ? r.gear : [];
  const seen = new Set<string>();
  const lineIn = Array.isArray(r.lineup) ? r.lineup : [];
  const lineup = Array.from({ length: 9 }, (_, i): HeroId | '' => {
    const id: unknown = lineIn[i];
    if (!isHero(id) || !heroes[id] || seen.has(id) || seen.size >= 5) return '';
    seen.add(id);
    return id;
  });
  let talents = whole(r.talents, 0, (1 << TALENT_COUNT) - 1);
  // a talent stands on the one before it in its branch
  for (let i = 0; i < TALENT_COUNT; i++) if (talentTier(i) > 0 && !(talents & (1 << (i - 1)))) talents &= ~(1 << i);
  return {
    v: 1, coins: whole(r.coins, 0, 9_999_999), sparks: whole(r.sparks, 0, 999), level: Math.max(whole(r.level, 1, MAX_LEVEL), roadLevel(clearedCount({ stars }))), heroes, badges,
    gear: ROLES.map((_, i) => whole(gearIn[i], 0, MAX_TIER)), talents, lineup, stars, auto: r.auto === true, fast: r.fast === true,
    lostAt: whole(r.lostN, 0, 9) > 0 ? whole(r.lostAt, 0, STAGES) : 0, lostN: whole(r.lostAt, 0, STAGES) > 0 ? whole(r.lostN, 0, 9) : 0,
  };
}

/** The team as a run takes it: plain numbers. */
export function teamOf(save: Save): TeamConfig {
  return {
    level: save.level, gear: save.gear, talents: Array.from({ length: TALENT_COUNT }, (_, i) => hasTalent(save, i)),
    roster: ownedIds(save).map((id) => ({ id, stars: save.heroes[id] ?? 1 })), lineup: save.lineup,
  };
}

/**
 * Nobody is stuck (D-197): every try not won makes the Grumps of that stage gentler by a seventh or so the next time (the
 * sulk they have to be cheered out of and the sulks they give), five times at the most, until the stage is won.
 */
export const GENTLER = 0.15;
export const GENTLE_MOST = 5;
export const gentle = (save: Pick<Save, 'lostAt' | 'lostN'>, stage: number): number => (stage > 0 && save.lostAt === stage ? 1 - GENTLER * Math.min(GENTLE_MOST, save.lostN) : 1);

/** A finished run as the rewards see it: which stage (0: the Cloud Tower), whether it was won, its stars, and the floors climbed (the tower). */
export interface StageResult {
  stage: number; won: boolean; stars: number; floors?: number;
  /** Of a stage not won: how much of its Grumps' sulk was cheered away (0 to 1; all of it when not said). */
  share?: number;
}
/** What a run gave. */
export interface Rewards { coins: number; sparks: number; first: boolean; badges: number; badge: HeroId | ''; joined: HeroId | ''; choice: boolean; /** The level the road lifted the team to (0: it was there already). */ level: number }

/** A replay gives this share of a first win's coins; a stage not won, up to this much (by how far the team got: a try given up at once gives a coin), so every try brings the next team level nearer. */
export const REPLAY_SHARE = 0.5;
export const TRY_SHARE = 0.25;
/** The Cloud Tower's coins for the floors climbed: more the higher the team's level, never as much as the road gives. */
export const towerCoins = (floors: number, level: number): number => Math.round(floors * 6 * (1 + level / 8));

/**
 * The save after a run. A first win gives the stage's coins and its hero's badge, a first three stars one badge more,
 * every new star a sparkle; a land's boss brings its hero along. A replay and a stage not won give a share of the coins.
 */
export function applyRewards(save: Save, result: StageResult): { save: Save; won: Rewards } {
  const stage = whole(result.stage, 0, STAGES);
  const def = LEVELS[stage - 1];
  const won: Rewards = { coins: 0, sparks: 0, first: false, badges: 0, badge: '', joined: '', choice: false, level: 0 };
  let next: Save = save;
  if (!def) {
    won.coins = towerCoins(whole(result.floors, 0, 999), save.level);
  } else if (!result.won) {
    const share = typeof result.share === 'number' && Number.isFinite(result.share) ? Math.max(0, Math.min(1, result.share)) : 1;
    won.coins = Math.max(1, Math.round(def.coins * TRY_SHARE * share));
    next = { ...save, lostAt: stage, lostN: save.lostAt === stage ? Math.min(9, save.lostN + 1) : 1 };
  } else {
    const had = starsOf(save, stage);
    const got = Math.max(1, whole(result.stars, 0, 3));
    won.first = had === 0;
    won.coins = Math.round(def.coins * (won.first ? 1 : REPLAY_SHARE));
    won.sparks = Math.max(0, got - had);
    won.badges = (won.first ? 1 : 0) + (got === 3 && had < 3 ? 1 : 0);
    if (won.badges) won.badge = def.badge;
    const list = save.stars.padEnd(STAGES, '0').split('');
    list[stage - 1] = String(Math.max(had, got));
    const heroes = { ...save.heroes };
    if (won.first && def.joins && !heroes[def.joins]) { heroes[def.joins] = 1; won.joined = def.joins; }
    const badges = won.badges ? { ...save.badges, [def.badge]: Math.min(99, (save.badges[def.badge] ?? 0) + won.badges) } : save.badges;
    next = { ...save, stars: list.join('').replace(/0+$/, ''), heroes, badges, ...(save.lostAt === stage ? { lostAt: 0, lostN: 0 } : {}) };
    const road = roadLevel(clearedCount(next));
    if (road > next.level) { next.level = road; won.level = road; }
    won.choice = choicesDue(next) > choicesDue(save);
  }
  next = { ...next, coins: Math.min(9_999_999, next.coins + won.coins), sparks: Math.min(999, next.sparks + won.sparks) };
  return { save: next, won };
}

/* ---------------- the camp's shop ---------------- */

/** What the next team level costs (null: the team is at the top). */
export const nextLevelPrice = (save: Save): number | null => (save.level >= MAX_LEVEL ? null : levelPrice(save.level));
export function buyLevel(save: Save): Save | null {
  const price = nextLevelPrice(save);
  return price === null || save.coins < price ? null : { ...save, coins: save.coins - price, level: save.level + 1 };
}

/** What the next tier of a role's gear costs (null: it has them all). */
export const gearPrice = (save: Save, slot: number): number | null => ((save.gear[slot] ?? MAX_TIER) >= MAX_TIER ? null : GEAR_PRICES[save.gear[slot]!]!);
export function buyGear(save: Save, slot: number): Save | null {
  const price = gearPrice(save, slot);
  if (price === null || save.coins < price) return null;
  const gear = [...save.gear];
  gear[slot]!++;
  return { ...save, coins: save.coins - price, gear };
}

/** Whether a talent can be bought now: not bought yet, the one before it in its branch bought, enough sparkles. */
export const talentOpen = (save: Save, i: number): boolean => !hasTalent(save, i) && (talentTier(i) === 0 || hasTalent(save, i - 1));
export function buyTalent(save: Save, i: number): Save | null {
  const price = TALENT_PRICES[talentTier(i)]!;
  if (i < 0 || i >= TALENT_COUNT || !talentOpen(save, i) || save.sparks < price) return null;
  return { ...save, sparks: save.sparks - price, talents: save.talents | (1 << i) };
}

/** The badges a hero's next star of friendship asks (null: five stars already, or not joined). */
export const starPrice = (save: Save, id: HeroId): number | null => { const n = save.heroes[id] ?? 0; return n < 1 || n >= MAX_STARS ? null : STAR_BADGES[n - 1]!; };
export function raiseStar(save: Save, id: HeroId): Save | null {
  const price = starPrice(save, id);
  if (price === null || (save.badges[id] ?? 0) < price) return null;
  return { ...save, heroes: { ...save.heroes, [id]: (save.heroes[id] ?? 1) + 1 }, badges: { ...save.badges, [id]: (save.badges[id] ?? 0) - price } };
}

/** Takes one of the heroes on offer, when a choice is due. */
export function chooseHero(save: Save, id: HeroId): Save | null {
  if (choicesDue(save) < 1 || !offer(save).includes(id)) return null;
  return { ...save, heroes: { ...save.heroes, [id]: 1 } };
}

/** The grid as the child left it (only heroes who have joined, each once, five at most). */
export function keepLineup(save: Save, grid: readonly (HeroId | '')[]): Save {
  return readSave({ ...save, lineup: [...grid] });
}
