import { AGI, CHA, GRD, SKL, STA, STR, type MoveId, type MoveSpec, type Stats } from './types';

/**
 * The Tournament's tables (D-199): the moves, the champions' signature moves, the animals a contestant can be, the
 * gear and how a champion grows. Numbers only; the names are in names.ts and the camp's words.
 */

export const LOG_SPOTS = 9;
export const START: readonly [number, number] = [3, 5];
/** Where the two start when a match begins at the log's ends, or side by side. */
export const START_FAR: readonly [number, number] = [1, 7];
export const START_NEAR: readonly [number, number] = [4, 5];
/** The crowd in the mood: this much more chance for every cheer, whoever makes it. */
export const LOUD = 40;

/** A stat's worth in what a contestant can do. */
export const maxBalance = (st: Stats): number => 3 * (10 + st[GRD]);
export const maxBreath = (st: Stats): number => 10 + Math.round(2 * Math.sqrt(st[STA]));
export const restGain = (st: Stats): number => 4 + Math.round(Math.sqrt(st[STA]));
export const braceGain = (st: Stats): number => Math.round(maxBalance(st) * 0.25);
/** Under this share of its balance a contestant wobbles: every nudge moves it a spot further. */
export const WOBBLY = 1 / 3;
/** From this share up it stands firm: every nudge moves it a spot less. */
export const FIRM = 2 / 3;
/** The share of its balance a contestant loses when its big shove misses and it stumbles. */
export const SLIP = 0.12;
/** What a cheer adds to the next nudge's chance, what being flustered takes, and what the crowd's support adds per lost try. */
export const PUMP = 20;
/** A cheer with the medal lying ready always works, and the crowd steadies the champion: the share of its balance that comes back. */
export const CROWD = 0.15;
/** How much skill over agility (and charm over charm) can add to a chance or take from it, at most. */
export const EDGE = 80;
export const FLUSTER = 25;
export const SUPPORT = 8;
export const MAX_SUPPORT = 3;
/** What the crowd adds in all, in percent: nearly twice as much against a league's champion, who stopped a small child even with all of it (simulated). */
export const supportOf = (tries: number, boss: boolean): number => Math.min(MAX_SUPPORT, tries) * (boss ? 15 : SUPPORT);

export const MOVES: Record<Exclude<MoveId, 'sig' | 'own'>, MoveSpec> = {
  fwd: { kind: 'walk', cost: 0, range: [2, 9], steps: 1 },
  back: { kind: 'walk', cost: 0, range: [1, 9], steps: -1 },
  hop: { kind: 'walk', cost: 2, range: [3, 9], steps: 2 },
  tap: { kind: 'nudge', base: 85, cost: 1, range: [1, 1], force: 2, shift: 0, oof: 3 },
  push: { kind: 'nudge', base: 70, cost: 2, range: [1, 1], force: 4, shift: 1, oof: 1, follow: true },
  shove: { kind: 'nudge', base: 50, cost: 4, range: [1, 2], force: 7, shift: 2, oof: 2, risky: true },
  brace: { kind: 'brace', cost: 0, range: [1, 9] },
  cheer: { kind: 'cheer', base: 55, cost: 1, range: [1, 9] },
  rest: { kind: 'rest', cost: 0, range: [1, 9] },
};

/** The twelve champions' signature moves, by league. Each is ready every fourth turn of its champion. */
export const SIGNATURES: readonly MoveSpec[] = [
  // the wing flap: a nudge from two spots away
  { kind: 'nudge', base: 70, cost: 2, range: [1, 2], force: 3, shift: 1, oof: 1 },
  // the flour puff: a small nudge that flusters
  { kind: 'nudge', base: 75, cost: 2, range: [1, 2], force: 2, shift: 0, oof: 1, fluster: true },
  // the great leap: from up to three spots away, then a push
  { kind: 'nudge', base: 65, cost: 3, range: [1, 3], force: 4, shift: 1, oof: 1, follow: true },
  // the curl: a brace that gives balance back (a third of it, until D-234: with a careful champion a match hardly moved on)
  { kind: 'brace', cost: 1, range: [1, 9], self: { brace: true, balance: 0.15 } },
  // the tail slap: shakes the log and knocks the breath out
  { kind: 'nudge', base: 75, cost: 3, range: [1, 2], force: 5, shift: 0, oof: 2 },
  // the bear's shove: seldom lands, moves three spots
  { kind: 'nudge', base: 45, cost: 5, range: [1, 1], force: 9, shift: 3, oof: 2, risky: true },
  // the double tap
  { kind: 'nudge', base: 80, cost: 2, range: [1, 1], force: 2, shift: 0, oof: 1, hits: 2 },
  // the splash: little force, takes the breath and flusters
  { kind: 'nudge', base: 80, cost: 3, range: [1, 3], force: 2, shift: 0, oof: 2, fluster: true },
  // the wise look: braced and sure of the next nudge
  { kind: 'brace', cost: 1, range: [1, 9], self: { brace: true, pump: true, balance: 0.04 } },
  // the gust: from afar, a spot back
  { kind: 'nudge', base: 70, cost: 3, range: [2, 4], force: 3, shift: 1, oof: 1 },
  // the feint: nearly always lands
  { kind: 'nudge', base: 88, cost: 2, range: [1, 1], force: 4, shift: 1, oof: 1, follow: true },
  // the golden charge: from afar, a push twice over
  { kind: 'nudge', base: 60, cost: 4, range: [1, 3], force: 3, shift: 1, oof: 1, hits: 2, follow: true },
];
export const SIG_EVERY = 4;
/** A signature move is shown this much longer than a plain one, so what it is can be seen. */
export const SIG_PACE = 1.7;
/** The referee's call: a match is as long as twice its par and this many turns more, in turns each; it is announced with this many turns left, and at the last. */
export const CALL_AFTER = 20;
export const CALL_SOON = 3;

/**
 * The child's own move, one for each animal (D-285): earned by nudges that land (a flower each, a big shove two, three in all), kept as long as the child likes,
 * and sure. All move the other two spots (one fewer or more by how it stands, as every nudge); each has one thing of its
 * animal's: how far it reaches, how hard it is, the breath it takes, a fluster, or a brace after it.
 */
export const FLOWERS = 3;
const own = (range: readonly [number, number], force: number, oof: number, more: Partial<MoveSpec> = {}): MoveSpec => ({ kind: 'nudge', cost: 1, range, force, shift: 2, oof, ...more });
export const OWNS: readonly MoveSpec[] = [
  own([1, 3], 4, 1), // rabbit: stamps on the log, and the other flies up
  own([1, 2], 7, 1, { follow: true }), // bear: belly first
  own([1, 4], 4, 1, { follow: true }), // frog: the great leap
  own([1, 2], 4, 1, { fluster: true }), // fox: everybody looks up, and it comes in low
  own([1, 2], 4, 1, { self: { brace: true } }), // hedgehog: rolls in, and stays curled up
  own([1, 3], 3, 3), // otter: a noodle full of water
  own([1, 2], 4, 1, { fluster: true }), // squirrel: round and round the other, as round a tree
  own([1, 4], 3, 1, { fluster: true }), // owl: one look, and the other tiptoes back
  own([1, 3], 4, 2), // beaver: its tail on the log
  own([1, 3], 4, 1), // duck: both wings
  own([1, 2], 3, 3), // mouse: tickles its feet
  own([1, 4], 5, 1, { follow: true }), // deer: the charge
];

/** A move in numbers: a champion's signature by its league (`sig`), the child's own by its animal. */
export const specOf = (move: MoveId, sig: number, animal = 0): MoveSpec => (move === 'sig' ? SIGNATURES[sig]! : move === 'own' ? OWNS[animal]! : MOVES[move]);

/* ---------------- the animals ---------------- */

export const ANIMAL_IDS = ['rabbit', 'bear', 'frog', 'fox', 'hedgehog', 'otter', 'squirrel', 'owl', 'beaver', 'duck', 'mouse', 'deer'] as const;
export type AnimalId = (typeof ANIMAL_IDS)[number];
export const PALETTES = 6;
export const PATTERNS = 4;

/** Each animal starts with 4 everywhere and one more in the two things it is known for. */
const GIFTS: readonly (readonly [number, number])[] = [
  [AGI, CHA], [STR, GRD], [AGI, STA], [SKL, CHA], [GRD, STA], [SKL, STA], [AGI, SKL], [SKL, GRD], [STR, STA], [CHA, STA], [CHA, GRD], [STR, AGI],
];
export const animalGifts = (animal: number): readonly [number, number] => GIFTS[animal] ?? GIFTS[0]!;
export function animalStats(animal: number): number[] {
  const st = [4, 4, 4, 4, 4, 4];
  for (const i of animalGifts(animal)) st[i]!++;
  return st;
}

/* ---------------- growing ---------------- */

export const MAX_LEVEL = 40;
export const POINTS_PER_LEVEL = 3;
/** The experience a level asks in all. */
export const xpForLevel = (level: number): number => 90 * (level - 1) + 15 * (level - 1) * (level - 1);
export function levelOf(xp: number): number {
  let level = 1;
  while (level < MAX_LEVEL && xp >= xpForLevel(level + 1)) level++;
  return level;
}
/** What a first win gives at a stage (1 to 96); a champion gives half as much again. */
export const stageXp = (stage: number, boss: boolean): number => Math.round((30 + 3 * stage) * (boss ? 1.5 : 1));
export const stagePrize = (stage: number, boss: boolean): number => Math.round((10 + 1.6 * stage) * (boss ? 1.5 : 1));
/** A match played again gives this share of its experience and of its prize. */
export const REPLAY_XP = 0.3;
export const REPLAY_PRIZE = 0.5;
/** Each star won for the first time adds this share of the prize; each point of charm this share. */
export const STAR_SHARE = 0.2;
export const CHARM_SHARE = 0.01;

/* ---------------- the gear ---------------- */

export const SLOT_IDS = ['noodle', 'helmet', 'chest', 'gloves', 'boots', 'charm'] as const;
export type SlotId = (typeof SLOT_IDS)[number];
export const TIERS = 8;
export const GEAR_COUNT = SLOT_IDS.length * TIERS;
const PRICES = [30, 70, 140, 250, 400, 600, 850, 1150] as const;
/** Each slot's main stat, and the two it adds a little of in turn (by the tier's parity). */
const SLOT_STATS: readonly (readonly [number, number, number])[] = [
  [STR, SKL, CHA], [GRD, AGI, STA], [STA, GRD, STR], [SKL, STR, AGI], [AGI, STA, SKL], [CHA, SKL, GRD],
];

export interface GearItem { id: number; slot: number; tier: number; price: number; level: number; league: number; main: number; mainBy: number; side: number; sideBy: number }

/** The 48 things on the shop's shelf, a slot's eight in a row (id = slot * 8 + tier). */
export const GEAR: readonly GearItem[] = SLOT_IDS.flatMap((_, slot) => Array.from({ length: TIERS }, (__, tier): GearItem => ({
  id: slot * TIERS + tier, slot, tier,
  price: PRICES[tier]!,
  level: Math.floor(1 + 3.5 * tier),
  league: 1 + Math.floor((tier * 6 + slot) / 4),
  main: SLOT_STATS[slot]![0], mainBy: 2 + 2 * tier,
  side: SLOT_STATS[slot]![1 + (tier % 2)]!, sideBy: 1 + tier,
})));

/* ---------------- the hats ---------------- */

/** A hat of the shop: its drawing (render/art.ts), its price and the league whose champion has to be beaten first (0: none). */
export interface HatItem { id: number; kind: number; price: number; league: number }
/**
 * The shop's hats, from 1 (0 is a bare head): a straw hat from the start, then each champion's own once it is beaten.
 * They are for looks alone and change nothing in a match: something to save up for in the matches when the shelf of
 * gear is bought out, and at the end of the road, without anybody having to.
 */
const HAT_KINDS = [10, 1, 2, 11, 3, 4, 12, 5, 6, 7, 13, 8, 9] as const;
const HAT_PRICES = [100, 240, 360, 400, 440, 480, 520, 570, 630, 700, 800, 900, 1000] as const;
export const HATS: readonly HatItem[] = HAT_KINDS.map((kind, i) => ({ id: i + 1, kind, price: HAT_PRICES[i]!, league: i }));

/** The stats with the gear worn (a tier per slot, -1 none) added. */
export function withGear(stats: readonly number[], worn: readonly number[]): Stats {
  const st = stats.slice(0, 6);
  worn.forEach((tier, slot) => {
    const g = tier >= 0 ? GEAR[slot * TIERS + tier] : undefined;
    if (!g) return;
    st[g.main]! += g.mainBy;
    st[g.side]! += g.sideBy;
  });
  return st as unknown as Stats;
}

/** A contestant's worth in one number, for the tables: its six stats summed. */
export const power = (st: Stats): number => st[0] + st[1] + st[2] + st[3] + st[4] + st[5];
