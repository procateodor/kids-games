import { MAX_TIER, PARTS, PART_IDS, PART_PRICES, PILOTS, PILOT_IDS, ROCKETS, ROCKET_IDS, type PartId, type PilotId, type RocketId } from './data';
import type { Loadout } from './types';

/**
 * What the game remembers between stages (D-194, D-200): the raindrops gathered, the tier of each of the rocket's five
 * parts, the rocket and the pilot chosen, how far along the path the child has come and the stars of each stage (so a
 * star's reward is given once). One small plain object; the play screen keeps it through the kit's `useGameSave`.
 * Everything here is pure: a save in, a save out.
 */
export interface Save {
  v: 1;
  /** Raindrops to spend in the hangar. */
  drops: number;
  parts: Record<PartId, number>;
  rocket: RocketId;
  pilot: PilotId;
  /** The stages finished along the path, counted from its start (0 to 96). */
  cleared: number;
  /** The best stars of each stage, a digit each, in the path's order. */
  stars: string;
}

export const STAGES = 96;
export const EMPTY_SAVE: Save = { v: 1, drops: 0, parts: { nose: 0, hull: 0, wings: 0, engine: 0, lamp: 0 }, rocket: 'scanteia', pilot: 'sori', cleared: 0, stars: '' };

const whole = (n: unknown, lo: number, hi: number): number => (typeof n === 'number' && Number.isFinite(n) ? Math.max(lo, Math.min(hi, Math.floor(n))) : lo);

export const rocketOpen = (save: Save, id: RocketId): boolean => save.cleared >= ROCKETS[id].opens;
export const pilotOpen = (save: Save, id: PilotId): boolean => save.cleared >= PILOTS[id].opens;

/** Whatever was kept (nothing, an old shape, a broken one) as a save that is whole: the only way in. It never throws. */
export function readSave(raw: unknown): Save {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const p = (r.parts && typeof r.parts === 'object' ? r.parts : {}) as Record<string, unknown>;
  const parts = { ...EMPTY_SAVE.parts };
  for (const id of PART_IDS) parts[id] = whole(p[id], 0, MAX_TIER);
  const stars = typeof r.stars === 'string' ? r.stars.slice(0, STAGES).replace(/[^0-3]/g, '0') : '';
  const save: Save = {
    v: 1, drops: whole(r.drops, 0, 999_999), parts,
    rocket: ROCKET_IDS.includes(r.rocket as RocketId) ? (r.rocket as RocketId) : 'scanteia',
    pilot: PILOT_IDS.includes(r.pilot as PilotId) ? (r.pilot as PilotId) : 'sori',
    cleared: whole(r.cleared, 0, STAGES), stars,
  };
  // a rocket or a pilot not opened yet falls back to the first
  if (!rocketOpen(save, save.rocket)) save.rocket = 'scanteia';
  if (!pilotOpen(save, save.pilot)) save.pilot = 'sori';
  return save;
}

/** What the rocket starts a stage with: the parts' tiers, the rocket's trait and the pilot's perk as plain numbers. */
export function loadoutOf(save: Save): Loadout {
  const t = save.parts;
  const rocket = ROCKETS[save.rocket];
  return {
    bubbles: Math.max(2, PARTS.hull.bubbles[t.hull]! + rocket.bubbles),
    power: Math.min(10, PARTS.nose.power[t.nose]! + rocket.power),
    beam: rocket.beam,
    speed: PARTS.engine.speed[t.engine]! * rocket.speed,
    magnet: PARTS.wings.magnet[t.wings]! + rocket.magnet + (save.pilot === 'oac' ? 0.8 : 0),
    flashes: PARTS.lamp.flashes[t.lamp]! + (save.pilot === 'sori' ? 1 : 0),
    need: PARTS.lamp.need[t.lamp]!,
    strength: PARTS.nose.strength[t.nose]!,
    keepPower: save.pilot === 'nori',
    comboHold: save.pilot === 'tup' ? 270 : 180,
    pointsK: save.pilot === 'tup' ? 1.1 : 1,
    fallK: save.pilot === 'oac' ? 0.75 : 1,
  };
}
/**
 * Nobody is stuck: a stage lost twice running lends the rocket, for the next try alone, the parts the path counts on
 * by then (half of them at the first help, all at the second, two more of each at the third). Nothing is spent or kept, and a hangar that is
 * that far already is lent nothing.
 */
export const partsDue = (stage: number): number => Math.min(MAX_TIER, 1 + Math.floor(stage / 18));
export function lent(save: Save, stage: number, help: number): Save {
  if (help <= 0 || stage <= 0) return save;
  const due = help === 1 ? Math.ceil(partsDue(stage) / 2) : Math.min(MAX_TIER, partsDue(stage) + (help > 2 ? 2 : 0));
  const parts = { ...save.parts };
  for (const id of PART_IDS) parts[id] = Math.max(parts[id], due);
  return { ...save, parts };
}
export const BASE_LOADOUT: Loadout = loadoutOf(EMPTY_SAVE);

/** The best stars kept for a stage (from 1 along the path). */
export const starsOf = (save: Save, stage: number): number => Number(save.stars[stage - 1] ?? 0) || 0;

/** A finished run as the rewards see it: which stage (0: an endless run), whether it was won, its stars and the raindrops gathered. */
export interface StageResult { stage: number; won: boolean; stars: number; drops: number }
/** What a run gave: the raindrops gathered, the first finish's gift, the gift for each star won for the first time, and what opened. */
export interface Rewards { gathered: number; first: number; stars: number; total: number; rockets: RocketId[]; pilots: PilotId[] }

/** The first finish of a stage is worth more the further along the path it is; so is each star won for the first time. */
export const firstBonus = (stage: number): number => 15 + Math.floor(stage * 1.5);
export const starBonus = (stage: number): number => 3 + Math.floor(stage / 8);

/**
 * The save after a run. What was gathered is always kept, won or not; the first finish of a stage and each new star
 * give more, once. A replay still gives what it gathers, so there is never a wall.
 */
export function applyRewards(save: Save, result: StageResult): { save: Save; won: Rewards } {
  const stage = whole(result.stage, 0, STAGES);
  const gathered = whole(result.drops, 0, 9999);
  let first = 0;
  let stars = 0;
  let next = save;
  if (stage > 0 && result.won) {
    const had = starsOf(save, stage);
    const got = whole(result.stars, 0, 3);
    if (had === 0) first = firstBonus(stage);
    if (got > had) stars = (got - had) * starBonus(stage);
    const list = save.stars.padEnd(STAGES, '0').split('');
    list[stage - 1] = String(Math.max(had, got, 1));
    next = { ...save, stars: list.join(''), cleared: Math.max(save.cleared, stage) };
  }
  const total = gathered + first + stars;
  next = { ...next, drops: Math.min(999_999, next.drops + total) };
  return {
    save: next,
    won: {
      gathered, first, stars, total,
      rockets: ROCKET_IDS.filter((id) => !rocketOpen(save, id) && rocketOpen(next, id)),
      pilots: PILOT_IDS.filter((id) => !pilotOpen(save, id) && pilotOpen(next, id)),
    },
  };
}

/** What the next tier of a part costs (null: it has them all). */
export const partPrice = (save: Save, part: PartId): number | null => (save.parts[part] >= MAX_TIER ? null : PART_PRICES[save.parts[part]]!);

/** The save with a part one tier up, paid for; null when it cannot be bought (no tier left, or not enough raindrops). */
/** Whether the raindrops kept would pay for a part now: what the hangar's key and card show with a small sign. */
export const partWaits = (save: Save): boolean => PART_IDS.some((id) => (partPrice(save, id) ?? Infinity) <= save.drops);
export function buyPart(save: Save, part: PartId): Save | null {
  const price = partPrice(save, part);
  if (price === null || save.drops < price) return null;
  return { ...save, drops: save.drops - price, parts: { ...save.parts, [part]: save.parts[part] + 1 } };
}

/** The rocket and the pilot in use, changed only to ones that are open. */
export const pickRocket = (save: Save, id: RocketId): Save => (rocketOpen(save, id) ? { ...save, rocket: id } : save);
export const pickPilot = (save: Save, id: PilotId): Save => (pilotOpen(save, id) ? { ...save, pilot: id } : save);
