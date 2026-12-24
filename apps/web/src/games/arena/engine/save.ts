import {
  ANIMAL_IDS, CHARM_SHARE, GEAR, GEAR_COUNT, HATS, MAX_SUPPORT, PALETTES, PATTERNS, POINTS_PER_LEVEL, REPLAY_PRIZE, REPLAY_XP, SLOT_IDS, STAR_SHARE, TIERS,
  animalStats, levelOf, stagePrize, stageXp, withGear, type GearItem, type HatItem,
} from './data';
import { NICKS } from './names';
import { CHA, type Corner, type Stats } from './types';

/**
 * What the Tournament remembers between matches (D-194, D-199): the champion the child made (its animal, colours,
 * pattern and the two halves of its nickname, all chosen from lists), its experience and coins, the points placed in
 * its six stats, the gear it owns and wears, how far along the road it is with each match's stars, and the crowd's
 * support for a match it has lost. One small plain object; the play screen keeps it through the kit's `useGameSave`.
 * Everything here is pure: a save in, a save out.
 */
export interface Save {
  v: 1;
  /** The champion was made (the maker opens before the first match until then). */
  made: boolean;
  animal: number;
  palette: number;
  pattern: number;
  nick: [number, number];
  xp: number;
  coins: number;
  /** Points placed in each stat. */
  pts: number[];
  /** The gear owned: a digit (0 or 1) for each of the 48 things. */
  own: string;
  /** The tier worn in each slot, -1 for none. */
  wear: number[];
  /** The hats owned: a digit for each of the shop's, and the one worn (its id, 0 for none). A save from before the hats has neither. */
  hats: string;
  hat: number;
  /** Matches won along the road, counted from its start (0 to 96), and the best stars of each, a digit each. */
  cleared: number;
  stars: string;
  /** The match last lost and how many tries were lost on it: the crowd's support. */
  sup: [number, number];
}

export const STAGES = 96;
/** The name a champion has until the child gives it one: a pair no rival bears (D-205: it was the first rival's own). */
const FIRST_NICK: [number, number] = [4, 2];
export const EMPTY_SAVE: Save = {
  v: 1, made: false, animal: 0, palette: 0, pattern: 0, nick: FIRST_NICK, xp: 0, coins: 0, pts: [0, 0, 0, 0, 0, 0], own: '', wear: [-1, -1, -1, -1, -1, -1], hats: '', hat: 0, cleared: 0, stars: '', sup: [0, 0],
};

const whole = (n: unknown, lo: number, hi: number, or = lo): number => (typeof n === 'number' && Number.isFinite(n) ? Math.max(lo, Math.min(hi, Math.floor(n))) : or);
const list = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);

export const levelOfSave = (save: Save): number => levelOf(save.xp);
export const pointsLeft = (save: Save): number => Math.max(0, POINTS_PER_LEVEL * (levelOfSave(save) - 1) - save.pts.reduce((a, b) => a + b, 0));
export const owns = (save: Save, id: number): boolean => save.own[id] === '1';
/** The league the child is playing in (1 to 12): the shop's shelf grows with it. */
export const leagueOf = (save: Save): number => Math.min(12, Math.floor(save.cleared / 8) + 1);

/** Whatever was kept (nothing, an old shape, a broken one) as a save that is whole: the only way in. It never throws. */
export function readSave(raw: unknown): Save {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const nick = list(r.nick);
  const xp = whole(r.xp, 0, 999_999);
  const own = (typeof r.own === 'string' ? r.own : '').slice(0, GEAR_COUNT).replace(/[^01]/g, '0').padEnd(GEAR_COUNT, '0');
  // points: never more than the level has given (the first stats keep theirs when a save claims too many)
  let left = POINTS_PER_LEVEL * (levelOf(xp) - 1);
  const given = list(r.pts);
  const pts = [0, 1, 2, 3, 4, 5].map((i) => { const n = Math.min(left, whole(given[i], 0, 999)); left -= n; return n; });
  const worn = list(r.wear);
  const wear = SLOT_IDS.map((_, slot) => { const tier = whole(worn[slot], -1, TIERS - 1, -1); return tier >= 0 && own[slot * TIERS + tier] === '1' ? tier : -1; });
  const hats = (typeof r.hats === 'string' ? r.hats : '').slice(0, HATS.length).replace(/[^01]/g, '0').padEnd(HATS.length, '0');
  const hat = whole(r.hat, 0, HATS.length);
  const sup = list(r.sup);
  return {
    v: 1, made: r.made === true,
    animal: whole(r.animal, 0, ANIMAL_IDS.length - 1), palette: whole(r.palette, 0, PALETTES - 1), pattern: whole(r.pattern, 0, PATTERNS - 1),
    // (one never made that has the old first name takes the new one)
    nick: r.made === true || nick[0] || nick[1] ? [whole(nick[0], 0, NICKS - 1), whole(nick[1], 0, NICKS - 1)] : [...FIRST_NICK],
    xp, coins: whole(r.coins, 0, 999_999), pts, own, wear,
    hats, hat: hats[hat - 1] === '1' ? hat : 0,
    cleared: whole(r.cleared, 0, STAGES), stars: typeof r.stars === 'string' ? r.stars.slice(0, STAGES).replace(/[^0-3]/g, '0') : '',
    sup: [whole(sup[0], 0, STAGES), whole(sup[1], 0, MAX_SUPPORT)],
  };
}

/** The champion's own stats (its animal's and the points placed), and with its gear on. */
export const ownStats = (save: Save): number[] => animalStats(save.animal).map((n, i) => n + (save.pts[i] ?? 0));
export const fullStats = (save: Save): Stats => withGear(ownStats(save), save.wear);
/** The champion as a match takes it. */
export const cornerOf = (save: Save): Corner => ({
  stats: fullStats(save),
  look: { animal: save.animal, palette: save.palette, pattern: save.pattern, hat: HATS[save.hat - 1]?.kind ?? 0, gear: save.wear },
});

/** The best stars kept for a match (from 1 along the road), and the crowd's support waiting for it. */
export const starsOf = (save: Save, stage: number): number => Number(save.stars[stage - 1] ?? 0) || 0;
export const supportFor = (save: Save, stage: number): number => (save.sup[0] === stage ? save.sup[1] : 0);

/** A finished match as the rewards see it. */
export interface StageResult { stage: number; boss: boolean; won: boolean; stars: number }
/** What a match gave: coins, experience, the levels and points that came with it, and whether it was a first win. */
export interface Rewards { coins: number; xp: number; levels: number; points: number; first: boolean }

/**
 * The save after a match. A first win gives the whole prize and experience, each star won for the first time a share
 * more, and a match won again a smaller share, so there is never a wall. Charm adds to every prize. A lost match costs
 * nothing and gives the crowd's support for the next try at it.
 */
export function applyRewards(save: Save, result: StageResult): { save: Save; won: Rewards } {
  const stage = whole(result.stage, 1, STAGES, 1);
  if (!result.won) {
    const n = Math.min(MAX_SUPPORT, supportFor(save, stage) + 1);
    return { save: { ...save, sup: [stage, n] }, won: { coins: 0, xp: 0, levels: 0, points: 0, first: false } };
  }
  const had = starsOf(save, stage);
  const got = whole(result.stars, 1, 3, 1);
  const first = had === 0;
  const prize = stagePrize(stage, result.boss);
  const charm = 1 + CHARM_SHARE * fullStats(save)[CHA];
  const coins = Math.round((prize * (first ? 1 : REPLAY_PRIZE) + prize * STAR_SHARE * Math.max(0, got - had)) * charm);
  const xp = Math.round(stageXp(stage, result.boss) * (first ? 1 : REPLAY_XP));
  const stars = save.stars.padEnd(STAGES, '0').split('');
  stars[stage - 1] = String(Math.max(had, got));
  const next: Save = {
    ...save, coins: Math.min(999_999, save.coins + coins), xp: Math.min(999_999, save.xp + xp), stars: stars.join(''),
    cleared: Math.max(save.cleared, stage), sup: save.sup[0] === stage ? [0, 0] : save.sup,
  };
  const levels = levelOfSave(next) - levelOfSave(save);
  return { save: next, won: { coins, xp, levels, points: levels * POINTS_PER_LEVEL, first } };
}

/* ---------------- the camp: the champion's look, its points, the shop ---------------- */

/** The champion's look, chosen from what there is (numbers out of range are brought back in). */
export function setLook(save: Save, look: Partial<Pick<Save, 'animal' | 'palette' | 'pattern' | 'nick'>>): Save {
  return readSave({ ...save, ...look, made: true });
}

/** A point placed in a stat; the save as it was when there is none left. */
export function placePoint(save: Save, stat: number): Save {
  if (pointsLeft(save) <= 0 || stat < 0 || stat > 5) return save;
  const pts = save.pts.slice();
  pts[stat]!++;
  return { ...save, pts };
}

/** How the suggestion weighs the stats: skill and strength a little ahead, charm last. */
const WEIGHT = [1.1, 1, 1.2, 1, 0.8, 0.6];
/** All the points left (or all but `keep`) placed by a plain rule: each goes where the champion is thinnest for its weight. */
export function suggestPoints(save: Save, keep = 0): Save {
  let next = save;
  while (pointsLeft(next) > keep) {
    const st = fullStats(next);
    let best = 0;
    for (let i = 1; i < 6; i++) if (st[i]! / WEIGHT[i]! < st[best]! / WEIGHT[best]!) best = i;
    next = placePoint(next, best);
  }
  return next;
}

/**
 * Nobody is stuck: with the crowd behind it, the champion is lent, for the next try alone, the points still waiting in
 * the camp and plain gear of its league (half the way after one loss, all of it after two, a step better after three). Nothing is spent or kept,
 * and a champion that is that far already is lent nothing.
 */
export function lent(save: Save, stage: number): Save {
  const n = supportFor(save, stage);
  if (!n) return save;
  const tier = Math.min(TIERS - 1, Math.floor((Math.ceil(stage / 8) / 2 - 1) * (n > 1 ? 1 : 0.5)) + (n > 2 ? 1 : 0));
  return suggestPoints({ ...save, wear: save.wear.map((worn) => Math.max(worn, tier)) }, n > 1 ? 0 : pointsLeft(save) >> 1);
}

/** The champion as it goes into a match: with what it is lent there, and in its own clothes. */
export const cornerFor = (save: Save, stage: number): Corner => ({ ...cornerOf(lent(save, stage)), look: cornerOf(save).look });

/** Taking every point back to place again costs a few coins, more for a higher level. */
export const redoPrice = (save: Save): number => (save.pts.some((n) => n > 0) ? 10 + 5 * levelOfSave(save) : 0);
export function redoPoints(save: Save): Save | null {
  const price = redoPrice(save);
  if (price <= 0 || save.coins < price) return null;
  return { ...save, coins: save.coins - price, pts: [0, 0, 0, 0, 0, 0] };
}

/** Why a thing cannot be bought now, or null when it can. */
export function whyNotBuy(save: Save, item: GearItem): 'owned' | 'league' | 'level' | 'coins' | null {
  if (owns(save, item.id)) return 'owned';
  if (item.league > leagueOf(save)) return 'league';
  if (item.level > levelOfSave(save)) return 'level';
  if (item.price > save.coins) return 'coins';
  return null;
}

/** What waits in the camp, as its screen: points to place, or gear better than what is worn that the coins would pay for. */
export const campWaits = (save: Save): 'champion' | 'shop' | null =>
  pointsLeft(save) > 0 ? 'champion' : GEAR.some((g) => g.tier > (save.wear[g.slot] ?? -1) && !whyNotBuy(save, g)) ? 'shop' : null;

/** The save with a thing bought and put on; null when it cannot be bought. */
export function buyGear(save: Save, id: number): Save | null {
  const item = GEAR[id];
  if (!item || whyNotBuy(save, item)) return null;
  const own = save.own.padEnd(GEAR_COUNT, '0').split('');
  own[id] = '1';
  const wear = save.wear.slice();
  wear[item.slot] = item.tier;
  return { ...save, coins: save.coins - item.price, own: own.join(''), wear };
}

/** Why a hat cannot be bought now, or null when it can: its champion is still to be beaten, or the coins are short. */
export function whyNotHat(save: Save, hat: HatItem): 'owned' | 'champion' | 'coins' | null {
  if (save.hats[hat.id - 1] === '1') return 'owned';
  if (save.cleared < hat.league * 8) return 'champion';
  return hat.price > save.coins ? 'coins' : null;
}
/** The save with a hat bought and put on; null when it cannot be bought. */
export function buyHat(save: Save, id: number): Save | null {
  const item = HATS[id - 1];
  if (!item || whyNotHat(save, item)) return null;
  const hats = save.hats.padEnd(HATS.length, '0').split('');
  hats[id - 1] = '1';
  return { ...save, coins: save.coins - item.price, hats: hats.join(''), hat: id };
}
/** A hat owned put on, or taken off with 0. */
export const wearHat = (save: Save, id: number): Save => (id === 0 || save.hats[id - 1] === '1' ? { ...save, hat: id } : save);

/** A thing owned put on (or the slot left bare with -1). */
export function wearGear(save: Save, slot: number, tier: number): Save {
  if (slot < 0 || slot >= SLOT_IDS.length || (tier >= 0 && !owns(save, slot * TIERS + tier))) return save;
  const wear = save.wear.slice();
  wear[slot] = tier < 0 ? -1 : tier;
  return { ...save, wear };
}
