import { rand, randInt } from '../../kit/rng';
import type { BoostKind } from '../../kit/types';
import { ALL_POWERS } from './types';
import type { Body, GameConfig, GameState, HillsEvent, Land, PowerKind, Shape } from './types';

/** The simulation's fixed step: 60 a second, whatever the display's rate (the picture is drawn in between). */
export const STEP_MS = 1000 / 60;
const DT = STEP_MS / 1000;
/** The car's own motion takes two smaller steps inside each: springs this stiff need them to stay calm. */
const SUB = 2;
const H = DT / SUB;

/** The land's surface is a height every `DX` cells, joined by straight lines. */
export const DX = 0.2;
/** Where the car stands at the start, and how long the flat is that it starts on. */
export const START_X = 4;
const START_FLAT = 9;

/**
 * The car, in cells about the middle of its body (x forward, y down): the body's box, where the two wheels hang, how
 * far a spring lets a wheel drop and how far it can be pushed in.
 */
export const CAR = { half: 0.95, top: -0.3, bottom: 0.28, roof: -0.62, wheelX: 0.62, mountY: 0.1, droop: 0.44, travel: 0.3, wheelR: 0.36 } as const;

/*
 * The driving model, in cells and seconds; the car weighs 1. Each wheel hangs on a spring under the body and pushes
 * along the land where it touches: the gas drives both wheels (less the faster they turn, so the car has a top
 * speed), the brake holds them, then backs the car up. The grip is what the wheel's weight allows. In the air the
 * pedals turn the body instead (gas lifts the nose, brake drops it) and the car is drawn gently towards the lie of
 * the land under it, so a jump with no pedal lands on its wheels.
 */
export const GRAVITY = 12;
const INERTIA = 0.42;
const SPRING = 55;
const DAMP = 6;
/** Past its travel a spring turns hard, and no push is ever more than `PUSH_MAX`. */
const STOP = 500;
const PUSH_MAX = 220;
const GRIP = 1.3;
export const ENGINE = 8;
export const TOP_SPEED = 9;
const BRAKE = 3.5;
const BACK_SPEED = 3;
const ROLL = 0.25;
/** Mud holds a wheel back; a strip of arrows pushes it on. */
const MUD = 2;
const BOOST = 7;
/** The pedals' turn in the air, the pull towards the land's lie, and what calms a spin. */
const AIR_TURN = 7.5;
const AIR_LEVEL = 0.9;
const AIR_CALM = 1.2;
/**
 * On the land the gas lifts the nose for as long as the engine pulls (D-154): strong
 * enough that the gas held down on flat land has the car over on its back in about four seconds.
 */
const KICK = 2.8;
/**
 * A car that stands on its tail (or its nose) is past the point where its weight would bring it back: it stood there like
 * a post, both pedals dead, until the drive was lost. Once it has reared (`REARED`) its heavy nose comes down as soon as
 * the pedal that put it there is let go, from any lean short of lying on its back: this turn, from `from` radians off
 * the land's lie, whole at `full`, and fading from `past` to nothing at `gone`. With the pedal still held it goes on over.
 */
const FALL_BACK = { turn: 8, from: 0.8, full: 1.1, past: 1.75, gone: 2.05 } as const;
/**
 * A car that creeps over the lip of a ramp tips off it nose first, and nothing in the child's hands could stop it. Its
 * heavy tail slows that fall: while it hangs by the lip, its nose `from` radians under the land `ahead` of it, a turn on
 * forwards dies away this fast (a second), unless the brake is held: whole up to `slow` cells a second, not at all from
 * `gone` on, where the car clears the lip as it always did.
 */
const LIP = { ahead: 1.4, from: 0.2, calm: 10, slow: 2.4, gone: 3.2 } as const;
/**
 * A steadier car (`Body.calm`, the help after losing a level over and over): for each step
 * of it the gas lifts the nose less and turns the car less in the air, and the car is drawn harder to the land's lie and
 * spins less. One more chance alone was no help there: a small child spent all four on the same slope.
 */
const EASY = { kick: 0.18, turn: 0.2, level: 2.5, calm: 1 } as const;
const AIR_DRAG = 0.12;
/** The body against the land: a hard, dull contact with some rub. */
const HULL_SPRING = 320;
const HULL_DAMP = 14;
const HULL_RUB = 6;
const HULL_GRIP = 0.5;
const SPIN_MAX = 9;
const SPEED_MAX = 14;

/** The points of the body that can touch the land: its four corners and belly, and (last two) its roof. */
const HULL: ReadonlyArray<readonly [number, number, boolean]> = [
  [-0.9, 0.26, false], [0.9, 0.26, false], [0, 0.3, false],
  [-0.95, -0.2, false], [0.95, -0.16, false],
  [-0.42, -0.6, true], [0.32, -0.62, true],
];

/** How far above the land the middle of the car rides when it stands still. */
export const RIDE = CAR.mountY + CAR.droop - GRAVITY / (2 * SPRING) + CAR.wheelR;

/** How far ahead of the car the land is laid, and how much is kept behind it. */
export const SPAWN_AHEAD = 30;
const KEEP_BEHIND = 34;
/** How far back from its furthest point the car may drive. */
export const BACK = 24;
/** The finish: the flat before the line is at least this long, and the land runs on this far past it. */
const FINISH_FLAT = 6;
const FINISH_REACH = 24;
const RUN_OFF = 14;

/** A knock is told when something meets the land faster than this, at most once per `THUD_GAP_MS`. */
export const THUD_SPEED = 3.4;
const THUD_GAP_MS = 260;
/** A jump counts when the whole car was in the air this long and came down on a wheel. */
export const JUMP_MS = 450;
/** Where jumps are what the level asks for, every hop off a ramp that can be seen is one: at 450 ms a car at full gas flew off nearly three ramps for each jump counted, and a careful one never finished. */
export const ASKED_JUMP_MS = 280;
/**
 * From this far off the land's lie, and as far from level (`tip`, the cosine: the lip of a ramp has the land fall away
 * under a car that drives well), the car has reared up on its tail or its nose; under `down` it is on its wheels again.
 */
const REARED = { up: 1.15, tip: 0.6, down: 0.4 } as const;
/**
 * How often an endless run's car gets its nose down by itself at one hill (`hill` cells without getting on); the next
 * time it goes over. Every hill can be climbed from its foot, so this ends a run only where the gas is held again and
 * again. On a level, and on a calm run (D-233), the nose comes down each time.
 */
const RESCUES = { times: 2, hill: 8 } as const;
/** The drive is lost after this long on the roof, or this long standing still on its nose, its tail or its belly. */
export const ROOF_MS = 600;
export const STUCK_MS = 1500;

export const POINTS = { acorn: 10, golden: 50, metre: 1, jump: 20, finish: 50 } as const;
/** A combo lasts this long after a catch; the multiplier stops at this. */
export const COMBO_MS = 2500;
export const MAX_MULTIPLIER = 5;
export const POWER_MS: Record<PowerKind, number> = { shield: 20000, magnet: 9000, double: 9000, balloon: 8000 };
/** Under the balloons the car floats `up` cells over the land, `reach` higher with the gas and lower with the brake, at its own steady `pace`; for the last `down` ms they let it down. */
export const BALLOON = { up: 2, reach: 1.25, pace: 6.4, down: 1400 } as const;
/** Once down again, nothing is lost for `safe` ms, and for `steady` ms the car stands as firm as with all the help there is (`steady`): the hands were at the balloons a moment ago. */
export const LANDED = { safe: 3000, steady: 4000 } as const;
/** The acorns in the air: how far apart they hang, how far up and down their line winds, and from how far one is caught there (slow hands follow the line too). */
const SKY = { every: 2.1, wave: 1.1, turn: 2.7, reach: 1.4 } as const;
export const MAGNET_RADIUS = 3.2;
/** An acorn is caught within this of the car's middle: more than the drawings touch, on purpose. */
export const CATCH = 0.9;
/** How high over the land an acorn hangs: where the middle of the car passes. */
const ACORN_UP = 0.8;
/** After a shield rights the car it cannot be lost for this long. */
export const SAFE_MS = 1500;

/**
 * The springs (D-285): a jump in the air for `air` ms that has both wheels down within `both` ms winds them a turn, `most` at
 * most. Let go, they throw the car up at `up` cells a second by the turns wound, and on at no less than `on`, `more` faster than it was; a leap
 * lands itself, rolling on at no less than `roll` along the land while it settles (`settle` ms, unless the child brakes), winds nothing, and the car stands firm for `steady` ms after it.
 * What it flies over, within `pull` cells, hops up after it.
 */
export const SPRINGS = { air: 240, both: 600, most: 2, up: [0, 6.6, 8.6], on: 5, more: 1.2, steady: 4000, roll: 6.5, settle: 250, pull: 4.2, beat: 160 } as const;
/** Acorns hung for a leap: a row of `n` every `every` cells or so, their middle `up` cells over the land. */
const HIGH = { every: 34, n: 3, up: 2.8 } as const;
/**
 * By every third of these rows, in endless and in the third world's drives with ramps enough to wind two turns, a cloud with `n` more (the middle one golden), their middle `up` cells over the
 * land: more than one turn reaches, and within `pull` of the car thrown up by two. What a second turn is kept for.
 * `from`: so many cells before it is the place to leap: at 4 to 8 cells a second such a leap takes three or four of the five, also a little late.
 */
export const CLOUD = { every: 3, n: 5, up: 4.9, pull: 1.3, from: 5.5 } as const;

const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n));

const HIGH_FROM = START_X + 20;

/* ---------- the land ---------- */

/** Where the land ends, for now. */
export const landEnd = (land: Land) => land.x0 + (land.ys.length - 1) * DX;

/** The land's height at `x`. */
export function groundAt(land: Land, x: number): number {
  const ys = land.ys;
  const f = (x - land.x0) / DX;
  if (f <= 0) return ys[0]!;
  const last = ys.length - 1;
  if (f >= last) return ys[last]!;
  const i = Math.floor(f);
  return ys[i]! + (ys[i + 1]! - ys[i]!) * (f - i);
}

/** How the land lies about `x`, as an angle (negative uphill), taken over the car's wheels. */
export function lieAt(land: Land, x: number): number {
  return Math.atan2(groundAt(land, x + CAR.wheelX) - groundAt(land, x - CAR.wheelX), CAR.wheelX * 2);
}

/** What the surface is at `x`. */
export function surfaceAt(land: Land, x: number): 'mud' | 'boost' | null {
  for (const p of land.patches) if (x >= p.x0 && x <= p.x1) return p.kind;
  return null;
}

// what `touch` found: how deep, and the way out of the land (a unit vector)
let DEEP = 0;
let NX = 0;
let NY = -1;

/** Whether a circle at (x, y) of radius `r` is in the land; sets `DEEP`, `NX`, `NY`. */
function touch(land: Land, x: number, y: number, r: number): boolean {
  const ys = land.ys;
  const gy = groundAt(land, x);
  if (y >= gy) {
    // its middle is under the surface: out is the surface's own normal there
    const dy = groundAt(land, x + DX * 0.5) - groundAt(land, x - DX * 0.5);
    const len = Math.hypot(DX, dy);
    NX = dy / len;
    NY = -DX / len;
    DEEP = r + (y - gy) * -NY;
    return true;
  }
  const i0 = Math.max(0, Math.floor((x - r - land.x0) / DX));
  const i1 = Math.min(ys.length - 2, Math.floor((x + r - land.x0) / DX));
  let best = r * r;
  let ex = 0;
  let ey = 0;
  let found = false;
  for (let i = i0; i <= i1; i++) {
    const ax = land.x0 + i * DX;
    const ay = ys[i]!;
    const dy = ys[i + 1]! - ay;
    const t = clamp(((x - ax) * DX + (y - ay) * dy) / (DX * DX + dy * dy), 0, 1);
    const qx = x - (ax + DX * t);
    const qy = y - (ay + dy * t);
    const d2 = qx * qx + qy * qy;
    if (d2 < best) { best = d2; ex = qx; ey = qy; found = true; }
  }
  if (!found) { DEEP = 0; return false; }
  const d = Math.sqrt(best);
  if (d < 1e-6) { NX = 0; NY = -1; } else { NX = ex / d; NY = ey / d; }
  DEEP = r - d;
  return true;
}

/** Where wheel `i` (0 rear, 1 front) is now, for the picture. */
export function wheelAt(b: Body, i: 0 | 1, out: { x: number; y: number }): void {
  const cos = Math.cos(b.a);
  const sin = Math.sin(b.a);
  const lx = i ? CAR.wheelX : -CAR.wheelX;
  const ly = CAR.mountY + CAR.droop - Math.min(CAR.travel, i ? b.c1 : b.c0);
  out.x = b.x + cos * lx - sin * ly;
  out.y = b.y + sin * lx + cos * ly;
}

/* ---------- the car ---------- */

/** The lie of the land with its bumps smoothed away: what a car under balloons floats over. */
export const softGround = (land: Land, x: number): number => (groundAt(land, x - 1) + groundAt(land, x + 0.5) + groundAt(land, x + 2) + groundAt(land, x + 3.5)) / 4;

/**
 * One step of the driving model on a bare body: springs, wheels, the body against the land, gravity, the pedals. No
 * acorns, no goals: the simulation adds those, and the autopilot uses this to look a moment ahead. `pedal` is 1 for
 * the gas, -1 for the brake, 0 for neither.
 */
export function drive(b: Body, land: Land, pedal: number): void {
  let hit = 0;
  for (let k = 0; k < SUB; k++) hit = Math.max(hit, substep(b, land, pedal));
  b.hit = hit;
}

function substep(b: Body, land: Land, pedal: number): number {
  const calm = b.calm ?? 0;
  const cos = Math.cos(b.a);
  const sin = Math.sin(b.a);
  let fx = -AIR_DRAG * b.vx;
  let fy = GRAVITY - AIR_DRAG * b.vy;
  let turn = 0;
  let hit = 0;
  let wheels = 0;
  // how hard the engine is pulling, summed over the wheels on the land
  let drive = 0;

  for (let i = 0; i < 2; i++) {
    const lx = i ? CAR.wheelX : -CAR.wheelX;
    // where the spring hangs from, then the wheel at the spring's full length, both from the car's middle
    const mx = cos * lx - sin * CAR.mountY;
    const my = sin * lx + cos * CAR.mountY;
    const prev = i ? b.c1 : b.c0;
    let comp = 0;
    if (touch(land, b.x + mx - sin * CAR.droop, b.y + my + cos * CAR.droop, CAR.wheelR) && DEEP > 0) {
      const nx = NX;
      const ny = NY;
      // how far in the spring is pushed: the depth, measured along the spring
      const along = Math.max(0.4, nx * sin - ny * cos);
      comp = Math.min(DEEP / along, CAR.travel + 0.3);
      let push = SPRING * comp + DAMP * ((comp - prev) / H) + (comp > CAR.travel ? STOP * (comp - CAR.travel) : 0);
      push = clamp(push, 0, PUSH_MAX);
      // where the wheel meets the land, from the car's middle
      const len = CAR.droop - Math.min(comp, CAR.travel);
      const rx = mx - sin * len - nx * CAR.wheelR;
      const ry = my + cos * len - ny * CAR.wheelR;
      // along the land, forward
      const tx = -ny;
      const ty = nx;
      const pvx = b.vx - b.w * ry;
      const pvy = b.vy + b.w * rx;
      const along2 = pvx * tx + pvy * ty;
      let pull = -ROLL * along2;
      if (pedal > 0) { const share = clamp(1 - along2 / TOP_SPEED, 0, 1.2); pull += ENGINE * share; drive += share; }
      else if (pedal < 0) pull -= along2 > 0.6 ? BRAKE : ENGINE * 0.7 * clamp(1 + along2 / BACK_SPEED, 0, 1.2);
      const surface = land.patches.length ? surfaceAt(land, b.x + rx) : null;
      if (surface === 'mud') pull -= MUD * along2;
      else if (surface === 'boost') pull += BOOST;
      const grip = GRIP * push;
      pull = clamp(pull, -grip, grip);
      const px = nx * push + tx * pull;
      const py = ny * push + ty * pull;
      fx += px;
      fy += py;
      turn += rx * py - ry * px;
      wheels++;
      if (prev === 0) hit = Math.max(hit, -(pvx * nx + pvy * ny));
    }
    if (i) { b.c1 = comp; b.g1 = comp > 0; } else { b.c0 = comp; b.g0 = comp > 0; }
  }

  // the body itself against the land
  let hull = false;
  let roof = false;
  for (const [lx, ly, top] of HULL) {
    const rx = cos * lx - sin * ly;
    const ry = sin * lx + cos * ly;
    const px = b.x + rx;
    const py = b.y + ry;
    const gy = groundAt(land, px);
    if (py <= gy) continue;
    const dy = groundAt(land, px + DX * 0.5) - groundAt(land, px - DX * 0.5);
    const len = Math.hypot(DX, dy);
    const nx = dy / len;
    const ny = -DX / len;
    const pvx = b.vx - b.w * ry;
    const pvy = b.vy + b.w * rx;
    const out = pvx * nx + pvy * ny;
    const push = clamp(HULL_SPRING * (py - gy) * -ny - HULL_DAMP * out, 0, PUSH_MAX);
    const slide = pvx * -ny + pvy * nx;
    const rub = clamp(-HULL_RUB * slide, -HULL_GRIP * push, HULL_GRIP * push);
    const qx = nx * push - ny * rub;
    const qy = ny * push + nx * rub;
    fx += qx;
    fy += qy;
    turn += rx * qy - ry * qx;
    hull = true;
    if (top) roof = true;
    hit = Math.max(hit, -out);
  }
  b.hull = hull;
  b.roof = roof;

  if (b.lift) {
    // the balloons hold it level over the land, at the height the pedals ask for, and the breeze takes it on
    const under = softGround(land, b.x);
    const want = under - RIDE - (BALLOON.up + BALLOON.reach * pedal) * b.lift;
    const goes = (softGround(land, b.x + 0.5) - softGround(land, b.x - 0.5)) * b.vx;
    fy += clamp(16 * (want - b.y) - 7 * (b.vy - goes), -20, 20) - GRAVITY;
    fx += 4 * (BALLOON.pace - b.vx);
    turn = turn * 0.2 + INERTIA * (30 * (clamp(b.vy * 0.06, -0.28, 0.28) - (b.a - Math.round(b.a / (Math.PI * 2)) * Math.PI * 2)) - 9 * b.w);
  } else if (wheels === 0) {
    // in the air the pedals turn the car, and it is drawn towards the lie of the land it will come down on; a car
    // that lies on the land with no wheel down can do neither
    if (!hull) {
      let off = lieAt(land, b.x + b.vx * 0.35) - b.a;
      off -= Math.round(off / (Math.PI * 2)) * Math.PI * 2;
      if (b.leap) turn += INERTIA * (38 * off - 9 * b.w);
      else turn += AIR_TURN * (1 - EASY.turn * calm) * (pedal > 0 ? -1 : pedal < 0 ? 1 : 0) + (AIR_LEVEL + EASY.level * calm) * off;
    }
    turn -= (AIR_CALM + EASY.calm * calm) * INERTIA * b.w;
  } else {
    // On the land the gas lifts the car's nose for as long as the engine pulls (D-154): held down, it tips the car over
    // backwards. Letting go lets the nose fall back, and the brake's own pull at the wheels puts it down sooner, so
    // driving is the balance of the two pedals.
    turn -= KICK * (1 - EASY.kick * calm) * (drive / wheels);
  }
  if (b.w > 0 && pedal >= 0 && (wheels || hull) && !roof && b.vx < LIP.gone) {
    const over = b.a - Math.max(0, lieAt(land, b.x + LIP.ahead));
    if (over > LIP.from) turn -= LIP.calm * INERTIA * b.w * Math.min(1, (over - LIP.from) / 0.3) * Math.min(1, (LIP.gone - b.vx) / (LIP.gone - LIP.slow));
  }
  if (b.reared && (wheels || hull) && !roof) {
    // (above 0 the nose is up, and the gas put it there; below 0 it stands on its nose, and that was the brake)
    const up = noseUp(b, land);
    const lean = Math.abs(up);
    if (lean > FALL_BACK.from && lean < FALL_BACK.gone) {
      const way = Math.sign(up);
      if (pedal !== way && !b.spent) turn += way * FALL_BACK.turn * Math.min(1, (lean - FALL_BACK.from) / (FALL_BACK.full - FALL_BACK.from), (FALL_BACK.gone - lean) / (FALL_BACK.gone - FALL_BACK.past));
      else if (!wheels || b.spent) turn -= way * KICK * (1 - EASY.kick * calm);
    }
  }

  b.vx = clamp(b.vx + fx * H, -SPEED_MAX, SPEED_MAX);
  b.vy = clamp(b.vy + fy * H, -SPEED_MAX, SPEED_MAX);
  b.w = clamp(b.w + (turn / INERTIA) * H, -SPIN_MAX, SPIN_MAX);
  b.x += b.vx * H;
  b.y += b.vy * H;
  b.a += b.w * H;
  return hit;
}

/** A body standing still on the land at `x`. */
export function parked(land: Land, x: number): Body {
  const rest = GRAVITY / (2 * SPRING);
  return { x, y: groundAt(land, x) - RIDE, vx: 0, vy: 0, a: lieAt(land, x), w: 0, c0: rest, c1: rest, g0: true, g1: true, hull: false, roof: false, hit: 0 };
}

/** Whether the car is wheels up. */
export const upsideDown = (b: Body) => Math.cos(b.a) < -0.2;

/** How far its nose stands above the lie of the land under it (radians; under 0 it points into the land). */
export function noseUp(b: Body, land: Land): number {
  const up = lieAt(land, b.x) - b.a;
  return up - Math.round(up / (Math.PI * 2)) * Math.PI * 2;
}

/* ---------- laying the land ---------- */

/** Adds `len` cells of land shaped by `f` (0 at its start), and moves the base to where it ends unless `keep`. */
function emit(s: GameState, len: number, f: (u: number, along: number) => number, keep = false): void {
  const n = Math.max(1, Math.round(len / DX));
  const from = s.base;
  for (let i = 1; i <= n; i++) s.land.ys.push(from + f(i / n, i * DX));
  if (!keep) s.base = from + f(1, n * DX);
}
const flat = () => 0;

function acorn(s: GameState, x: number, y: number) {
  s.items.push({ id: s.nextId++, kind: 'acorn', x, y, bornMs: s.timeMs });
}
/** `n` acorns over the land between `a` and `b`, evenly. */
function acornsOver(s: GameState, a: number, b: number, n: number) {
  for (let i = 0; i < n; i++) {
    const x = a + ((i + 0.5) / n) * (b - a);
    acorn(s, x, groundAt(s.land, x) - ACORN_UP);
  }
}

/**
 * An endless run goes over one range of hills after another, each `long` cells to its summit: a gentle way up, a flat top
 * `top` cells long with a feast of acorns, and a new range that begins easier than the last one ended (`ease` of a
 * range back) and ends harder. A calm run has the same summits.
 */
export const RANGE = { long: 600, top: 20, up: 10, ease: 0.3, acorns: 12 } as const;
/**
 * The steepest an endless run's hills get, as a slope: the plain car gets up it from standing still. They grew on until
 * no car could, and there every run ended, however well it was driven. From where they stop growing the road goes on
 * getting harder in ways a good driver answers: the flat between two shapes shrinks and the crests come closer.
 */
const STEEPEST = 0.52;
/** Where the crests are closest, this share of the shapes is a ramp: jump, land, and the next hill already begins. */
const CLOSE_RAMPS = 0.35;

/** How far along an endless run is, as its road sees it: the cells driven, less at the start of each new range. */
function harder(s: GameState): number {
  const m = Math.max(0, landEnd(s.land) - START_FLAT);
  return s.summits ? Math.max(0, m - RANGE.ease * Math.max(0, s.nextSummitAt - landEnd(s.land))) : m;
}

/** How big the shapes are now (endless grows them with the distance). */
function sizeNow(s: GameState): number {
  const { cfg } = s;
  return cfg.grow ? Math.min(cfg.sizeMax, cfg.course.size + cfg.grow * (harder(s) / 100)) : Math.min(cfg.sizeMax, cfg.course.size);
}
/** How close the shapes follow each other in an endless run: 0 as on a level, 1 the closest. */
const closeNow = (s: GameState) => (s.cfg.close ? clamp((harder(s) - s.cfg.close.from) / s.cfg.close.over, 0, 1) : 0);

/** The steepest a hill of this size gets, as a slope (rise over run): about 22° when small, 32° at the largest. */
const steep = (z: number) => 0.2 + 0.26 * z;

/** The next power-up: each kind the run has comes once before any comes again (left to chance, a road with a shield and a magnet showed four magnets). */
function nextPower(s: GameState): PowerKind {
  if (!s.powersDue.length) s.powersDue = [...s.cfg.powerUps];
  return s.powersDue.splice(randInt(s, s.powersDue.length), 1)[0]!;
}

/** One stretch: a flat run (plain, mud, or ending in arrows; perhaps a power-up over it), then a shape with its acorns. */
function layStretch(s: GameState) {
  const { cfg } = s;
  const { course } = cfg;
  const z = sizeNow(s);
  const k = closeNow(s);
  const slope = cfg.grow ? Math.min(STEEPEST, steep(z)) : steep(z);
  const from = landEnd(s.land);
  const early = from < START_FLAT + 4;
  const mud = !early && rand(s) < course.mud;
  const boost = !early && !mud && rand(s) < course.boost;
  const lead = mud ? 3.4 + rand(s) * 1.6 : (2.2 + rand(s) * 1.6) * (1 - 0.75 * k);
  emit(s, lead, flat);
  const at = landEnd(s.land);
  if (mud) s.land.patches.push({ id: s.nextId++, kind: 'mud', x0: from + 0.5, x1: from + 2.9 });
  if (boost) s.land.patches.push({ id: s.nextId++, kind: 'boost', x0: at - 1.8, x1: at - 0.2 });
  if (cfg.powerUps.length && from >= s.nextPowerAt) {
    const power = nextPower(s);
    s.items.push({ id: s.nextId++, kind: 'power', power, x: from + lead / 2, y: s.base - ACORN_UP - 0.1, bornMs: s.timeMs });
    s.nextPowerAt = from + cfg.powerEvery * (0.8 + rand(s) * 0.4);
  }

  const shape: Shape = k && rand(s) < CLOSE_RAMPS * k ? 'ramp' : course.shapes[randInt(s, course.shapes.length)]!;
  let count = Math.floor(course.acorns) + (rand(s) < course.acorns % 1 ? 1 : 0);
  switch (shape) {
    case 'hill': {
      const len = (7 + rand(s) * 4) * (1 - 0.5 * k);
      const tall = Math.min(z * (0.9 + rand(s) * 0.9), (len * slope) / Math.PI);
      emit(s, len, (u) => (-tall * (1 - Math.cos(u * Math.PI * 2))) / 2, true);
      break;
    }
    case 'dip': {
      const len = (7 + rand(s) * 3) * (1 - 0.5 * k);
      const deep = Math.min(z * (0.7 + rand(s) * 0.7), (len * slope * 0.9) / Math.PI);
      emit(s, len, (u) => (deep * (1 - Math.cos(u * Math.PI * 2))) / 2, true);
      break;
    }
    case 'rise':
    case 'fall': {
      const len = 6 + rand(s) * 3;
      const tall = Math.min(z * (1.2 + rand(s) * 1.2), (len * slope * 2) / Math.PI) * (shape === 'rise' ? -1 : 1);
      emit(s, len, (u) => (tall * (1 - Math.cos(u * Math.PI))) / 2);
      break;
    }
    case 'bumps': {
      const len = 5 + rand(s) * 2;
      const waves = Math.round(len / 1.5);
      const tall = 0.14 + 0.08 * z;
      emit(s, len, (u) => (-tall * (1 - Math.cos(u * waves * Math.PI * 2))) / 2, true);
      break;
    }
    case 'logs': {
      const n = 2 + randInt(s, 2);
      const len = 1.5 + n * 2.2;
      const half = 0.42;
      const tall = Math.min(0.3, 0.2 + 0.05 * z);
      const mids = Array.from({ length: n }, (_, i) => 1.4 + i * 2.2);
      for (const m of mids) s.logs.push({ id: s.nextId++, x: at + m, half, tall });
      emit(s, len, (_u, along) => {
        for (const m of mids) {
          const d = (along - m) / half;
          if (Math.abs(d) < 1) return -tall * Math.sqrt(1 - d * d);
        }
        return 0;
      }, true);
      break;
    }
    case 'ramp': {
      const run = (3.6 + rand(s) * 1.4) * (0.8 + 0.25 * z);
      const tall = Math.min(z * (0.6 + rand(s) * 0.4), run * 0.24);
      emit(s, run, (u) => -tall * u * u, true);
      const lip = landEnd(s.land);
      // a big ramp's landing may lie lower than its run-up, so the jump is a longer one
      if (z > 1.15 && rand(s) < 0.5) s.base += (z - 0.6) * (0.6 + rand(s) * 0.5);
      emit(s, (5 + z * 2) * (1 - 0.3 * k), flat);
      // the acorns hang along the jump, not on the land
      const arc = Math.min(count, 3);
      for (let i = 0; i < arc; i++) {
        const d = 0.7 + i;
        acorn(s, lip + d, groundAt(s.land, lip) - ACORN_UP - 0.5 * d + 0.3 * d * d);
      }
      if (count > arc) acornsOver(s, at + 0.4, lip - 0.6, count - arc);
      count = 0;
      break;
    }
  }
  if (count) acornsOver(s, at + 0.5, landEnd(s.land) - 0.5, count);
}

/** A range's summit: a gentle way up to a flat top, its flag in the middle and a row of acorns the whole way. */
function laySummit(s: GameState) {
  const from = landEnd(s.land);
  const tall = (RANGE.up * 0.42 * 2) / Math.PI;
  emit(s, RANGE.up, (u) => (-tall * (1 - Math.cos(u * Math.PI))) / 2);
  emit(s, RANGE.top, flat);
  s.summit = { x: from + RANGE.up + RANGE.top / 2, y: s.base, n: ++s.summits };
  s.nextSummitAt = landEnd(s.land) + RANGE.long;
  s.nextRainbowAt = Math.max(s.nextRainbowAt, landEnd(s.land) + 60);
  acornsOver(s, from + 2, from + RANGE.up + RANGE.top - 2, RANGE.acorns);
}

/** A rainbow hill (D-253): how long and tall its one smooth arch is, how far apart two of them are, and where the first stands. */
export const RAINBOW = { long: 24, tall: 2.8, every: 300, first: 140, acorns: 12 } as const;
/** A rainbow over the road in a long run: one great arch, gentle enough for any car from standing still, a row of acorns all the way over it. */
function layRainbow(s: GameState) {
  emit(s, 2, flat);
  const x0 = landEnd(s.land);
  emit(s, RAINBOW.long, (u) => (-RAINBOW.tall * (1 - Math.cos(u * Math.PI * 2))) / 2, true);
  s.rainbow = { x0, x1: landEnd(s.land) };
  emit(s, 2, flat);
  acornsOver(s, x0 + 1, s.rainbow.x1 - 1, RAINBOW.acorns);
  s.nextRainbowAt = x0 + RAINBOW.every;
}

/** The finish: flat land to the line, a row of acorns along it, and a run past it. */
function layFinish(s: GameState, cells: number) {
  const from = landEnd(s.land);
  emit(s, cells + RUN_OFF - from, flat);
  s.finish = { x: cells, y: s.base };
  for (let x = from + 2; x < cells - 1.5; x += 2.5) acorn(s, x, s.base - ACORN_UP);
  s.spawnDone = true;
}

/**
 * The acorns up high: where the land is laid already, without a throw of the dice, so the course stays the one it was. None where
 * a magnet or balloons would fetch them (the second star would come by itself), nor in a level that counts acorns.
 */
function layHigh(s: GameState) {
  if (s.cfg.goal?.kind === 'acorns' || (s.cfg.goal && s.cfg.powerUps.some((p) => p === 'magnet' || p === 'balloon'))) return;
  const end = Math.min(landEnd(s.land), s.finish ? s.finish.x : Infinity) - 5;
  const sky = !s.cfg.goal || (s.cfg.levelId.startsWith('u3') && s.cfg.course.shapes.filter((k) => k === 'ramp').length > 1);
  for (; s.nextHighAt < end; s.nextHighAt += HIGH.every) {
    const x = s.nextHighAt;
    let top = Infinity;
    for (let d = -1.6; d <= 1.6; d += 0.4) top = Math.min(top, groundAt(s.land, x + d));
    for (let i = 0; i < HIGH.n; i++) { const d = i - (HIGH.n - 1) / 2; s.items.push({ id: s.nextId++, kind: 'acorn', x: x + d * 1.1, y: top - HIGH.up + 0.22 * d * d, bornMs: s.timeMs, high: 1 }); }
    if (!sky || Math.round((x - HIGH_FROM) / HIGH.every) % CLOUD.every !== CLOUD.every - 1) continue;
    // (it hangs where the way to it is the flattest, so that it is as far up from wherever the leap begins)
    let at = x; let flat = Infinity; let land = 0;
    for (let c = x - 10; c <= Math.min(x + 8, end); c++) {
      let hi = Infinity; let lo = -Infinity;
      for (let d = -6.5; d <= 1.5; d += 0.5) { const y = groundAt(s.land, c + d); hi = Math.min(hi, y); lo = Math.max(lo, y); }
      if (lo - hi < flat - 0.05) { flat = lo - hi; at = c; land = hi + (lo - hi) * 0.4; }
    }
    s.clouds.push({ x: at, y: land - CLOUD.up });
    for (let i = 0; i < CLOUD.n; i++) { const d = i - (CLOUD.n - 1) / 2; s.items.push({ id: s.nextId++, kind: 'acorn', x: at + d * 0.8, y: land - CLOUD.up + 0.07 * d * d, bornMs: s.timeMs, high: 2, ...(d ? {} : { golden: true as const }) }); }
  }
}

/** Lays the land ahead of the car. */
function lay(s: GameState) {
  const g = s.cfg.goal;
  while (!s.spawnDone && landEnd(s.land) < s.far + SPAWN_AHEAD) {
    if (g?.kind === 'flag' && landEnd(s.land) > g.cells - FINISH_REACH) {
      // when the line is still far, a last low hill, so the flat before it is never a long one
      const from = landEnd(s.land);
      const spare = g.cells - FINISH_FLAT - from;
      if (spare > 4) {
        const tall = Math.min(0.6, spare * 0.08);
        emit(s, spare, (u) => (-tall * (1 - Math.cos(u * Math.PI * 2))) / 2, true);
        acornsOver(s, from + 0.5, landEnd(s.land) - 0.5, Math.round(spare / 3));
      }
      layFinish(s, g.cells);
    } else if (s.cfg.grow && landEnd(s.land) >= s.nextSummitAt) {
      laySummit(s);
    } else if (s.cfg.grow && landEnd(s.land) >= s.nextRainbowAt) {
      layRainbow(s);
    } else {
      layStretch(s);
    }
    if (s.cfg.springs) layHigh(s);
  }
}

/* ---------- a drive ---------- */

export function createGame(cfg: GameConfig): GameState {
  const land: Land = { x0: 0, ys: [0], patches: [] };
  const s: GameState = {
    cfg, status: 'playing', cause: null,
    rng: cfg.seed | 0, tick: 0, timeMs: 0,
    ...parked(land, START_X),
    pedal: 0,
    far: START_X,
    land, logs: [], items: [], finish: null, summit: null, summits: 0, nextSummitAt: START_X + RANGE.long, rainbow: null, nextRainbowAt: START_X + RAINBOW.first, sky: null,
    nextId: 1, base: 0, spawnDone: false,
    nextPowerAt: cfg.powerEvery * 0.5,
    score: 0, acorns: 0, jumps: 0, metres: 0,
    thudAtMs: -1e9, airMs: 0, roofMs: 0, stuckMs: 0, reared: false, spent: false, saves: 0, savedFar: 0, hurt: 0, powerUpsUsed: 0, powersDue: [],
    combo: 0, maxCombo: 0, comboUntilMs: 0,
    power: { shield: 0, magnet: 0, double: 0, balloon: 0 },
    powerFrom: { shield: 0, magnet: 0, double: 0, balloon: 0 },
    safeUntilMs: 0, steadyUntilMs: 0, spare: 0,
    wound: 0, wish: false, downMs: 0, rollUntilMs: 0, nextHighAt: HIGH_FROM, clouds: [],
  };
  emit(s, START_FLAT, flat);
  // the first hills stand before the first step, so the land shows behind the start panel
  lay(s);
  return s;
}

/** The boosts the Hills sells for an endless run (D-174): power-ups of its own from the start, and one more chance. */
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

/** How much longer a clock runs for each step of help (ms). */
export const HELP_TIME_MS = 10_000;

/** The help of a run (`help` steps of it, kit/help.ts), before its first step: a steadier car, and more time where there is a clock. */
export function steady(s: GameState, help: number): void {
  if (!help) return;
  s.calm = help;
  if (s.cfg.timeLimitMs) s.cfg = { ...s.cfg, timeLimitMs: s.cfg.timeLimitMs + help * HELP_TIME_MS };
}

/** Which pedal is held from now on. True when that changed. */
export function setPedal(s: GameState, pedal: -1 | 0 | 1): boolean {
  if (s.pedal === pedal) return false;
  s.pedal = pedal;
  return true;
}

export const powerOn = (s: GameState, p: PowerKind) => s.power[p] > s.timeMs;
/** The share of a power-up still left (1 just taken, 0 gone). */
export function powerLeft(s: GameState, p: PowerKind): number {
  if (!powerOn(s, p)) return 0;
  return (s.power[p] - s.timeMs) / Math.max(1, s.power[p] - s.powerFrom[p]);
}

/** A catch in a row: the multiplier it is worth. */
function chain(s: GameState): number {
  s.combo = s.combo && s.timeMs <= s.comboUntilMs ? Math.min(MAX_MULTIPLIER, s.combo + 1) : 1;
  s.comboUntilMs = s.timeMs + COMBO_MS;
  if (s.combo > s.maxCombo) s.maxCombo = s.combo;
  return s.combo;
}

/** Puts the car back on its wheels where it is, still. */
function right(s: GameState) {
  const b = parked(s.land, s.x);
  b.y -= 0.25;
  Object.assign(s, b);
  s.airMs = 0;
  s.roofMs = 0;
  s.stuckMs = 0;
  s.reared = false;
  s.leap = false; s.wish = false; s.downMs = 0;
}

/** The key of the springs: they let go at once, or as the car comes down if it is in the air. False when they are not wound. */
export function press(s: GameState): boolean {
  if (s.status !== 'playing' || !s.wound || s.lift) return false;
  s.wish = true;
  return true;
}

/** The springs, once a step: a good landing winds them, and wound and let go they throw the car up. */
function springs(s: GameState, landed: number, ev: HillsEvent[]) {
  // (a wheel of a car thrown up aslant may still brush the land as it goes: it is down when it no longer rises)
  if (s.leap && (s.g0 || s.g1 || s.hull) && s.vy > -3) { s.leap = false; s.rollUntilMs = s.timeMs + SPRINGS.settle; s.steadyUntilMs = Math.max(s.steadyUntilMs, s.timeMs + SPRINGS.steady); s.downMs = 0; }
  else if (landed >= SPRINGS.air) s.downMs = 1;
  if (s.downMs) {
    if (s.roof || upsideDown(s) || s.downMs > SPRINGS.both) s.downMs = 0;
    else if (s.g0 && s.g1) { s.downMs = 0; if (s.wound < SPRINGS.most) { s.wound++; ev.push({ type: 'wind', x: s.x, y: s.y, n: s.wound }); } }
    else s.downMs += STEP_MS;
  }
  // (the blow of coming down on a climb took all its speed, and the child stood before the hill: it rolls on up the land instead)
  if (s.timeMs <= s.rollUntilMs && !s.roof && s.pedal >= 0 && (s.g0 || s.g1)) {
    const lie = lieAt(s.land, s.x);
    const vx = SPRINGS.roll * Math.cos(lie);
    if (s.vx < vx) { s.vx = vx; s.vy = Math.min(s.vy, vx * Math.tan(lie)); }
  }
  if (s.wish && s.wound && (s.g0 || s.g1) && !s.roof && Math.abs(noseUp(s, s.land)) < 1) {
    ev.push({ type: 'leap', x: s.x, y: s.y, n: s.wound });
    s.vy = Math.min(s.vy, 0) * 0.3 - SPRINGS.up[s.wound]!;
    s.vx = Math.min(SPEED_MAX, Math.max(SPRINGS.on, s.vx) + SPRINGS.more);
    s.w = 0; s.leap = true; s.reared = false; s.wound = 0; s.wish = false; s.downMs = 0;
    s.y -= 0.12; s.g0 = s.g1 = false;
  }
}

/** One step of the simulation. Returns what happened, for the picture and the sound. */
export function tick(s: GameState): HillsEvent[] {
  const ev: HillsEvent[] = [];
  if (s.status !== 'playing') return ev;
  const { cfg } = s;
  s.tick++;
  s.timeMs += STEP_MS;

  // power-ups that ran out, and a combo that did
  for (const p of ALL_POWERS) {
    if (s.power[p] && s.power[p] <= s.timeMs) { s.power[p] = 0; ev.push({ type: 'powerEnd', power: p }); }
  }
  // under the balloons nothing can be lost: a shield is kept whole until the car is down again
  if (s.power.balloon && s.power.shield) { s.power.shield += STEP_MS; s.powerFrom.shield += STEP_MS; }
  if (s.combo && s.timeMs > s.comboUntilMs) { s.combo = 0; ev.push({ type: 'comboEnd' }); }

  // the car
  const flying = !s.g0 && !s.g1 && !s.hull;
  s.lift = powerOn(s, 'balloon') ? Math.min(1, (s.power.balloon - s.timeMs) / BALLOON.down) : 0;
  const help = s.calm;
  if (s.timeMs < s.steadyUntilMs) s.calm = 3;
  drive(s, s.land, s.pedal);
  s.calm = help;

  // the way back: a soft edge that only stops the car
  const back = Math.max(s.land.x0 + CAR.half + 0.4, s.far - BACK);
  if (s.x < back) { s.x = back; if (s.vx < 0) s.vx = 0; }
  const end = landEnd(s.land) - CAR.half - 0.4;
  if (s.x > end) { s.x = end; if (s.vx > 0) s.vx = 0; }

  // a knock, and a jump that came down on a wheel
  if (s.hit > THUD_SPEED && s.timeMs - s.thudAtMs > THUD_GAP_MS) {
    s.thudAtMs = s.timeMs;
    ev.push({ type: 'thud', x: s.x, y: s.y + RIDE, speed: s.hit });
  }
  const landed = flying && !s.lift && (s.g0 || s.g1) ? s.airMs : 0;
  // (a row of acorns is not broken by a leap: they hop up after the car)
  if (s.leap && s.combo) s.comboUntilMs += STEP_MS;
  if (s.lift) s.airMs = 0;
  else if (!s.g0 && !s.g1 && !s.hull) {
    s.airMs += STEP_MS;
  } else {
    if (flying && s.airMs >= (cfg.goal?.kind === 'jumps' ? ASKED_JUMP_MS : JUMP_MS) && (s.g0 || s.g1) && !s.roof && !upsideDown(s)) {
      s.jumps++;
      s.score += POINTS.jump;
      ev.push({ type: 'jump', x: s.x, y: s.y, points: POINTS.jump, airMs: s.airMs });
    }
    s.airMs = 0;
  }

  if (cfg.springs) springs(s, landed, ev);

  // up on its tail or its nose, and down on its wheels again (over on its back it is neither)
  const up = noseUp(s, s.land);
  if (s.lift || s.roof || Math.abs(up) > FALL_BACK.gone) s.reared = false;
  else if (!s.reared) {
    if (Math.abs(up) > REARED.up && Math.cos(s.a) < REARED.tip && (s.g0 || s.g1 || s.hull)) {
      s.reared = true;
      if (s.far > s.savedFar + RESCUES.hill) s.saves = 0;
      s.spent = s.cfg.mode === 'endless' && !s.cfg.patient && s.saves >= RESCUES.times;
      ev.push({ type: 'rear', x: s.x, y: s.y, nose: up < 0, spent: s.spent });
    }
  } else if (s.g0 && s.g1 && Math.abs(up) < REARED.down) {
    s.reared = false;
    s.saves++;
    s.savedFar = s.far;
    ev.push({ type: 'saved', x: s.x, y: s.y });
  }

  // how far, a point a cell, and the land ahead
  if (s.x > s.far) s.far = s.x;
  const metres = Math.floor(s.far - START_X);
  if (metres > s.metres) { s.score += (metres - s.metres) * POINTS.metre; s.metres = metres; }
  lay(s);
  const behind = s.far - KEEP_BEHIND;
  if (behind - s.land.x0 > 12) {
    const drop = Math.floor((behind - s.land.x0) / DX);
    s.land.ys.splice(0, drop);
    s.land.x0 += drop * DX;
    s.land.patches = s.land.patches.filter((p) => p.x1 >= behind);
    s.logs = s.logs.filter((l) => l.x >= behind);
  }

  if (s.rainbow && !s.rainbow.on && s.x >= s.rainbow.x0) {
    s.rainbow.on = true;
    ev.push({ type: 'rainbow', x: s.x, y: s.y });
  }
  // the acorns in the air hang as far ahead as the land is laid
  while (s.sky && s.sky.next < Math.min(s.sky.to, landEnd(s.land) - 4)) {
    const x = s.sky.next;
    acorn(s, x, softGround(s.land, x) - RIDE - BALLOON.up - SKY.wave * Math.sin(x / SKY.turn));
    s.sky.next += SKY.every;
    if (s.sky.next >= s.sky.to) s.sky = null;
  }

  // past the flag on a range's summit
  if (s.summit && !s.summit.done && s.x >= s.summit.x && !upsideDown(s)) {
    s.summit.done = true;
    ev.push({ type: 'summit', x: s.summit.x, y: s.summit.y, n: s.summit.n });
  }

  // gather
  const double = powerOn(s, 'double') ? 2 : 1;
  const magnet = powerOn(s, 'magnet');
  if (s.clouds.length && s.clouds[0]!.x < behind) s.clouds.shift();
  for (let i = s.items.length - 1; i >= 0; i--) {
    const it = s.items[i]!;
    if (it.x < behind) { s.items.splice(i, 1); continue; }
    const mx = s.x - it.x;
    const my = s.y - it.y;
    let d = Math.hypot(mx, my);
    // (what lies on a cloud comes only to a car that gets up there; the rest a beat after the springs have shot out, which it would hide)
    const up = s.leap && s.airMs > SPRINGS.beat;
    const pull = it.high === 2 ? (s.leap ? CLOUD.pull : 0) : up ? SPRINGS.pull : magnet && it.kind === 'acorn' ? MAGNET_RADIUS : 0;
    if (d < pull && d > 0.01) {
      const by = Math.min(d, 11 * DT);
      it.x += (mx / d) * by;
      it.y += (my / d) * by;
      d -= by;
    }
    if (d > (powerOn(s, 'balloon') && it.kind === 'acorn' ? SKY.reach : CATCH)) continue;
    s.items.splice(i, 1);
    if (it.kind === 'power') {
      const p = it.power!;
      s.power[p] = s.timeMs + POWER_MS[p];
      s.powerFrom[p] = s.timeMs;
      s.powerUpsUsed++;
      if (p === 'balloon') {
        // (taken in mid-leap, they carry the car on: the leap is over, and what it pulls with it)
        s.leap = false;
        s.sky = { next: Math.max(s.sky?.next ?? 0, s.x + 6), to: s.x + (BALLOON.pace * (POWER_MS.balloon - BALLOON.down)) / 1000 };
        // (and nothing is lost while they set it down)
        s.safeUntilMs = Math.max(s.safeUntilMs, s.power.balloon + LANDED.safe);
        s.steadyUntilMs = s.power.balloon + LANDED.steady;
      }
      ev.push({ type: 'power', power: p, x: it.x, y: it.y });
      continue;
    }
    const multiplier = chain(s);
    const points = (it.golden ? POINTS.golden : POINTS.acorn) * multiplier * double;
    s.score += points;
    s.acorns++;
    ev.push({ type: 'acorn', x: it.x, y: it.y, points, multiplier, ...(it.golden ? { golden: true as const } : {}) });
  }

  // on its roof, or stuck with no wheel down
  const over = upsideDown(s);
  s.roofMs = s.roof && over ? s.roofMs + STEP_MS : 0;
  const still = Math.hypot(s.vx, s.vy) < 0.7;
  s.stuckMs = still && (Math.cos(s.a) < 0.2 || (!s.g0 && !s.g1 && s.hull)) ? s.stuckMs + STEP_MS : 0;
  if (s.timeMs >= s.safeUntilMs && (s.roofMs >= ROOF_MS || s.stuckMs >= STUCK_MS) && !goalMet(s)) {
    if (powerOn(s, 'shield') || s.spare > 0) {
      // the shield rights the car first; one more chance (D-174) is kept for a time with no shield on
      const spare = !powerOn(s, 'shield');
      if (spare) s.spare--; else s.power.shield = 0;
      s.hurt++;
      s.safeUntilMs = s.timeMs + SAFE_MS;
      if (s.combo) { s.combo = 0; ev.push({ type: 'comboEnd' }); }
      if (spare) ev.push({ type: 'shieldBreak', x: s.x, y: s.y, spare });
      else ev.push({ type: 'shieldBreak', x: s.x, y: s.y }, { type: 'powerEnd', power: 'shield' });
      right(s);
    } else {
      s.status = 'lost';
      s.cause = 'flip';
      ev.push({ type: 'crash', cause: 'flip', x: s.x, y: s.y }, { type: 'lose', cause: 'flip' });
      return ev;
    }
  }

  // the line, or the count
  if (s.finish && s.x >= s.finish.x && !over) {
    s.score += POINTS.finish;
    s.status = 'won';
    ev.push({ type: 'win', x: s.finish.x, y: s.finish.y, points: POINTS.finish });
    return ev;
  }
  if (goalMet(s)) { s.status = 'won'; ev.push({ type: 'win', x: s.x, y: s.y, points: 0 }); return ev; }
  if (cfg.timeLimitMs && s.timeMs >= cfg.timeLimitMs) {
    s.status = 'lost';
    s.cause = 'time';
    ev.push({ type: 'lose', cause: 'time' });
  }
  return ev;
}

/** The goals that are a count. A course with a finish line is won by crossing it (see `tick`). */
export function goalMet(s: GameState): boolean {
  const g = s.cfg.goal;
  if (!g) return false;
  switch (g.kind) {
    case 'flag': return false;
    case 'acorns': return s.acorns >= g.count;
    case 'jumps': return s.jumps >= g.count;
    case 'score': return s.score >= g.score;
  }
}
