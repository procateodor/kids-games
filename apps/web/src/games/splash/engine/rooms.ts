import { rand, randInt, type HasRng } from '../../kit/rng';
import { BOSSES, FINALS, KINDS, LOW_FINALS, LOW_TEMPLATES, TEMPLATES } from './data';
import { blocked } from './world';
import { BUSH, FLOOR, POND, WALL, type GameConfig, type KindId, type PickKind, type Room, type RoomPlan } from './types';

/**
 * A trail's rooms (D-198), each made from a template and filled from the place's Mudlings by a generator seeded with
 * the run's seed and the room's number alone: what the player does never changes what waits in the next room.
 */

export interface Spawn { kind: KindId; boss: number; x: number; y: number }
type Gift = { kind: PickKind; x: number; y: number };
export interface Built {
  room: Room; spawns: Spawn[]; pick: Gift | null; hpK: number;
  /** The two gifts of a quiet room, one to each side. */
  gifts: Gift[];
  /** Where clean puddles or mud lie from the start. */
  patches: Array<{ x: number; y: number }>;
}

const SIGN: Record<string, number> = { '.': FLOOR, '#': WALL, '~': POND, b: BUSH };

/** A template's left half, mirrored into a whole room (upright: the gate at the top). */
export function layRoom(half: readonly string[], index: number, final: boolean): Room {
  const w = half[0]!.length * 2;
  const h = half.length;
  const cells: number[] = [];
  for (let r = 0; r < h; r++) {
    for (let c = 0; c < w; c++) {
      const k = c < w / 2 ? c : w - 1 - c;
      cells.push(SIGN[half[r]![k]!] ?? FLOOR);
    }
  }
  return { w, h, cells, index, final, wide: false };
}

/**
 * An upright room turned a quarter for a wide screen: its top (the gate) becomes its right side and its bottom (the
 * way in) its left. Every room is made upright from the one table and turned here, so both shapes hold the same ground.
 */
export function turnRoom(room: Room): Room {
  const w = room.h;
  const h = room.w;
  const cells: number[] = [];
  for (let r = 0; r < h; r++) for (let c = 0; c < w; c++) cells.push(room.cells[(room.h - 1 - c) * room.w + r]!);
  return { ...room, w, h, cells, wide: true };
}
/** A long, low room for a phone held sideways: its upper half mirrored downwards, the way in at the left. */
export function layLow(half: readonly string[], index: number, final: boolean): Room {
  const w = half[0]!.length;
  const rows = [...half, ...[...half].reverse()];
  return { w, h: rows.length, cells: rows.flatMap((row) => [...row].map((c) => SIGN[c] ?? FLOOR)), index, final, wide: true };
}
/** A place of an upright room of height `h`, in the same room turned. */
export const turnPlace = <T extends { x: number; y: number }>(at: T, h: number): T => ({ ...at, x: h - at.y, y: at.x });

/** A generator of a room's own: the run's seed and the room's number, scrambled. */
export const roomDice = (seed: number, index: number, salt = 0): HasRng => ({ rng: (Math.imul(seed | 0, 0x9e3779b1) ^ Math.imul(index + 1 + salt * 977, 0x85ebca6b)) | 0 });

/** An endless trail's room `index` (from 0): a big one every tenth, and a place that changes with it. */
export function endlessPlan(cfg: GameConfig, index: number): RoomPlan {
  const dice = roomDice(cfg.seed, index, 3);
  const boss = (index + 1) % 10 === 0 ? Math.floor(index / 10) % BOSSES.length : -1;
  return {
    tpl: boss >= 0 ? randInt(dice, FINALS.length) : randInt(dice, TEMPLATES.length),
    budget: boss >= 0 ? 0 : 2.6 + index * 0.5 * cfg.growth,
    boss,
    ...(index % 5 === 3 ? { pick: 'heart' as const } : index % 7 === 5 ? { pick: 'tank' as const } : {}),
  };
}
/** The place an endless room is in: a new one after every big one. */
export const endlessPlace = (index: number): number => Math.floor(index / 10) % 10;

/** How much more mud the Mudlings of room `index` carry than the tables say. */
export const roomHpK = (cfg: GameConfig, index: number): number => cfg.hpK * (cfg.mode === 'endless' ? 1 + (index * 0.07 + index * index * 0.005) * cfg.growth : 1);

/** The Mudlings an endless room may hold: three at first, one more every other room. */
const endlessKinds = (cfg: GameConfig, index: number): readonly KindId[] => cfg.kinds.slice(0, Math.min(cfg.kinds.length, 3 + Math.floor(index / 2)));

/** A free tile's middle in the room's far part (`deep` tiles from the gate's side, the first left out), away from the others; null when none is found. */
function freeSpot(room: Room, dice: HasRng, taken: ReadonlyArray<{ x: number; y: number }>, deep: number, gap: number): { x: number; y: number } | null {
  for (let i = 0; i < 40; i++) {
    const c = room.wide ? room.w - 2 - randInt(dice, deep) : randInt(dice, room.w);
    const r = room.wide ? randInt(dice, room.h) : 1 + randInt(dice, deep);
    const cell = room.cells[r * room.w + c];
    if (cell !== FLOOR && cell !== BUSH) continue;
    const x = c + 0.5;
    const y = r + 0.5;
    if (taken.every((t) => Math.hypot(t.x - x, t.y - y) >= gap)) return { x, y };
  }
  return null;
}

/** Place `i` of a row of `n`, `abreast` to a row, the first row farthest from the way in; null where something stands there. */
function rowSpot(room: Room, i: number, n: number, abreast: number): { x: number; y: number } | null {
  const across = (((i % abreast) + 0.5) / n) * (room.wide ? room.h : room.w);
  const along = 1.5 + 2 * Math.floor(i / abreast);
  const at = room.wide ? { x: room.w - along, y: across } : { x: across, y: along };
  return blocked(room, at.x, at.y, 0.45, true) ? null : at;
}

/** Room `index` of the run: its ground, who waits in it and what lies in it. */
export function buildRoom(cfg: GameConfig, index: number): Built {
  const plan = cfg.rooms ? cfg.rooms[Math.min(index, cfg.rooms.length - 1)]! : endlessPlan(cfg, index);
  const final = cfg.rooms ? index >= cfg.rooms.length - 1 : plan.boss >= 0;
  const big = final && (plan.boss >= 0 || cfg.rooms !== null && cfg.rooms.length > 3);
  const room = cfg.low ? (big ? layLow(LOW_FINALS[plan.tpl % LOW_FINALS.length]!, index, final) : layLow(LOW_TEMPLATES[plan.tpl % LOW_TEMPLATES.length]!, index, final))
    : big ? layRoom(FINALS[plan.tpl % FINALS.length]!, index, final) : layRoom(TEMPLATES[plan.tpl % TEMPLATES.length]!, index, final);
  const dice = roomDice(cfg.seed, index);
  const spawns: Spawn[] = [];
  // the Mudlings keep to the room's upper two thirds: the hero comes in at the bottom with room to look first
  const deep = cfg.low ? room.w - 7 : room.h - 5;
  if (plan.boss >= 0) spawns.push({ kind: 'pic', boss: plan.boss, ...(cfg.low ? { x: room.w - 4.5, y: room.h / 2 } : { x: room.w / 2, y: 3.5 }) });
  const cast: KindId[] = plan.cast ? [...plan.cast] : [];
  if (!plan.cast) {
    const kinds = cfg.mode === 'endless' ? endlessKinds(cfg, index) : plan.kinds ?? cfg.kinds;
    let left = plan.budget;
    while (left >= 1 && cast.length < (cfg.mode === 'endless' ? 12 : 9)) {
      // the newer Mudlings of the list come a little more often
      let pick: KindId | null = null;
      for (let tries = 0; tries < 6 && !pick; tries++) {
        const k = kinds[Math.min(kinds.length - 1, Math.floor(Math.pow(rand(dice), 0.75) * kinds.length))]!;
        if (KINDS[k].cost <= left + 0.25) pick = k;
      }
      pick ??= 'pic';
      cast.push(pick);
      left -= KINDS[pick].cost;
    }
  }
  // (in rows: five abreast at most, the kinds the trail names first at the back)
  const rows = plan.own === 'rows';
  if (rows && plan.kinds) cast.sort((a, b) => plan.kinds!.indexOf(a) - plan.kinds!.indexOf(b));
  const abreast = Math.min(5, Math.ceil(cast.length / Math.ceil(cast.length / 5)));
  for (const [i, kind] of cast.entries()) {
    const at = (rows ? rowSpot(room, i, Math.min(abreast, cast.length - i + (i % abreast)), abreast) : null) ?? freeSpot(room, dice, spawns, deep, 1.3) ?? freeSpot(room, dice, spawns, deep, 0.6);
    if (at) spawns.push({ kind, boss: -1, x: at.x, y: at.y });
  }
  const spot = plan.pick ? freeSpot(room, dice, spawns, (cfg.low ? room.w : room.h) - 3, 1) : null;
  const pick = spot && plan.pick ? { kind: plan.pick, ...spot } : null;
  const mid = cfg.low ? { x: room.w / 2, y: 1 } : { x: 1, y: room.h / 2 };
  const gifts: Gift[] = plan.gifts ? [{ kind: 'tank', ...mid }, { kind: 'bubble', x: room.w - mid.x, y: room.h - mid.y }] : [];
  // (from dice of their own: who stands where stays as it is without them)
  const patches: Array<{ x: number; y: number }> = [];
  if (plan.own && !rows) {
    const other = roomDice(cfg.seed, index, 5);
    for (let i = 0; i < 30 && patches.length < 6; i++) { const at = freeSpot(room, other, patches, (cfg.low ? room.w : room.h) - 4, 1.9); if (at && !blocked(room, at.x, at.y, 0.7, true)) patches.push(at); }
  }
  // (the room was made upright; a wide trail has it, and everyone's place in it, turned a quarter;
  // a low one was made as it is)
  if (cfg.wide && !cfg.low) return { room: turnRoom(room), spawns: spawns.map((sp) => turnPlace(sp, room.h)), pick: pick && turnPlace(pick, room.h), gifts: gifts.map((g) => turnPlace(g, room.h)), patches: patches.map((p) => turnPlace(p, room.h)), hpK: roomHpK(cfg, index) };
  return { room, spawns, pick, gifts, patches, hpK: roomHpK(cfg, index) };
}
