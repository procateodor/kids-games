import type { HeroId, Loadout, SprayerId } from './types';

/**
 * What Splash Trail remembers between trails (D-194, D-198): the drops gathered (its coins), the friend who walks, the
 * gear worn in four slots and each slot's tier, the gear owned, the talents learnt, how far along the path the child
 * has come and each trail's best stars (so a star's gift is given once). One small plain object, kept by the play
 * screen through the kit's `useGameSave`. Everything here is pure: a save in, a save out. The engine never sees a
 * save: it takes the `Loadout` worked out from one.
 */

export type Slot = 'sprayer' | 'hat' | 'boots' | 'pack';
export const SLOTS: readonly Slot[] = ['sprayer', 'hat', 'boots', 'pack'];
export type ItemId = SprayerId | 'cap' | 'straw' | 'rain' | 'crown' | 'sandals' | 'sneakers' | 'wellies' | 'springs' | 'sack' | 'magnet' | 'soap' | 'barrel';

/** A piece of gear: its slot, and how it comes: from the start (0), as the first finish's gift of a trail (`stage`), or from the shop (`price`). */
export interface ItemDef { slot: Slot; stage?: number; price?: number }
export const ITEMS: Record<ItemId, ItemDef> = {
  can: { slot: 'sprayer' }, fan: { slot: 'sprayer', stage: 20 }, long: { slot: 'sprayer', stage: 36 }, quick: { slot: 'sprayer', price: 260 }, bubbler: { slot: 'sprayer', stage: 64 },
  cap: { slot: 'hat' }, straw: { slot: 'hat', stage: 8 }, rain: { slot: 'hat', stage: 40 }, crown: { slot: 'hat', stage: 72 },
  sandals: { slot: 'boots' }, sneakers: { slot: 'boots', stage: 12 }, wellies: { slot: 'boots', price: 220 }, springs: { slot: 'boots', stage: 52 },
  sack: { slot: 'pack' }, magnet: { slot: 'pack', stage: 24 }, soap: { slot: 'pack', stage: 56 }, barrel: { slot: 'pack', price: 340 },
};
export const ITEM_IDS = Object.keys(ITEMS) as ItemId[];
export const FIRST_ITEM: Record<Slot, ItemId> = { sprayer: 'can', hat: 'cap', boots: 'sandals', pack: 'sack' };
export const MAX_TIER = 5;
/** What the next tier of a slot costs, from tier 0 up. */
export const TIER_PRICES = [40, 90, 180, 320, 520] as const;

/** The friends who can walk the trail, and the trail (counted along the path) whose first finish brings each. */
export const HEROES: Record<HeroId, { opens: number }> = { oac: { opens: 0 }, tup: { opens: 16 }, mimi: { opens: 32 }, nori: { opens: 48 } };
export const HERO_IDS = Object.keys(HEROES) as HeroId[];

/** The talents: four branches of four, each learnt after the one before it in its branch. */
export type Branch = 'shine' | 'pump' | 'step' | 'luck';
export const BRANCHES: readonly Branch[] = ['shine', 'pump', 'step', 'luck'];
export type TalentId =
  | 'shine1' | 'towel' | 'shine2' | 'second' | 'wash1' | 'rate' | 'wash2' | 'boss'
  | 'walk1' | 'settle' | 'walk2' | 'calm' | 'coin' | 'reach' | 'card4' | 'xp';
export const TREE: Record<Branch, readonly TalentId[]> = {
  shine: ['shine1', 'towel', 'shine2', 'second'],
  pump: ['wash1', 'rate', 'wash2', 'boss'],
  step: ['walk1', 'settle', 'walk2', 'calm'],
  luck: ['coin', 'reach', 'card4', 'xp'],
};
export const TALENT_IDS = BRANCHES.flatMap((b) => TREE[b]);
/** A talent's price by its place in its branch. */
export const TALENT_PRICES = [50, 140, 300, 600] as const;

export interface Save {
  v: 1;
  /** Drops to spend in the camp. */
  coins: number;
  hero: HeroId;
  gear: Record<Slot, ItemId>;
  tiers: Record<Slot, number>;
  /** The gear owned besides the four first pieces. */
  owned: ItemId[];
  talents: TalentId[];
  /** The trails finished along the path, counted from its start (0 to 80). */
  cleared: number;
  /** The best stars of each trail, a digit each, in the path's order. */
  stars: string;
  /** The trail lost last, and how many times running (0, 0: none): it begins gentler until it is finished. */
  lostAt: number;
  lost: number;
}

export const STAGES = 80;
export const EMPTY_SAVE: Save = {
  v: 1, coins: 0, hero: 'oac', gear: { ...FIRST_ITEM }, tiers: { sprayer: 0, hat: 0, boots: 0, pack: 0 }, owned: [], talents: [], cleared: 0, stars: '', lostAt: 0, lost: 0,
};

const whole = (n: unknown, lo: number, hi: number): number => (typeof n === 'number' && Number.isFinite(n) ? Math.max(lo, Math.min(hi, Math.floor(n))) : lo);
const record = (v: unknown): Record<string, unknown> => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : {});

export const heroOpen = (save: Save, id: HeroId): boolean => save.cleared >= HEROES[id].opens;
export const owns = (save: Save, id: ItemId): boolean => FIRST_ITEM[ITEMS[id].slot] === id || save.owned.includes(id);
export const hasTalent = (save: Save, id: TalentId): boolean => save.talents.includes(id);

/** Whatever was kept (nothing, an old shape, a broken one) as a save that is whole: the only way in. It never throws. */
export function readSave(raw: unknown): Save {
  const r = record(raw);
  const g = record(r.gear);
  const t = record(r.tiers);
  const owned = (Array.isArray(r.owned) ? r.owned : []).filter((id, i, all): id is ItemId => typeof id === 'string' && ITEM_IDS.includes(id as ItemId) && all.indexOf(id) === i && FIRST_ITEM[ITEMS[id as ItemId].slot] !== id);
  const has = (Array.isArray(r.talents) ? r.talents : []).filter((id): id is TalentId => typeof id === 'string' && TALENT_IDS.includes(id as TalentId));
  // a talent stands only on the ones before it in its branch
  const talents = BRANCHES.flatMap((b) => { const row = TREE[b]; let n = 0; while (n < row.length && has.includes(row[n]!)) n++; return row.slice(0, n); });
  const save: Save = {
    v: 1, coins: whole(r.coins, 0, 999_999),
    hero: HERO_IDS.includes(r.hero as HeroId) ? (r.hero as HeroId) : 'oac',
    gear: { ...FIRST_ITEM }, tiers: { sprayer: 0, hat: 0, boots: 0, pack: 0 }, owned, talents,
    cleared: whole(r.cleared, 0, STAGES),
    stars: typeof r.stars === 'string' ? r.stars.slice(0, STAGES).replace(/[^0-3]/g, '0') : '',
    lostAt: whole(r.lostAt, 0, STAGES), lost: whole(r.lost, 0, MAX_HELP),
  };
  for (const slot of SLOTS) {
    save.tiers[slot] = whole(t[slot], 0, MAX_TIER);
    const id = g[slot] as ItemId;
    if (typeof id === 'string' && ITEMS[id]?.slot === slot && owns(save, id)) save.gear[slot] = id;
  }
  if (!heroOpen(save, save.hero)) save.hero = 'oac';
  return save;
}

/** What the hero starts a trail with: the friend's trait, the gear worn, the slots' tiers and the talents as plain numbers. */
export function loadoutOf(save: Save): Loadout {
  const { gear, tiers, hero } = save;
  const has = (id: TalentId) => save.talents.includes(id);
  const sp = gear.sprayer as SprayerId;
  const sprayer = { can: [1, 1, 1], fan: [1, 1, 0.9], long: [1.6, 1.4, 1.5], quick: [0.72, 0.66, 1], bubbler: [1.25, 1.3, 0.9] }[sp] as [number, number, number];
  return {
    hero, sprayer: sp, hat: gear.hat,
    shine: 3 + (hero === 'oac' ? 1 : 0) + (gear.hat === 'straw' ? 1 : 0) + (tiers.hat >= 3 ? 1 : 0) + (has('shine1') ? 1 : 0) + (has('shine2') ? 1 : 0),
    wash: sprayer[0] * (1 + 0.1 * tiers.sprayer) * (hero === 'nori' ? 1.2 : 1) * (1 + (has('wash1') ? 0.1 : 0) + (has('wash2') ? 0.1 : 0)),
    rate: 22 * sprayer[1] * (has('rate') ? 0.92 : 1),
    speed: 3.7 * (1 + 0.03 * tiers.boots) * (hero === 'tup' ? 1.15 : 1) * (gear.boots === 'sneakers' ? 1.12 : gear.boots === 'wellies' ? 1.04 : 1) * (1 + (has('walk1') ? 0.05 : 0) + (has('walk2') ? 0.05 : 0)),
    range: 6.5 * sprayer[2],
    settle: Math.max(1, (gear.boots === 'springs' ? 2 : 8) - (has('settle') ? 3 : 0)),
    pickup: 1.2 * (1 + 0.1 * tiers.pack) * (gear.pack === 'magnet' ? 2.2 : 1) * (has('reach') ? 1.4 : 1),
    coinK: (1 + 0.08 * tiers.pack) * (has('coin') ? 1.12 : 1),
    safe: Math.round(100 * (1 + 0.06 * tiers.hat) * (gear.hat === 'rain' ? 1.5 : 1) * (has('towel') ? 1.25 : 1)),
    card4: gear.hat === 'crown' ? (has('card4') ? 6 : 2) : has('card4') ? 3 : 0,
    second: has('second'),
    xpK: has('xp') ? 1.12 : 1,
    windK: has('calm') ? 1.1 : 1,
    bossK: has('boss') ? 1.2 : 1,
    bubble: gear.pack === 'soap',
    tank: gear.pack === 'barrel' ? 720 : 0,
    mudproof: gear.boots === 'wellies',
    mender: hero === 'mimi',
  };
}
export const BASE_LOADOUT: Loadout = loadoutOf(EMPTY_SAVE);

/** The best stars kept for a trail (from 1 along the path). */
export const starsOf = (save: Save, stage: number): number => Number(save.stars[stage - 1] ?? 0) || 0;

/** A finished run as the rewards see it: which trail (0: the long trail), whether it was won, its stars and the drops gathered. */
export interface StageResult { stage: number; won: boolean; stars: number; coins: number }
/** A trail lost this many times running gets all the help there is. */
export const MAX_HELP = 2;
/** How much gentler a trail begins: as many steps as it has been lost running, up to `MAX_HELP`. */
export const helpFor = (save: Save, stage: number): number => (stage > 0 && save.lostAt === stage ? save.lost : 0);

/**
 * Nobody is stuck: a trail just lost lends the hero, for the next try alone, the tiers and talents the path counts on
 * by then (half of them after one loss, all after two). Nothing is spent or kept, and a camp that is that far already
 * is lent nothing.
 */
export function lent(save: Save, stage: number): Save {
  const k = helpFor(save, stage) / MAX_HELP;
  if (k <= 0) return save;
  const tier = Math.round(k * Math.min(MAX_TIER, stage / 16));
  const row = Math.round(k * Math.min(4, stage / 14));
  const tiers = { ...save.tiers };
  for (const slot of SLOTS) tiers[slot] = Math.max(tiers[slot], tier);
  return { ...save, tiers, talents: BRANCHES.flatMap((b) => TREE[b].filter((id, i) => i < row || hasTalent(save, id))) };
}

/** What a run gave: the drops gathered, the first finish's gift, the gift for each new star, and what came with it. */
export interface Rewards { gathered: number; first: number; stars: number; total: number; items: ItemId[]; heroes: HeroId[] }

/** The first finish of a trail is worth more the further along the path it is; so is each star won for the first time. */
export const firstBonus = (stage: number): number => 10 + stage;
export const starBonus = (stage: number): number => 2 + Math.floor(stage / 10);
/** The gear a trail's first finish brings (null: none). */
export const stageItem = (stage: number): ItemId | null => ITEM_IDS.find((id) => ITEMS[id].stage === stage) ?? null;
export const stageHero = (stage: number): HeroId | null => HERO_IDS.find((id) => HEROES[id].opens === stage && stage > 0) ?? null;

/**
 * The save after a run. What was gathered is always kept, won or not; a trail's first finish and each new star give
 * more, once, and some first finishes bring a named piece of gear or a friend. A replay still gives what it gathers.
 */
export function applyRewards(save: Save, result: StageResult): { save: Save; won: Rewards } {
  const stage = whole(result.stage, 0, STAGES);
  const gathered = whole(result.coins, 0, 9999);
  let first = 0;
  let stars = 0;
  let next = save;
  const items: ItemId[] = [];
  if (stage > 0 && result.won) {
    const had = starsOf(save, stage);
    const got = whole(result.stars, 0, 3);
    if (had === 0) {
      first = firstBonus(stage);
      const item = stageItem(stage);
      if (item && !owns(save, item)) items.push(item);
    }
    if (got > had) stars = (got - had) * starBonus(stage);
    const list = save.stars.padEnd(STAGES, '0').split('');
    list[stage - 1] = String(Math.max(had, got, 1));
    next = { ...save, stars: list.join(''), cleared: Math.max(save.cleared, stage), owned: [...save.owned, ...items], ...(save.lostAt === stage ? { lostAt: 0, lost: 0 } : {}) };
  } else if (stage > 0) next = { ...save, lostAt: stage, lost: Math.min(MAX_HELP, helpFor(save, stage) + 1) };
  const total = gathered + first + stars;
  next = { ...next, coins: Math.min(999_999, next.coins + total) };
  return { save: next, won: { gathered, first, stars, total, items, heroes: HERO_IDS.filter((id) => !heroOpen(save, id) && heroOpen(next, id)) } };
}

/* ---------------- the camp's dealings: each returns the new save, or null when it cannot be done ---------------- */

export const tierPrice = (save: Save, slot: Slot): number | null => (save.tiers[slot] >= MAX_TIER ? null : TIER_PRICES[save.tiers[slot]]!);
export function buyTier(save: Save, slot: Slot): Save | null {
  const price = tierPrice(save, slot);
  if (price === null || save.coins < price) return null;
  return { ...save, coins: save.coins - price, tiers: { ...save.tiers, [slot]: save.tiers[slot] + 1 } };
}

/** A talent's price, and whether it is the next of its branch. */
export function talentPrice(id: TalentId): number {
  for (const b of BRANCHES) { const i = TREE[b].indexOf(id); if (i >= 0) return TALENT_PRICES[i]!; }
  return 0;
}
export function talentNext(save: Save, id: TalentId): boolean {
  if (hasTalent(save, id)) return false;
  for (const b of BRANCHES) { const i = TREE[b].indexOf(id); if (i >= 0) return i === 0 || hasTalent(save, TREE[b][i - 1]!); }
  return false;
}
export function buyTalent(save: Save, id: TalentId): Save | null {
  if (!talentNext(save, id) || save.coins < talentPrice(id)) return null;
  return { ...save, coins: save.coins - talentPrice(id), talents: [...save.talents, id] };
}

/** What the drops kept would pay for now, as the camp's screen that sells it: what the camp's key and card show with a small sign. */
export const campWaits = (save: Save): 'gear' | 'talents' | null =>
  SLOTS.some((slot) => (tierPrice(save, slot) ?? Infinity) <= save.coins) ? 'gear' : BRANCHES.some((b) => TREE[b].some((id) => buyTalent(save, id))) ? 'talents' : null;

/** The shop sells the gear that has a price; the rest is won on the path. */
export function buyItem(save: Save, id: ItemId): Save | null {
  const price = ITEMS[id].price;
  if (price === undefined || owns(save, id) || save.coins < price) return null;
  return { ...save, coins: save.coins - price, owned: [...save.owned, id], gear: { ...save.gear, [ITEMS[id].slot]: id } };
}

export const wear = (save: Save, id: ItemId): Save => (owns(save, id) ? { ...save, gear: { ...save.gear, [ITEMS[id].slot]: id } } : save);
export const pickHero = (save: Save, id: HeroId): Save => (heroOpen(save, id) ? { ...save, hero: id } : save);
