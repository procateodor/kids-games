import type { BeamKind, CloudKind, HazardKind, Motion, Shape } from './types';

/**
 * The game's tables (D-200): the clouds and their tricks, the beams, the bosses, the skies, and what the camp sells.
 * Numbers only: every name is in strings.ts, every drawing in render/art.ts, under the same ids.
 */

/* ---------------- the Sulky Clouds ---------------- */

export interface CloudDef {
  /** Tickles it takes (at a beam of power 1: ten a second), before the stage's own factor. */
  hp: number;
  /** Its size (a radius in field units) and its points. */
  r: number;
  pts: number;
  /** What it drops and every how many steps (about). */
  drop?: HazardKind;
  every?: number;
  /** How keen it is to swoop (0: it never does). */
  dive: number;
  /** The chance it leaves a raindrop behind. */
  rain: number;
}

export const CLOUDS: Record<CloudKind, CloudDef> = {
  pouter: { hp: 6, r: 0.55, pts: 10, dive: 1, rain: 0.4 },
  hailer: { hp: 9, r: 0.58, pts: 15, drop: 'hail', every: 210, dive: 0.5, rain: 0.45 },
  courier: { hp: 5, r: 0.55, pts: 10, dive: 0, rain: 0 },
  zigzag: { hp: 7, r: 0.5, pts: 15, dive: 2, rain: 0.4 },
  drizzler: { hp: 4, r: 0.5, pts: 5, dive: 0, rain: 1 },
  puffer: { hp: 12, r: 0.62, pts: 20, dive: 0, rain: 0.3 },
  mini: { hp: 3, r: 0.34, pts: 5, dive: 1.5, rain: 0.3 },
  diver: { hp: 6, r: 0.5, pts: 15, dive: 5, rain: 0.4 },
  umbrella: { hp: 9, r: 0.6, pts: 20, dive: 0.3, rain: 0.5 },
  grump: { hp: 26, r: 0.78, pts: 30, dive: 0, rain: 1 },
  shy: { hp: 7, r: 0.5, pts: 20, dive: 0, rain: 0.5 },
  snowy: { hp: 9, r: 0.58, pts: 15, drop: 'snow', every: 190, dive: 0.4, rain: 0.45 },
  mirror: { hp: 10, r: 0.58, pts: 25, dive: 0, rain: 0.5 },
  aimer: { hp: 9, r: 0.55, pts: 20, drop: 'hail', every: 200, dive: 0.4, rain: 0.45 },
  frosty: { hp: 8, r: 0.6, pts: 25, dive: 0.5, rain: 0.5 },
  windy: { hp: 12, r: 0.62, pts: 25, dive: 0, rain: 0.6 },
  wisp: { hp: 7, r: 0.5, pts: 20, dive: 1, rain: 0.5 },
  zapper: { hp: 10, r: 0.58, pts: 25, drop: 'bolt', every: 230, dive: 0.3, rain: 0.5 },
  gloomer: { hp: 12, r: 0.6, pts: 25, dive: 0, rain: 0.6 },
  rumbler: { hp: 14, r: 0.66, pts: 30, drop: 'pebble', every: 300, dive: 0, rain: 0.7 },
  streaker: { hp: 8, r: 0.5, pts: 25, drop: 'hail', every: 34, dive: 0, rain: 0.6 },
  orbiter: { hp: 12, r: 0.56, pts: 30, dive: 0.6, rain: 0.6 },
  boss: { hp: 300, r: 1.5, pts: 500, dive: 0, rain: 0 },
};

/** What falls: its size and its pace in field units a second. */
export const HAZARDS: Record<HazardKind, { r: number; v: number }> = {
  hail: { r: 0.2, v: 4 },
  snow: { r: 0.24, v: 2.3 },
  bolt: { r: 0.2, v: 6.4 },
  meteor: { r: 0.3, v: 7 },
  flake: { r: 0.22, v: 2.6 },
  pebble: { r: 0.2, v: 2.6 },
  // the big clouds' own: a puffball that bursts, an icicle, a star that hangs a while and then falls
  puff: { r: 0.42, v: 3 },
  icicle: { r: 0.22, v: 4.4 },
  star: { r: 0.25, v: 3.4 },
};

/* ---------------- the beams ---------------- */

/** A beam's tickles a second at a power level (1 to 10), on one cloud, before the nose's strength. */
export const tickleRate = (power: number): number => 10 + 3.2 * (Math.max(1, Math.min(10, power)) - 1);

export interface BeamShot { n: number; dmg: number; every: number; speed: number; spread: number; r: number; life: number }
const SHOT: BeamShot = { n: 1, dmg: 1, every: 8, speed: 15, spread: 0, r: 0.14, life: 90 };
const SUN_N = [1, 1, 2, 2, 3, 3, 4, 4, 5, 5];
const FLY_N = [1, 1, 2, 2, 2, 3, 3, 3, 4, 4];

/**
 * What a beam fires at a power level: how many at once, each one's tickle, how often (steps), how fast, how wide a fan
 * and how long each flies. The same object each time: read it before the next call. The ribbon is no shot: its `dmg` is
 * the tickle of one step on every cloud it lies across, its `spread` the lean of its sweep and `r` its half-width.
 */
export function beamShot(kind: BeamKind, power: number, strength: number): BeamShot {
  const p = Math.max(1, Math.min(10, power | 0));
  const d = tickleRate(p) * strength;
  const o = SHOT;
  if (kind === 'sun') { o.n = SUN_N[p - 1]!; o.every = 8; o.dmg = d / (o.n * 7.5); o.speed = 15; o.spread = 0.3; o.r = 0.14; o.life = 80; }
  else if (kind === 'spark') { o.n = 3 + (p >> 1); o.every = 12; o.dmg = (d * 1.3) / (o.n * 5); o.speed = 13; o.spread = 0.36 + 0.03 * p; o.r = 0.14; o.life = 72; }
  else if (kind === 'bubble') { o.n = p < 4 ? 1 : p < 8 ? 2 : 3; o.every = 22; o.dmg = (d * 0.9 * 22) / 60; o.speed = 6.5; o.spread = 0.9; o.r = 0.34; o.life = 170; }
  else if (kind === 'firefly') { o.n = FLY_N[p - 1]!; o.every = 14; o.dmg = (d * 0.75 * 14) / (o.n * 60); o.speed = 9.5; o.spread = 0.5; o.r = 0.16; o.life = 130; }
  else { o.n = 1; o.every = 1; o.dmg = (d * 1.3) / 60; o.speed = 0; o.spread = 0.28; o.r = 0.3 + 0.015 * p; o.life = 0; }
  return o;
}

/* ---------------- the bosses ---------------- */

/**
 * What a boss does before its weak moment: each is told a moment ahead (boss.ts). The first five any of them may do; the
 * others belong to one big cloud each (its own trick, first met with it), and only the last one of all, the emperor,
 * borrows some of them for its finale.
 */
export type BossMove = 'fan' | 'swoop' | 'call' | 'gust' | 'walls'
  | 'rain' | 'veil' | 'puffs' | 'shelter' | 'snore' | 'glass' | 'icicles' | 'bolts' | 'comb' | 'stars' | 'comet' | 'hoops' | 'spiral' | 'parade';

export interface BossDef {
  hp: number;
  /** Its moves, phase by phase: it goes through a phase's list again and again, with a weak moment after each move. */
  phases: readonly (readonly BossMove[])[];
  /** The small clouds it calls. */
  calls: CloudKind;
}

// (the fifth, sixth and eighth have moves that cost a careless rocket more than their neighbours' do: they tire sooner, D-234)
export const BOSSES: readonly BossDef[] = [
  { hp: 260, phases: [['rain'], ['rain', 'swoop']], calls: 'pouter' },
  { hp: 340, phases: [['veil'], ['veil', 'call']], calls: 'zigzag' },
  { hp: 420, phases: [['puffs', 'call'], ['swoop', 'puffs']], calls: 'mini' },
  { hp: 500, phases: [['shelter', 'call'], ['gust', 'shelter']], calls: 'umbrella' },
  { hp: 470, phases: [['snore', 'fan'], ['call', 'snore'], ['fan', 'swoop', 'snore']], calls: 'shy' },
  { hp: 540, phases: [['glass', 'call'], ['walls', 'glass'], ['fan', 'glass']], calls: 'mirror' },
  { hp: 720, phases: [['icicles', 'gust'], ['call', 'icicles'], ['walls', 'icicles']], calls: 'frosty' },
  { hp: 630, phases: [['bolts', 'call'], ['fan', 'comb'], ['call', 'bolts', 'swoop']], calls: 'wisp' },
  { hp: 880, phases: [['stars', 'walls'], ['call', 'stars'], ['fan', 'swoop', 'stars']], calls: 'gloomer' },
  { hp: 960, phases: [['comet', 'swoop'], ['gust', 'comet'], ['fan', 'walls', 'comet']], calls: 'diver' },
  { hp: 1040, phases: [['hoops', 'call'], ['spiral', 'gust'], ['walls', 'hoops', 'spiral']], calls: 'orbiter' },
  { hp: 1160, phases: [['parade', 'rain'], ['icicles', 'hoops', 'gust'], ['comb', 'walls', 'parade', 'stars']], calls: 'pouter' },
];

/* ---------------- the twelve skies ---------------- */

export interface SkyDef {
  /** The clouds that live here: the first two are new in this sky. */
  clouds: readonly CloudKind[];
  shapes: readonly Shape[];
  motions: readonly Motion[];
}

/** From the meadow to the stars: each sky brings two kinds of cloud and its own formations. */
export const SKIES: readonly SkyDef[] = [
  { clouds: ['pouter', 'hailer'], shapes: ['rows', 'vee', 'arc'], motions: ['still', 'sway', 'march'] },
  { clouds: ['zigzag', 'drizzler', 'pouter', 'hailer'], shapes: ['rows', 'vee', 'columns', 'arc'], motions: ['sway', 'march', 'colsway'] },
  { clouds: ['puffer', 'diver', 'pouter', 'hailer', 'zigzag'], shapes: ['ring', 'rows', 'diamond', 'wings'], motions: ['spin', 'sway', 'still', 'march'] },
  { clouds: ['umbrella', 'grump', 'hailer', 'diver', 'pouter'], shapes: ['rows', 'stairs', 'cross', 'arc'], motions: ['march', 'sway', 'breathe'] },
  { clouds: ['shy', 'snowy', 'zigzag', 'puffer', 'pouter'], shapes: ['checker', 'columns', 'ring', 'vee'], motions: ['colsway', 'snake', 'spin', 'still'] },
  { clouds: ['mirror', 'aimer', 'umbrella', 'diver', 'snowy'], shapes: ['arc', 'diamond', 'wings', 'rows'], motions: ['sway', 'breathe', 'march', 'snake'] },
  { clouds: ['frosty', 'windy', 'grump', 'aimer', 'hailer'], shapes: ['stairs', 'rows', 'cross', 'columns'], motions: ['march', 'colsway', 'sway'] },
  { clouds: ['wisp', 'zapper', 'shy', 'mirror', 'zigzag'], shapes: ['ring', 'checker', 'vee', 'diamond'], motions: ['spin', 'snake', 'breathe', 'sway'] },
  { clouds: ['gloomer', 'rumbler', 'frosty', 'puffer', 'snowy'], shapes: ['diamond', 'ring', 'rows', 'wings'], motions: ['still', 'spin', 'march', 'breathe'] },
  { clouds: ['streaker', 'diver', 'zapper', 'aimer', 'wisp'], shapes: ['vee', 'stairs', 'arc', 'columns'], motions: ['snake', 'sway', 'colsway', 'march'] },
  { clouds: ['orbiter', 'rumbler', 'mirror', 'umbrella', 'gloomer'], shapes: ['ring', 'cross', 'checker', 'wings'], motions: ['spin', 'breathe', 'march', 'snake'] },
  { clouds: ['grump', 'orbiter', 'zapper', 'frosty', 'wisp', 'aimer', 'shy'], shapes: ['diamond', 'ring', 'rows', 'cross', 'vee'], motions: ['spin', 'march', 'snake', 'breathe', 'colsway'] },
];

/** The beams a gift may hold, by sky: the fan comes in the first sky's seventh stage, the others one by one. */
export const BEAMS_BY_SKY: readonly (readonly BeamKind[])[] = [
  ['sun', 'spark'], ['sun', 'spark', 'bubble'], ['sun', 'spark', 'bubble', 'firefly'], ['sun', 'spark', 'bubble', 'firefly'],
  ['sun', 'spark', 'bubble', 'firefly', 'ribbon'],
];
export const beamsOfSky = (sky: number): readonly BeamKind[] => BEAMS_BY_SKY[Math.min(sky, BEAMS_BY_SKY.length - 1)]!;

/* ---------------- the camp: parts, rockets, pilots ---------------- */

export type PartId = 'nose' | 'hull' | 'wings' | 'engine' | 'lamp';
export const PART_IDS: readonly PartId[] = ['nose', 'hull', 'wings', 'engine', 'lamp'];
/** The tiers above the one every rocket has, and what each costs in raindrops. */
export const PART_PRICES: readonly number[] = [60, 150, 350, 700, 1300];
export const MAX_TIER = PART_PRICES.length;

/** What each tier of each part gives (tier 0 is what every rocket starts with). */
export const PARTS = {
  /** The nose: the beam's starting power and how well it tickles. */
  nose: { power: [1, 2, 2, 3, 3, 4], strength: [1, 1.08, 1.18, 1.28, 1.4, 1.5] },
  /** The hull: shield bubbles at the start. */
  hull: { bubbles: [3, 4, 5, 6, 7, 8] },
  /** The wings: how far raindrops are pulled in from. */
  wings: { magnet: [1.2, 1.6, 2, 2.5, 3, 3.6] },
  /** The engine: field units a second. */
  engine: { speed: [11, 12.5, 14, 15.5, 17, 19] },
  /** The lamp: sun flashes at the start, and the raindrops one more takes. */
  lamp: { flashes: [1, 1, 2, 2, 3, 3], need: [14, 12, 12, 10, 10, 8] },
} as const;

export type RocketId = 'scanteia' | 'bondar' | 'randunica' | 'sapunel';
export const ROCKET_IDS: readonly RocketId[] = ['scanteia', 'bondar', 'randunica', 'sapunel'];
/** A rocket's trait, and the stage that must be finished before it opens (0: from the start; counted from 1 along the path). */
export const ROCKETS: Record<RocketId, { opens: number; bubbles: number; speed: number; magnet: number; power: number; beam: BeamKind }> = {
  scanteia: { opens: 0, bubbles: 0, speed: 1, magnet: 0, power: 0, beam: 'sun' },
  bondar: { opens: 16, bubbles: 2, speed: 0.85, magnet: 0, power: 0, beam: 'sun' },
  randunica: { opens: 40, bubbles: -1, speed: 1.25, magnet: 0.6, power: 0, beam: 'sun' },
  sapunel: { opens: 64, bubbles: 0, speed: 1, magnet: 0, power: 1, beam: 'bubble' },
};

export type PilotId = 'sori' | 'nori' | 'tup' | 'oac';
export const PILOT_IDS: readonly PilotId[] = ['sori', 'nori', 'tup', 'oac'];
/** A pilot's small perk, and the stage that opens the pilot. */
export const PILOTS: Record<PilotId, { opens: number }> = {
  /** One more sun flash at the start. */
  sori: { opens: 0 },
  /** A bump costs no power level. */
  nori: { opens: 8 },
  /** A combo holds longer, and a tenth more points. */
  tup: { opens: 32 },
  /** A wider magnet, and what falls for the rocket falls slower. */
  oac: { opens: 56 },
};
