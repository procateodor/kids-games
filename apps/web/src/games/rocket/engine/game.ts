import { rand, randInt } from '../../kit/rng';
import type { BoostKind } from '../../kit/types';
import { ALL_POWERS } from './types';
import type { Body, Burr, GameConfig, GameState, Point, PowerKind, Rock, RocketEvent } from './types';

/** The simulation's fixed step: 60 a second, whatever the display's rate (the picture is drawn in between). */
export const STEP_MS = 1000 / 60;
const DT = STEP_MS / 1000;

/** The sky's height in cells; its top is y = 0 and the grass y = WORLD_H. */
export const WORLD_H = 10;
/** The rocket, a burr and a ring as the simulation meets them: circles of these radii. */
export const ROCKET_R = 0.42;
export const BURR_R = 0.45;
export const RING_R = 1.05;
/** Where the rocket stands at the start, and where the first gate does. */
export const START_X = 3;
export const FIRST_GATE = 11;

/*
 * The flight model, in cells and seconds. A thruster alone turns the rocket (D-154; it set a fixed lean before, and
 * holding one side was a level glide): the left one turns it to the right and keeps turning it for as long as it is
 * held, so a rocket flown on one thruster goes over on its side and falls. Both push along its axis without turning
 * it, and with both or with none it rights itself, slowly. Flying is the balance of the two: a touch of one to lean,
 * both to climb along the lean, a touch of the other to come back. The air's drag caps every speed.
 */
export const GRAVITY = 7;
export const THRUST = { both: 16, one: 8.4 } as const;
/** What one thruster alone turns the rocket by (radians a second, each second), what calms a turn, and the pull back to upright. */
export const SPIN = 5.2;
export const SPIN_CALM = 2.4;
export const RIGHTING = 4.5;
/** The lean a careful pilot flies at (the autopilot's, and the picture's idea of „leaning”). */
export const TILT = 0.5;
export const DRAG = 1.5;

/** How far back from its furthest point the rocket may fly, and how far ahead of it the course is laid. */
export const BACK = 2;
export const SPAWN_AHEAD = 26;
const KEEP_BEHIND = 14;
/** How far a gate's opening may stand above or below the last one's. */
export const SWING = 2.6;
/** A burr keeps at least this far from the clear way (its middle to the line). */
export const CLEAR = 1.65;
/** The last gate stands at least this far before the pad, so the way down to it is a gentle one. */
export const PAD_RUN = 9;
export const PAD = { half: 1.7, height: 1.2 } as const;
/** A current of air: up is the stronger (it only helps), down the weaker (both thrusters still climb through it). */
export const WIND = { up: -3.4, down: 2.6 } as const;
/** The rocks' corners are rounded by this much, in the picture and in what the rocket meets. */
export const ROUND = 0.28;

/** Meeting a rock faster than this is a knock: the rocket bounces back and the flight is no longer a clean one. */
export const BUMP_SPEED = 1.6;
const BOUNCE = 0.45;
const MIN_BOUNCE = 1.3;
const BUMP_GAP_MS = 350;
/** Touching the pad no faster than this is a gentle landing. */
export const SOFT_LANDING = 3;
/** On the grass the rocket loses this share of its sideways speed every step. */
const GRASS_GRIP = 0.9;

export const POINTS = { firefly: 10, ring: 25, bloom: 20, star: 30, metre: 1, land: 50, soft: 50 } as const;
export const COMBO_MS = 2500;
export const MAX_MULTIPLIER = 5;
export const POWER_MS: Record<PowerKind, number> = { shield: 15000, magnet: 9000, double: 9000, lantern: 11000 };
/** The lantern's light reaches so far; the buds come up every so many cells beside the clear way, this far from it (so it takes leaning over to them), as far along as it will last. */
export const LANTERN = { reach: 2.1, every: 2.4, off: [1.75, 2.6], ahead: 24 } as const;
/** The falling stars of a long flight: how many, how far apart in time, after how many cells the first and each next fall begins, and how they fall. */
export const STARFALL = { stars: 12, everyMs: 750, first: 55, every: 160, vx: -0.45, vy: 1.7 } as const;
export const MAGNET_RADIUS = 3;
/** A firefly is caught within this of the rocket's middle: more than the drawings touch, on purpose. */
export const CATCH = 0.85;
/** After a shield breaks no burr can hurt the rocket for this long. */
export const SAFE_MS = 1300;
/** How much closer than the drawings a burr must come: a near miss is a miss. */
const FORGIVE = 0.1;

const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n));

export function createGame(cfg: GameConfig): GameState {
  const y = WORLD_H - ROCKET_R;
  const s: GameState = {
    cfg, status: 'playing', cause: null, crashId: -1,
    rng: cfg.seed | 0, tick: 0, timeMs: 0,
    x: START_X, y, vx: 0, vy: 0, tilt: 0, w: 0, left: false, right: false,
    far: START_X, grounded: true,
    rocks: [], burrs: [], winds: [], items: [], rings: [], blooms: [], pad: null,
    nextStarsAt: cfg.mode === 'endless' ? STARFALL.first : Infinity, starsLeft: 0, nextStarMs: 0, starDice: { rng: (cfg.seed ^ 0x57a2) | 0 },
    guide: [{ x: 0, y }, { x: START_X, y }],
    nextId: 1,
    nextGateX: FIRST_GATE, prevGate: { x: START_X, y: WORLD_H - 3.5 }, spawnDone: false,
    nextPowerAt: cfg.powerEvery * 0.5,
    score: 0, fireflies: 0, ringsDone: 0, metres: 0,
    bumps: 0, bumpAtMs: -1e9, hurt: 0, softLanding: false, powerUpsUsed: 0, powersDue: [],
    combo: 0, maxCombo: 0, comboUntilMs: 0,
    power: { shield: 0, magnet: 0, double: 0, lantern: 0 },
    powerFrom: { shield: 0, magnet: 0, double: 0, lantern: 0 },
    safeUntilMs: 0, clearByMs: 0, spare: 0,
  };
  // the first gates stand before the first step, so the course shows behind the start panel
  lay(s);
  return s;
}

/** The boosts the Rocket sells for an endless run (D-174): power-ups of its own from the start, and one more chance. */
export const BOOSTS: readonly BoostKind[] = ['shield', 'magnet', 'double', 'chance'];

/**
 * A run's boosts, put in before its first step (D-174): a power-up runs from the start for its usual time, as if it had
 * been picked up on the starting line (it is not counted as picked up); one more chance forgives the first crash, as a shield would. Nothing
 * else of the run changes: the same course for the same seed.
 */
export function applyBoosts(s: GameState, boosts: readonly BoostKind[]): void {
  for (const b of boosts) {
    if (b === 'chance') s.spare++;
    else if (b === 'shield' || b === 'magnet' || b === 'double') {
      s.power[b] = s.timeMs + POWER_MS[b];
      s.powerFrom[b] = s.timeMs;
    }
  }
}

/** How much longer a flight against the clock lasts for each step of help (ms): twice as much as in Dealuri, as a small child flies slower than it drives. */
export const HELP_TIME_MS = 20_000;
/** The help of a run (`help` steps of it, kit/help.ts), before its first step: a crash forgiven for each, and more time where there is a clock. */
export function helped(s: GameState, help: number): void {
  s.spare += help;
  if (help && s.cfg.timeLimitMs) s.cfg = { ...s.cfg, timeLimitMs: s.cfg.timeLimitMs + help * HELP_TIME_MS };
}

/** Which thrusters fire from now on. True when that changed. */
export function setThrust(s: GameState, left: boolean, right: boolean): boolean {
  if (s.left === left && s.right === right) return false;
  s.left = left;
  s.right = right;
  return true;
}

export const powerOn = (s: GameState, p: PowerKind) => s.power[p] > s.timeMs;
/** The share of a power-up still left (1 just taken, 0 gone). */
export function powerLeft(s: GameState, p: PowerKind): number {
  if (!powerOn(s, p)) return 0;
  return (s.power[p] - s.timeMs) / Math.max(1, s.power[p] - s.powerFrom[p]);
}

/** Where a burr is at `timeMs`: a mover bobs about its middle. */
export const burrY = (b: Burr, timeMs: number) => (b.amp ? b.cy + b.amp * Math.sin(b.phase + b.rate * (timeMs / 1000)) : b.cy);

/** The push of the air at `x`: 0 outside a current. */
export function windAt(s: GameState, x: number): number {
  for (const w of s.winds) if (x >= w.x0 && x <= w.x1) return w.ay;
  return 0;
}

/** How high the clear way is at `x` (see `GameState.guide`). */
export function guideY(s: GameState, x: number): number {
  const g = s.guide;
  if (x <= g[0]!.x) return g[0]!.y;
  for (let i = 1; i < g.length; i++) {
    const b = g[i]!;
    if (x > b.x) continue;
    const a = g[i - 1]!;
    return b.x === a.x ? b.y : a.y + ((b.y - a.y) * (x - a.x)) / (b.x - a.x);
  }
  return g[g.length - 1]!.y;
}

/**
 * One step of the flight model on a bare body: the lean, the thrusters' push along it, gravity and the air. No
 * walls, no grass: the simulation adds those, and the autopilot uses this to look a moment ahead.
 */
export function fly(b: Body, left: boolean, right: boolean, wind: number) {
  const turn = left !== right ? SPIN * (left ? 1 : -1) : -RIGHTING * b.tilt;
  b.w = (b.w + turn * DT) * (1 - SPIN_CALM * DT);
  b.tilt += b.w * DT;
  // (kept within half a turn each way, so „upright” is always the near way round)
  if (b.tilt > Math.PI) b.tilt -= Math.PI * 2; else if (b.tilt < -Math.PI) b.tilt += Math.PI * 2;
  const push = left && right ? THRUST.both : left || right ? THRUST.one : 0;
  b.vx += Math.sin(b.tilt) * push * DT;
  b.vy += (GRAVITY + wind - Math.cos(b.tilt) * push) * DT;
  const keep = 1 - DRAG * DT;
  b.vx *= keep;
  b.vy *= keep;
  b.x += b.vx * DT;
  b.y += b.vy * DT;
}

/* ---------- the course ---------- */

/** A gate's opening now (endless narrows it with the distance). */
function openNow(s: GameState, x: number): number {
  const { course, tighten, openMin } = s.cfg;
  return Math.max(openMin, course.open * (1 - tighten * (x / 100)));
}
/** Burrs in a stretch now (endless adds to them with the distance). */
function burrsNow(s: GameState, x: number): number {
  const { course, thicken } = s.cfg;
  return thicken ? Math.min(2, course.burrs + thicken * (x / 100)) : course.burrs;
}
/** A count from a number with a fraction: the whole part, and the rest as the chance of one more. */
function count(s: GameState, n: number): number {
  const whole = Math.floor(n);
  return whole + (rand(s) < n - whole ? 1 : 0);
}

/** The next power-up: each kind the run has comes once before any comes again (left to chance, a road with a shield and a magnet showed four magnets). */
function nextPower(s: GameState): PowerKind {
  if (!s.powersDue.length) s.powersDue = [...s.cfg.powerUps];
  return s.powersDue.splice(randInt(s, s.powersDue.length), 1)[0]!;
}

/**
 * What lies in a stretch of the clear way, from `a` to `b`: fireflies along the line, in its middle a power-up when
 * one is due or a ring by chance, and beside the line a current of air or burrs (never both: a push towards a burr
 * would not be fair). A burr stands CLEAR of the line, a mover even at the near end of its bob. The approach to the
 * pad has neither: the landing is the whole of that stretch's work.
 */
function layStretch(s: GameState, a: Point, b: Point, approach = false) {
  const { cfg } = s;
  const c = cfg.course;
  const len = b.x - a.x;
  if (len < 3) return;
  const at = (t: number): Point => ({ x: a.x + len * t, y: a.y + (b.y - a.y) * t });

  let windy = false;
  if (!approach && len >= 4.5 && rand(s) < c.wind) {
    windy = true;
    s.winds.push({ id: s.nextId++, x0: a.x + 0.8, x1: b.x - 0.8, ay: rand(s) < 0.5 ? WIND.up : WIND.down });
  }

  let middle = false;
  if (cfg.powerUps.length && a.x >= s.nextPowerAt) {
    middle = true;
    const p = at(0.5);
    s.items.push({ id: s.nextId++, kind: 'power', power: nextPower(s), x: p.x, y: p.y, bornMs: s.timeMs });
    s.nextPowerAt = a.x + cfg.powerEvery * (0.8 + rand(s) * 0.4);
  } else if (rand(s) < c.rings) {
    middle = true;
    const p = at(0.5);
    s.rings.push({ id: s.nextId++, x: p.x, y: p.y, state: 0 });
  }

  const flies = Math.min(4, count(s, c.fireflies));
  const beside = [0.2, 0.8, 0.34, 0.66];
  for (let i = 0; i < flies; i++) {
    const p = at(middle ? beside[i]! : (i + 1) / (flies + 1));
    s.items.push({ id: s.nextId++, kind: 'firefly', x: p.x, y: p.y, bornMs: s.timeMs });
  }

  if (windy || approach) return;
  // straight up or down from a sloping line, the clear distance is that much longer
  const clear = CLEAR * Math.hypot(1, (b.y - a.y) / len);
  const burrs = count(s, burrsNow(s, a.x));
  for (let k = 0; k < burrs; k++) {
    const p = at((k === 0 ? 0.28 : 0.58) + rand(s) * 0.16);
    // the room above and below the line, past the clear distance, for a burr's middle
    const edge = BURR_R + 0.35;
    const above = p.y - clear - edge;
    const below = WORLD_H - edge - (p.y + clear);
    let side = rand(s) < 0.5 ? -1 : 1;
    if ((side < 0 ? above : below) < 0) side = -side;
    const room = side < 0 ? above : below;
    const moves = rand(s);
    const spread = rand(s);
    const phase = rand(s) * Math.PI * 2;
    const rate = 1.6 + rand(s) * 1.2;
    if (room < 0) continue;
    const amp = moves < c.movers && room >= 0.8 ? Math.min(1.3, room / 2) : 0;
    s.burrs.push({ id: s.nextId++, x: p.x, cy: p.y + side * (clear + amp + spread * (room - amp * 2)), amp, phase, rate: amp ? rate : 0 });
  }
}

/** The next gate: its rocks, the stretch that leads to it, and the clear way through its opening. */
function layGate(s: GameState) {
  const c = s.cfg.course;
  const x = s.nextGateX;
  const open = openNow(s, x);
  let shape = c.shapes[randInt(s, c.shapes.length)]!;
  const half = 0.6 + rand(s) * 0.45;
  const cy = clamp(s.prevGate.y + (rand(s) * 2 - 1) * SWING, open / 2 + 0.7, WORLD_H - open / 2 - 0.9);
  const top = cy - open / 2;
  const bottom = cy + open / 2;
  const thick = 1.1 + rand(s) * 0.7;
  const rock = (rooted: Rock['rooted'], y0: number, y1: number) => s.rocks.push({ id: s.nextId++, rooted, x0: x - half, x1: x + half, y0, y1 });

  // a rock in the air hangs on the far side of the opening from the sky's middle; where it has no room it stands on the grass
  const low = cy < WORLD_H / 2;
  const f0 = low ? bottom : Math.max(1.2, top - thick);
  const f1 = low ? Math.min(WORLD_H - 1.6, bottom + thick) : top;
  if (shape === 'float' && f1 - f0 < 0.8) shape = 'floor';

  if (shape === 'float') rock('none', f0, f1);
  else {
    if (shape === 'both') rock('roof', 0, top);
    rock('floor', bottom, WORLD_H);
  }

  const a = s.guide[s.guide.length - 1]!;
  const b = { x: x - half - 0.5, y: cy };
  layStretch(s, a, b);
  s.guide.push(b, { x: x + half + 0.5, y: cy });
  if (rand(s) < 0.6) s.items.push({ id: s.nextId++, kind: 'firefly', x, y: cy, bornMs: s.timeMs });

  s.prevGate = { x, y: cy };
  s.nextGateX = x + c.gap;
}

/** The end of a course: the pad, and the clear way down to it. */
function layPad(s: GameState, x: number) {
  const top = WORLD_H - PAD.height;
  s.pad = { x, top, half: PAD.half };
  const a = s.guide[s.guide.length - 1]!;
  const over = { x: x - 1.4, y: top - ROCKET_R - 1 };
  layStretch(s, a, over, true);
  s.guide.push(over, { x, y: top - ROCKET_R });
  s.spawnDone = true;
}

/** Lays the course as far ahead as the rocket can see. */
function lay(s: GameState) {
  const { goal } = s.cfg;
  while (!s.spawnDone && s.nextGateX < s.far + SPAWN_AHEAD) {
    if (goal?.kind === 'pad' && s.nextGateX > goal.cells - PAD_RUN) layPad(s, goal.cells);
    else layGate(s);
  }
}

/* ---------- a step ---------- */

/**
 * The rocket against a rock: a circle against a box with rounded corners. Returns how fast the rocket was going into
 * the rock (-1 when they do not touch), after moving it out and turning it back: a knock bounces, a brush only stops.
 */
function meet(s: GameState, r: Rock): number {
  // the box's core (shrunk by the rounding; an end fixed to the grass or the sky has none) against a circle that much larger
  const x0 = r.x0 + ROUND;
  const x1 = r.x1 - ROUND;
  const y0 = r.rooted === 'roof' ? r.y0 - 1 : r.y0 + ROUND;
  const y1 = r.rooted === 'floor' ? r.y1 + 1 : r.y1 - ROUND;
  const reach = ROCKET_R + ROUND;
  const dx = s.x - clamp(s.x, x0, x1);
  const dy = s.y - clamp(s.y, y0, y1);
  const d = Math.hypot(dx, dy);
  if (d >= reach) return -1;
  let nx: number;
  let ny: number;
  let depth: number;
  if (d > 1e-6) {
    nx = dx / d; ny = dy / d; depth = reach - d;
  } else {
    // the middle is inside the core: out by the nearest side
    const sides = [[s.x - x0, -1, 0], [x1 - s.x, 1, 0], [s.y - y0, 0, -1], [y1 - s.y, 0, 1]] as const;
    const near = sides.reduce((m, side) => (side[0] < m[0] ? side : m));
    nx = near[1]; ny = near[2]; depth = near[0] + reach;
  }
  s.x += nx * depth;
  s.y += ny * depth;
  const into = -(s.vx * nx + s.vy * ny);
  if (into > 0) {
    const back = into > BUMP_SPEED ? Math.max(MIN_BOUNCE, into * BOUNCE) : 0;
    s.vx += nx * (into + back);
    s.vy += ny * (into + back);
  }
  return into;
}

/** A catch (a firefly, a ring) in the combo: returns the multiplier it earned. */
function chain(s: GameState): number {
  const multiplier = s.combo && s.timeMs <= s.comboUntilMs ? Math.min(MAX_MULTIPLIER, s.combo + 1) : 1;
  s.combo = multiplier;
  s.maxCombo = Math.max(s.maxCombo, multiplier);
  s.comboUntilMs = s.timeMs + COMBO_MS;
  return multiplier;
}

function knock(s: GameState, ev: RocketEvent[], speed: number) {
  if (s.timeMs - s.bumpAtMs < BUMP_GAP_MS) return;
  s.bumpAtMs = s.timeMs;
  s.bumps++;
  if (s.combo) { s.combo = 0; ev.push({ type: 'comboEnd' }); }
  ev.push({ type: 'bump', x: s.x, y: s.y, speed });
}

/** Buds come up beside the clear way ahead, now over it and now under it, wherever there is open air. */
function plant(s: GameState) {
  const end = Math.min(s.x + LANTERN.ahead, s.guide[s.guide.length - 1]!.x, s.pad ? s.pad.x - 5 : Infinity);
  let side = s.y > WORLD_H / 2 ? -1 : 1;
  let k = 0;
  const open = (x: number, y: number) => y > 0.8 && y < WORLD_H - 0.8 && !s.rocks.some((r) => x > r.x0 - 0.6 && x < r.x1 + 0.6 && y > r.y0 - 0.6 && y < r.y1 + 0.6);
  for (let x = s.x + 3; x < end; x += LANTERN.every, k++) {
    const off = LANTERN.off[k % 2]!;
    const way = guideY(s, x);
    const at = [side, -side].map((d) => way + d * off).find((y) => open(x, y));
    side = -side;
    if (at !== undefined) s.blooms.push({ id: s.nextId++, x, y: at, bornMs: s.timeMs, openMs: 0 });
  }
}

/** The lantern: every bud and every burr in its light opens. */
function shine(s: GameState, ev: RocketEvent[]) {
  while (s.blooms.length && s.blooms[0]!.x < s.far - KEEP_BEHIND) s.blooms.shift();
  if (!powerOn(s, 'lantern')) return;
  const opens = (x: number, y: number) => {
    const multiplier = chain(s);
    const points = POINTS.bloom * multiplier * (powerOn(s, 'double') ? 2 : 1);
    s.score += points;
    ev.push({ type: 'bloom', x, y, points, multiplier });
  };
  for (const b of s.blooms) if (!b.openMs && Math.hypot(b.x - s.x, b.y - s.y) < LANTERN.reach) { b.openMs = s.timeMs; opens(b.x, b.y); }
  for (let i = s.burrs.length - 1; i >= 0; i--) {
    const b = s.burrs[i]!;
    const y = burrY(b, s.timeMs);
    if (Math.hypot(b.x - s.x, y - s.y) >= LANTERN.reach) continue;
    s.burrs.splice(i, 1);
    s.blooms.push({ id: b.id, x: b.x, y, bornMs: 0, openMs: s.timeMs });
    opens(b.x, y);
  }
}

/** Stars that fall across the sky ahead of him, one after another; one not caught is just a star that fell. */
function starfall(s: GameState, ev: RocketEvent[]) {
  if (s.far - START_X >= s.nextStarsAt) {
    s.nextStarsAt = s.far - START_X + STARFALL.every;
    s.starsLeft = STARFALL.stars;
    s.nextStarMs = s.timeMs;
    ev.push({ type: 'starfall' });
  }
  if (!s.starsLeft || s.timeMs < s.nextStarMs) return;
  s.starsLeft--;
  s.nextStarMs = s.timeMs + STARFALL.everyMs;
  s.items.push({ id: s.nextId++, kind: 'star', x: s.x + 2 + rand(s.starDice) * 6, y: -0.4, bornMs: s.timeMs });
}

/** One step of the simulation. Returns what happened, for the picture and the sound. */
export function tick(s: GameState): RocketEvent[] {
  const ev: RocketEvent[] = [];
  if (s.status !== 'playing') return ev;
  const { cfg } = s;
  s.tick++;
  s.timeMs += STEP_MS;

  // power-ups that ran out, and a combo that did
  for (const p of ALL_POWERS) {
    if (s.power[p] && s.power[p] <= s.timeMs) { s.power[p] = 0; if (p === 'lantern') s.blooms = s.blooms.filter((b) => b.openMs); ev.push({ type: 'powerEnd', power: p }); }
  }
  // by the lantern no burr stings: a shield is kept whole until its light is out
  if (s.power.lantern && s.power.shield) { s.power.shield += STEP_MS; s.powerFrom.shield += STEP_MS; }
  if (s.combo && s.timeMs > s.comboUntilMs) { s.combo = 0; ev.push({ type: 'comboEnd' }); }

  // the flight
  fly(s, s.left, s.right, windAt(s, s.x));
  s.grounded = false;

  // the sky's top, the way back, and past the pad: soft edges that only stop the rocket
  if (s.y < ROCKET_R) { s.y = ROCKET_R; if (s.vy < 0) s.vy = 0; }
  const back = Math.max(ROCKET_R, s.far - BACK);
  if (s.x < back) { s.x = back; if (s.vx < 0) s.vx = 0; }
  const pad = s.pad;
  if (pad && s.x > pad.x + pad.half + 1.2) { s.x = pad.x + pad.half + 1.2; if (s.vx > 0) s.vx = 0; }

  // the rocks
  for (const r of s.rocks) {
    const into = meet(s, r);
    if (into > BUMP_SPEED) knock(s, ev, into);
  }

  // the pad: its top is the landing, its sides are a rock's
  if (pad) {
    const over = Math.abs(s.x - pad.x) <= pad.half;
    if (over && s.y >= pad.top - ROCKET_R && s.vy >= 0) {
      const speed = s.vy;
      s.y = pad.top - ROCKET_R;
      s.vx = 0;
      s.vy = 0;
      s.grounded = true;
      const soft = speed <= SOFT_LANDING;
      s.softLanding = soft;
      if (!soft) knock(s, ev, speed);
      const points = POINTS.land + (soft ? POINTS.soft : 0);
      s.score += points;
      s.far = pad.x;
      ev.push({ type: 'land', soft, x: s.x, y: pad.top, points }, { type: 'win' });
      s.status = 'won';
      return ev;
    }
    if (!over) {
      const into = meet(s, { id: 0, rooted: 'floor', x0: pad.x - pad.half, x1: pad.x + pad.half, y0: pad.top, y1: WORLD_H });
      if (into > BUMP_SPEED) knock(s, ev, into);
    }
  }

  // the grass: always a safe place to come down
  if (s.y >= WORLD_H - ROCKET_R) {
    s.y = WORLD_H - ROCKET_R;
    if (s.vy > 0) s.vy = 0;
    s.vx *= GRASS_GRIP;
    s.grounded = true;
  }

  // how far, a point a cell, and the course ahead
  if (s.x > s.far) s.far = pad ? Math.min(s.x, pad.x) : s.x;
  const metres = Math.floor(s.far - START_X);
  if (metres > s.metres) { s.score += (metres - s.metres) * POINTS.metre; s.metres = metres; }
  lay(s);
  const behind = s.far - KEEP_BEHIND;
  if (s.rocks.length && s.rocks[0]!.x1 < behind) s.rocks = s.rocks.filter((r) => r.x1 >= behind);
  if (s.winds.length && s.winds[0]!.x1 < behind) s.winds = s.winds.filter((w) => w.x1 >= behind);
  if (s.rings.length && s.rings[0]!.x < behind) s.rings = s.rings.filter((r) => r.x >= behind);
  while (s.guide.length > 2 && s.guide[1]!.x < behind) s.guide.shift();

  starfall(s, ev);
  shine(s, ev);

  // gather
  const double = powerOn(s, 'double') ? 2 : 1;
  const magnet = powerOn(s, 'magnet');
  for (let i = s.items.length - 1; i >= 0; i--) {
    const it = s.items[i]!;
    if (it.kind === 'star') { it.x += STARFALL.vx * DT; it.y += STARFALL.vy * DT; }
    if (it.x < behind || it.y > WORLD_H) { s.items.splice(i, 1); continue; }
    const mx = s.x - it.x;
    const my = s.y - it.y;
    let d = Math.hypot(mx, my);
    if (magnet && it.kind !== 'power' && d < MAGNET_RADIUS && d > 0.01) {
      const pull = Math.min(d, 9 * DT);
      it.x += (mx / d) * pull;
      it.y += (my / d) * pull;
      d -= pull;
    }
    if (d > CATCH) continue;
    s.items.splice(i, 1);
    if (it.kind === 'power') {
      const p = it.power!;
      s.power[p] = s.timeMs + POWER_MS[p];
      s.powerFrom[p] = s.timeMs;
      s.powerUpsUsed++;
      if (p === 'lantern') plant(s);
      ev.push({ type: 'power', power: p, x: it.x, y: it.y });
      continue;
    }
    const multiplier = chain(s);
    if (it.kind === 'star') {
      const points = POINTS.star * multiplier * double;
      s.score += points;
      ev.push({ type: 'star', x: it.x, y: it.y, points, multiplier });
      continue;
    }
    const points = POINTS.firefly * multiplier * double;
    s.score += points;
    s.fireflies++;
    ev.push({ type: 'firefly', x: it.x, y: it.y, points, multiplier });
  }

  // rings: through, or past
  for (const ring of s.rings) {
    if (ring.state !== 0 || s.x < ring.x) continue;
    if (Math.abs(s.y - ring.y) < RING_R - 0.12) {
      ring.state = 1;
      const multiplier = chain(s);
      const points = POINTS.ring * multiplier * double;
      s.score += points;
      s.ringsDone++;
      ev.push({ type: 'ring', x: ring.x, y: ring.y, points, multiplier });
    } else {
      ring.state = -1;
      ev.push({ type: 'ringMiss', x: ring.x, y: ring.y });
    }
  }

  // burrs
  const safe = s.timeMs < s.safeUntilMs;
  for (let i = s.burrs.length - 1; i >= 0; i--) {
    const b = s.burrs[i]!;
    if (b.x < behind) { s.burrs.splice(i, 1); continue; }
    const by = burrY(b, s.timeMs);
    const dx = s.x - b.x;
    const dy = s.y - by;
    const d = Math.hypot(dx, dy);
    if (d >= ROCKET_R + BURR_R - FORGIVE) continue;
    // let through: the mercy lasts until the rocket is clear of it again (it can stand still in the air, so not for ever)
    if (safe) { s.safeUntilMs = Math.max(s.safeUntilMs, Math.min(s.timeMs + 2 * STEP_MS, s.clearByMs)); continue; }
    // the last thing asked for came in this very step: that is what counts
    if (goalMet(s)) break;
    if (powerOn(s, 'shield') || s.spare > 0) {
      // the shield takes the bump first; one more chance (D-174) is kept for a bump with no shield on
      const spare = !powerOn(s, 'shield');
      if (spare) s.spare--; else s.power.shield = 0;
      s.hurt++;
      s.safeUntilMs = s.timeMs + SAFE_MS;
      s.clearByMs = s.timeMs + SAFE_MS * 2;
      s.burrs.splice(i, 1);
      // thrown clear, the way it came from
      const n = d > 0.01 ? 1 / d : 0;
      s.vx = dx * n * 3;
      s.vy = dy * n * 3 - 1;
      if (s.combo) { s.combo = 0; ev.push({ type: 'comboEnd' }); }
      if (spare) ev.push({ type: 'shieldBreak', x: b.x, y: by, spare });
      else ev.push({ type: 'shieldBreak', x: b.x, y: by }, { type: 'powerEnd', power: 'shield' });
      break;
    }
    s.status = 'lost';
    s.cause = 'burr';
    s.crashId = b.id;
    ev.push({ type: 'crash', cause: 'burr', x: (b.x + s.x) / 2, y: (by + s.y) / 2 }, { type: 'lose', cause: 'burr' });
    return ev;
  }

  if (goalMet(s)) { s.status = 'won'; ev.push({ type: 'win' }); return ev; }
  if (cfg.timeLimitMs && s.timeMs >= cfg.timeLimitMs) {
    s.status = 'lost';
    s.cause = 'time';
    ev.push({ type: 'lose', cause: 'time' });
  }
  return ev;
}

/** The goals that are a count. A course with a pad is won by landing on it (see `tick`). */
export function goalMet(s: GameState): boolean {
  const g = s.cfg.goal;
  if (!g) return false;
  switch (g.kind) {
    case 'pad': return false;
    case 'fireflies': return s.fireflies >= g.count;
    case 'rings': return s.ringsDone >= g.count;
    case 'score': return s.score >= g.score;
  }
}
