import type { BossDef, KindDef, KindId, SkillDef, SkillId } from './types';

/**
 * The tables Splash Trail is built from (D-198): the Mudlings and what each does, the ten big ones, the skills, and
 * which Mudlings live in which of the ten places. A wind-up and a rest are in steps (60 a second); speeds in tiles a
 * second. Trails, rooms and numbers are made from these by functions (levels.ts, rooms.ts).
 */

export const KINDS: Record<KindId, KindDef> = {
  // the first three: one that only hops after the hero, one that squirts a ball straight, one that lobs it to a marked spot
  pic: { hp: 4, r: 0.36, speed: 1.05, walk: 'chase', moves: [], xp: 2, coins: 1, cost: 1 },
  mini: { hp: 2, r: 0.3, speed: 1.5, walk: 'chase', moves: [], xp: 0, coins: 0, cost: 0.5 },
  squirt: { hp: 5, r: 0.36, speed: 0.8, walk: 'away', moves: [{ act: 'shot', wind: 48, cool: 120, speed: 3.8 }], xp: 3, coins: 2, cost: 1.6 },
  clump: { hp: 6, r: 0.4, speed: 0.6, walk: 'away', moves: [{ act: 'lob', wind: 36, cool: 140, r: 0.85 }], xp: 3, coins: 2, cost: 1.8 },
  // the vegetable beds
  rolly: { hp: 8, r: 0.42, speed: 0.5, walk: 'wander', moves: [{ act: 'roll', wind: 54, cool: 90, speed: 5.4, bounce: 3 }], xp: 4, coins: 3, cost: 2.4 },
  twosie: { hp: 7, r: 0.42, speed: 0.9, walk: 'chase', moves: [], xp: 4, coins: 3, cost: 2.2, split: 2 },
  // the orchard
  burrow: { hp: 6, r: 0.38, speed: 2.2, walk: 'still', moves: [{ act: 'pop', wind: 54, cool: 170, r: 0.75 }], xp: 4, coins: 3, cost: 2.4 },
  triplet: { hp: 7, r: 0.38, speed: 0.7, walk: 'away', moves: [{ act: 'fan', wind: 52, cool: 135, n: 3, speed: 3.6 }], xp: 4, coins: 3, cost: 2.5 },
  // the pond's shore
  shieldy: { hp: 8, r: 0.42, speed: 0.75, walk: 'chase', moves: [{ act: 'shot', wind: 52, cool: 150, speed: 3.6 }], xp: 5, coins: 4, cost: 3, shield: true },
  leapy: { hp: 8, r: 0.4, speed: 0.6, walk: 'wander', moves: [{ act: 'jump', wind: 40, cool: 115, r: 0.95 }], xp: 4, coins: 3, cost: 2.5 },
  // the reed maze
  drizzle: { hp: 7, r: 0.38, speed: 0.7, walk: 'away', moves: [{ act: 'rain', wind: 44, cool: 175, n: 4, r: 0.7 }], xp: 5, coins: 4, cost: 3 },
  dashy: { hp: 8, r: 0.4, speed: 0.6, walk: 'wander', moves: [{ act: 'dash', wind: 44, cool: 100, speed: 8.5 }], xp: 4, coins: 3, cost: 2.5 },
  // the barnyard
  puffer: { hp: 9, r: 0.44, speed: 0.6, walk: 'wander', moves: [{ act: 'ring', wind: 58, cool: 150, n: 8, speed: 2.8 }], xp: 5, coins: 4, cost: 3 },
  smudge: { hp: 7, r: 0.36, speed: 1.9, walk: 'trail', moves: [], xp: 4, coins: 3, cost: 2.2 },
  // the forest trail
  hen: { hp: 12, r: 0.48, speed: 0.55, walk: 'away', moves: [{ act: 'summon', wind: 60, cool: 250, n: 2 }], xp: 6, coins: 5, cost: 3.6 },
  patcher: { hp: 8, r: 0.38, speed: 0.8, walk: 'away', moves: [{ act: 'mend', wind: 44, cool: 160 }], xp: 5, coins: 4, cost: 3 },
  // the stony brook
  mortar: { hp: 10, r: 0.44, speed: 0.5, walk: 'away', moves: [{ act: 'mortar', wind: 40, cool: 165, n: 3, r: 0.8 }], xp: 6, coins: 5, cost: 3.6 },
  ricochet: { hp: 8, r: 0.38, speed: 0.8, walk: 'away', moves: [{ act: 'shot', wind: 48, cool: 125, speed: 4.4, bounce: 2 }], xp: 5, coins: 4, cost: 3 },
  // the hill road
  longshot: { hp: 7, r: 0.38, speed: 0.4, walk: 'still', moves: [{ act: 'shot', wind: 72, cool: 150, speed: 8.5 }], xp: 5, coins: 4, cost: 3 },
  biggie: { hp: 22, r: 0.62, speed: 0.55, walk: 'chase', moves: [{ act: 'stomp', wind: 62, cool: 140, r: 2.1 }], xp: 9, coins: 8, cost: 5 },
};

/** The Mudlings drawn and named (the little one is nobody's own kind: it comes out of others). */
export const KIND_IDS = Object.keys(KINDS) as KindId[];

/** Which Mudlings each place brings: the first at its first trail, the second at its fourth (the first place has three). */
export const PLACE_KINDS: ReadonlyArray<readonly KindId[]> = [
  ['pic', 'squirt', 'clump'], ['rolly', 'twosie'], ['burrow', 'triplet'], ['shieldy', 'leapy'], ['drizzle', 'dashy'],
  ['puffer', 'smudge'], ['hen', 'patcher'], ['mortar', 'ricochet'], ['longshot', 'biggie'], [],
];

/** The ten big ones, one at the end of each place: two or three clear moves each, told before they come. */
export const BOSSES: readonly BossDef[] = [
  { hp: 46, r: 0.85, speed: 0.5, walk: 'wander', moves: [{ act: 'mortar', wind: 44, cool: 120, n: 3, r: 0.85 }, { act: 'jump', wind: 48, cool: 130, r: 1.25 }] },
  { hp: 52, r: 0.9, speed: 0.4, walk: 'wander', moves: [{ act: 'roll', wind: 58, cool: 100, speed: 6, bounce: 3 }, { act: 'ring', wind: 56, cool: 130, n: 10, speed: 2.8 }] },
  { hp: 56, r: 0.85, speed: 0.6, walk: 'away', moves: [{ act: 'fan', wind: 50, cool: 110, n: 5, speed: 3.6 }, { act: 'jump', wind: 46, cool: 110, r: 1.25 }, { act: 'summon', wind: 50, cool: 150, n: 2 }] },
  { hp: 60, r: 0.95, speed: 0.5, walk: 'chase', moves: [{ act: 'jump', wind: 46, cool: 100, r: 1.3 }, { act: 'ring', wind: 54, cool: 120, n: 12, speed: 2.8 }, { act: 'stomp', wind: 60, cool: 130, r: 2.4 }] },
  { hp: 62, r: 0.9, speed: 0.5, walk: 'away', moves: [{ act: 'rain', wind: 44, cool: 130, n: 6, r: 0.75 }, { act: 'dash', wind: 48, cool: 110, speed: 8.5 }, { act: 'fan', wind: 50, cool: 110, n: 5, speed: 3.8 }] },
  { hp: 66, r: 0.95, speed: 0.5, walk: 'wander', moves: [{ act: 'dash', wind: 46, cool: 70, speed: 8.5 }, { act: 'dash', wind: 40, cool: 120, speed: 8.5 }, { act: 'ring', wind: 54, cool: 120, n: 10, speed: 3 }, { act: 'summon', wind: 50, cool: 150, n: 3 }] },
  { hp: 68, r: 0.95, speed: 0.4, walk: 'away', moves: [{ act: 'mortar', wind: 42, cool: 120, n: 4, r: 0.8 }, { act: 'stomp', wind: 60, cool: 120, r: 2.4 }, { act: 'summon', wind: 50, cool: 140, n: 3 }, { act: 'spiral', wind: 50, cool: 150, n: 16, speed: 3 }] },
  { hp: 70, r: 0.95, speed: 0.4, walk: 'wander', moves: [{ act: 'roll', wind: 56, cool: 100, speed: 6.2, bounce: 4 }, { act: 'fan', wind: 50, cool: 120, n: 3, speed: 4.2, bounce: 2 }, { act: 'rain', wind: 44, cool: 130, n: 7, r: 0.75 }] },
  { hp: 72, r: 0.9, speed: 0.6, walk: 'away', moves: [{ act: 'spiral', wind: 50, cool: 130, n: 20, speed: 3.2 }, { act: 'jump', wind: 44, cool: 100, r: 1.3 }, { act: 'fan', wind: 48, cool: 110, n: 7, speed: 3.8 }] },
  { hp: 84, r: 1.05, speed: 0.5, walk: 'wander', moves: [{ act: 'mortar', wind: 42, cool: 110, n: 5, r: 0.8 }, { act: 'ring', wind: 54, cool: 110, n: 14, speed: 3 }, { act: 'dash', wind: 48, cool: 100, speed: 8.5 }, { act: 'rain', wind: 44, cool: 120, n: 8, r: 0.75 }, { act: 'summon', wind: 50, cool: 130, n: 3 }, { act: 'spiral', wind: 50, cool: 140, n: 20, speed: 3.2 }] },
];

/** The skills: each one's tier (common, rare, special) and how many times it can be taken. */
export const SKILLS: Record<SkillId, SkillDef> = {
  twin: { tier: 0, max: 2 }, side: { tier: 0, max: 1 }, back: { tier: 0, max: 1 }, diag: { tier: 0, max: 1 },
  big: { tier: 0, max: 4 }, pump: { tier: 0, max: 4 }, reach: { tier: 0, max: 2 }, puddle: { tier: 0, max: 2 },
  magnet: { tier: 0, max: 1 }, heart: { tier: 0, max: 99 }, cold: { tier: 0, max: 2 }, step: { tier: 0, max: 3 },
  calm: { tier: 0, max: 2 }, lucky: { tier: 0, max: 2 }, towel: { tier: 0, max: 1 },
  bounce: { tier: 1, max: 3 }, pierce: { tier: 1, max: 3 }, bubble: { tier: 1, max: 2 }, rainbow: { tier: 1, max: 3 },
  shine: { tier: 1, max: 2 }, foam: { tier: 1, max: 2 }, chain: { tier: 1, max: 2 }, tank: { tier: 1, max: 2 }, focus: { tier: 1, max: 2 },
  sprinkler: { tier: 2, max: 1 }, geyser: { tier: 2, max: 2 }, cloud: { tier: 2, max: 2 }, burst: { tier: 2, max: 1 },
};
export const SKILL_IDS = Object.keys(SKILLS) as SkillId[];
/** How often a card of each tier is dealt, against the others. */
export const TIER_WEIGHT = [10, 5, 2] as const;

/**
 * The rooms' templates: the left half of each (a room mirrors about its middle), row by row from the top. `.` floor,
 * `#` something solid, `~` a pond, `b` a bush. The gate is at the top's middle and the way in at the bottom's.
 */
export const TEMPLATES: ReadonlyArray<readonly string[]> = [
  ['.....', '.....', '.....', '.....', '.....', '.....', '.....', '.....', '.....', '.....', '.....', '.....'],
  ['.....', '.....', '..#..', '.....', '.....', '.....', '.....', '.....', '.....', '..#..', '.....', '.....'],
  ['.....', '.....', '.....', '.....', '....~', '...~~', '...~~', '....~', '.....', '.....', '.....', '.....'],
  ['.....', '.b...', '.b...', '.....', '..##.', '.....', '.....', '..##.', '.....', '.b...', '.b...', '.....'],
  ['.....', '.....', '~~...', '~~...', '.....', '....#', '....#', '.....', '~~...', '~~...', '.....', '.....'],
  ['.....', '.....', '##...', '.....', '.....', '...##', '.....', '.....', '##...', '.....', '.....', '.....'],
  ['.....', '..b..', '.bb..', '.....', '....b', '.....', '.....', '....b', '.....', '.bb..', '..b..', '.....'],
  ['.....', '.....', '.~...', '.~...', '.~..#', '.....', '.....', '.~..#', '.~...', '.~...', '.....', '.....'],
  ['.....', '.....', '...#.', '.#...', '.....', '.....', '.....', '.....', '.#...', '...#.', '.....', '.....'],
  ['.....', '.....', 'b....', '....~', '....~', '..~~~', '..~~~', '....~', '....~', 'b....', '.....', '.....'],
];
/** The last room of a trail: 12 by 14, more open. */
export const FINALS: ReadonlyArray<readonly string[]> = [
  ['......', '......', '......', '......', '......', '......', '......', '......', '......', '......', '......', '......', '......', '......'],
  ['......', '......', '......', '..#...', '......', '......', '......', '......', '......', '......', '..#...', '......', '......', '......'],
  ['......', '......', '~~....', '~~....', '......', '......', '.....b', '.....b', '......', '......', '~~....', '~~....', '......', '......'],
  ['......', '......', '.b....', '.b....', '......', '...#..', '......', '......', '...#..', '......', '.b....', '.b....', '......', '......'],
];
/**
 * The same ten grounds for a phone held sideways, long and low: the way in is at the left's middle and the gate at the
 * right's. Each is the upper half of a room 8 high (it mirrors about its middle line).
 */
export const LOW_TEMPLATES: ReadonlyArray<readonly string[]> = [
  ['................', '................', '................', '................'],
  ['................', '....#......#....', '................', '................'],
  ['................', '................', '.......~~.......', '......~~~~......'],
  ['................', '..bb..#..#..bb..', '......#..#......', '................'],
  ['....~~....~~....', '....~~....~~....', '................', '.......##.......'],
  ['...#........#...', '...#........#...', '.......#........', '.......#........'],
  ['................', '...bb......bb...', '...b........b...', '......b..b......'],
  ['................', '..~~~......~~~..', '................', '.....#....#.....'],
  ['................', '.....#....#.....', '...#........#...', '................'],
  ['...b........b...', '................', '......~~~~......', '.....~~~~~~.....'],
];
/** The last room of a trail for a phone held sideways: 18 by 8. */
export const LOW_FINALS: ReadonlyArray<readonly string[]> = [
  ['..................', '..................', '..................', '..................'],
  ['..................', '....#........#....', '..................', '..................'],
  ['.....~~....~~.....', '..................', '..................', '........bb........'],
  ['..................', '...bb........bb...', '.......#..#.......', '..................'],
];
export const ROOM = { w: 10, h: 12 } as const;
export const FINAL_ROOM = { w: 12, h: 14 } as const;
