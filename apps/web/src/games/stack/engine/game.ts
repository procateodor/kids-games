import { rand, type HasRng } from '../../kit/rng';
import type { BoostKind } from '../../kit/types';
import type { Floor, FloorKind, GameConfig, GameEvent, GameState, Motion, Mover, PlankKind } from './types';

/** The simulation's fixed step: 60 a second. */
export const STEP_MS = 1000 / 60;
const DT = 1 / 60;

/** The field is 10 units wide on every device; a floor is 0.62 high and a plank waits 0.9 above the tower. */
export const FIELD = { w: 10, mid: 5 } as const;
export const FLOOR_H = 0.62;
export const HOVER = 0.9;
/** How long each thing takes, in steps: the fall, the pause after a landing, a miss, a miss the rope caught, a slide, a new plank's first moments (taps wait), a plank's rest at an end. */
export const TIMING = { fall: 7, settle: 12, miss: 40, caught: 36, topple: 66, grace: 8, hold: 26 } as const;
/** Under this a plank is too thin to build on; Martinel then brings a fresh one this wide. */
export const MIN_W = 0.5;
export const FRESH_W = 1.8;
/** From the third perfect drop in a row on, each one grows the plank back by this much. */
export const GROW = 0.35;
export const GROW_AFTER = 3;
/** A bonus plank's share of the width. */
export const BONUS_W = 0.7;
/** The lean past which the tower's top slides off, and from which it is said to lean. */
export const LIMIT = 1;
export const LEANING = 0.35;
export const POINTS = { floor: 10, perfect: 10, star: 50, landing: 50 } as const;
export const MAX_MULT = 5;
/** The shop's boosts: how many floors go slower (and how much), how many are worth double. */
export const BOOST = { slowFloors: 15, slow: 0.65, doubleFloors: 20 } as const;
/** A gust: steps of warning, steps it blows, and how fast the plank gives way to it. */
export const WIND = { warn: 60, blow: 110, ease: 0.07 } as const;
/** Endless: a landing every so many floors. */
export const LANDING_EVERY = 10;
/**
 * The horseshoe (D-254): how many planks it draws, and from how far to each side of the middle (a log is too heavy for
 * it). A wide lane, and an end: for a few planks a hasty tap is a perfect one.
 */
export const MAGNET = { planks: 5, reach: 1.3 } as const;
/** Endless: with every second landing a shower of stars, a few whole planks each with a star on it (D-254). */
export const FEAST = { every: 20, planks: 5 } as const;
const SURGE = 0.45;
const MARGIN = 0.2;

/** The boosts an endless run can start with (D-174). */
export const BOOSTS: readonly BoostKind[] = ['slow', 'chance', 'double', 'shield'];

const KIND: Record<string, PlankKind> = { p: 'plain', b: 'bonus', g: 'gift', l: 'log', m: 'magnet' };
const MOTION: Record<string, Motion> = { s: 'steady', e: 'ease', h: 'pause', v: 'surge' };

const clamp = (n: number, lo: number, hi: number): number => Math.max(lo, Math.min(hi, n));

/** Floors standing on the foundation. */
export const height = (s: GameState): number => s.floors.length - 1;
export const multiplier = (s: GameState): number => clamp(s.streak, 1, MAX_MULT);
const top = (s: GameState): Floor => s.floors[s.floors.length - 1]!;

/* ---------------- the plank that slides ---------------- */

const across = (m: Mover): number => (m.motion === 'ease' ? Math.sin((m.u * Math.PI) / 2) : m.u);

function moveStep(m: Mover, amp: number): void {
  m.t++;
  if (m.hold > 0) { m.hold--; return; }
  const v = m.motion === 'surge' ? m.speed * (1 + SURGE * Math.sin(m.t * 0.09)) : m.speed;
  m.u += (m.dir * v * DT) / amp;
  if (m.u >= 1 || m.u <= -1) {
    const end = m.u >= 1 ? 1 : -1;
    m.u = m.motion === 'pause' ? end : 2 * end - m.u;
    m.dir = -end;
    if (m.motion === 'pause') m.hold = TIMING.hold;
  }
}

const POOL: Motion[] = [];

/** Whose chance decides: the run's own, or where two play at once that of the `nth` thing of its sort (`what`), which is the same for both. */
const chanceOf = (s: GameState, what: number, nth: number): HasRng =>
  (s.cfg.shared ? { rng: (s.cfg.seed ^ Math.imul(nth + 1, 0x9e3779b1) ^ Math.imul(what, 0x85ebca6b)) | 0 } : s);

/** The floor's kind and motion: from the level's plan, or dealt from the seed as the endless tower rises. */
function deal(s: GameState, n: number): void {
  const { plan, mix } = s.cfg;
  if (plan) {
    s.spec.kind = KIND[plan.kinds[(n - 1) % plan.kinds.length]!] ?? 'plain';
    s.spec.motion = MOTION[plan.motions[(n - 1) % plan.motions.length]!] ?? 'steady';
    return;
  }
  const by = chanceOf(s, 1, n);
  const a = rand(by);
  const b = rand(by);
  if (!mix || n % LANDING_EVERY === 0) { s.spec.kind = mix ? 'gift' : 'plain'; s.spec.motion = 'steady'; return; }
  if (s.feast > 0) { s.spec.kind = 'bonus'; s.spec.motion = 'steady'; return; }
  s.spec.kind = n >= mix.log && a < 0.17 ? 'log' : n >= mix.bonus && a < 0.32 ? 'bonus' : n >= mix.magnet && a > 0.92 && (s.pull <= 0 || s.cfg.shared) ? 'magnet' : 'plain';
  // the plain pace is the commonest; the others join in with height
  const open = 2 + (n >= mix.ease ? 1 : 0) + (n >= mix.pause ? 1 : 0) + (n >= mix.surge ? 1 : 0);
  const pick = Math.floor(b * open) - 2;
  POOL.length = 0;
  if (n >= mix.ease) POOL.push('ease');
  if (n >= mix.pause) POOL.push('pause');
  if (n >= mix.surge) POOL.push('surge');
  s.spec.motion = pick < 0 ? 'steady' : POOL[pick] ?? 'steady';
}

const paceOf = (s: GameState, n: number): number =>
  Math.min(s.cfg.speedMax, s.cfg.speed + s.cfg.gain * (n - 1)) * (s.spec.kind === 'log' ? s.cfg.logPace : 1) * (s.slowLeft > 0 ? BOOST.slow : 1);

/** The next plank comes in over the tower: a new one, or the same again after a miss. */
function spawn(s: GameState, fresh: boolean): void {
  const { cfg, mover: m } = s;
  const n = s.floors.length;
  if (fresh) deal(s, n);
  const from = cfg.sides === 'left' || n % 2 ? -1 : 1;
  m.kind = s.spec.kind;
  m.motion = s.spec.motion;
  m.w = m.kind === 'gift' ? cfg.width : m.kind === 'bonus' && s.feast <= 0 ? Math.min(s.width, Math.max(1, s.width * BONUS_W)) : s.width;
  m.from = from;
  m.u = from;
  m.dir = -from;
  m.hold = 0;
  m.t = 0;
  m.speed = paceOf(s, n);
  m.x = m.px = FIELD.mid + cfg.amp * from + s.wind.off;
  s.phase = 'moving';
  s.wait = 0;
}

const windGap = (s: GameState): number => Math.round((s.cfg.wind?.every ?? 0) * (0.75 + 0.5 * rand(chanceOf(s, 2, s.wind.gusts))) * 60);

export function createGame(cfg: GameConfig): GameState {
  const s: GameState = {
    cfg, rng: cfg.seed | 0, status: 'playing', step: 0, timeMs: 0,
    floors: [{ x: FIELD.mid, w: cfg.width, kind: 'base', hue: 0, anchor: true, perfect: false, star: false, at: -1000 }],
    width: cfg.start, spec: { kind: 'plain', motion: 'steady' },
    mover: { kind: 'plain', motion: 'steady', w: cfg.start, from: -1, u: -1, dir: 1, hold: 0, t: 0, speed: cfg.speed, x: 0, px: 0 },
    phase: 'moving', wait: 0, input: { drop: false },
    lives: cfg.lives, spare: 0, shield: 0, slowLeft: 0, doubleLeft: 0, pull: 0, feast: 0,
    score: 0, streak: 0, maxStreak: 0, perfects: 0, stars: 0, slips: 0, built: 0, best: 0, rescued: false,
    lean: 0, joint: -1, tilt: 0,
    wind: { dir: 0, warn: 0, blow: 0, next: 0, off: 0, gusts: 0 },
    cut: { x: 0, w: 0, side: 1, floor: 0, hue: 0, at: -1000 },
    missed: { x: 0, w: 0, kind: 'plain', side: 1, caught: false, at: -1000 },
    fallen: [], fallenAt: -1000, fallenDir: 1, powerUpsUsed: 0,
  };
  s.wind.next = windGap(s);
  spawn(s, true);
  return s;
}

/** A run's boosts, put in before its first step (D-174): slower first planks, one more slip, double points, a rope for the first miss. */
export function applyBoosts(s: GameState, boosts: readonly BoostKind[]): void {
  for (const b of boosts) {
    if (b === 'chance') s.spare++;
    else if (b === 'shield') s.shield = 1;
    else if (b === 'double') s.doubleLeft = BOOST.doubleFloors;
    else if (b === 'slow') { s.slowLeft = BOOST.slowFloors; s.mover.speed = paceOf(s, s.floors.length); }
  }
}

/* ---------------- input: a plain value the screen writes before a step ---------------- */

/** The one action: let the plank go. */
export function drop(s: GameState): void { s.input.drop = true; }

/* ---------------- the wind ---------------- */

const events: GameEvent[] = [];

function windStep(s: GameState): void {
  const w = s.wind;
  const c = s.cfg.wind;
  if (!c) return;
  if (w.warn > 0) {
    if (--w.warn === 0) { w.blow = WIND.blow; events.push({ type: 'gust', dir: w.dir, blowing: true }); }
  } else if (w.blow > 0) {
    if (--w.blow === 0) w.next = windGap(s);
  } else if (s.floors.length >= c.from && --w.next <= 0) {
    w.dir = rand(chanceOf(s, 3, w.gusts++)) < 0.5 ? -1 : 1;
    w.warn = WIND.warn;
    events.push({ type: 'gust', dir: w.dir, blowing: false });
  }
  w.off += ((w.blow > 0 ? w.dir * c.push : 0) - w.off) * WIND.ease;
}

const SCRATCH: Mover = { kind: 'plain', motion: 'steady', w: 0, from: -1, u: 0, dir: 1, hold: 0, t: 0, speed: 0, x: 0, px: 0 };

/** Where the plank's middle will be a step from now, the wind counted (a careful player's eye; the bot's). */
export function nextX(s: GameState): number {
  const m = s.mover;
  if (s.phase !== 'moving') return m.x;
  Object.assign(SCRATCH, m);
  moveStep(SCRATCH, s.cfg.amp);
  const w = s.wind;
  const c = s.cfg.wind;
  const blowing = w.warn > 0 ? w.warn === 1 : w.blow > 1;
  const off = c ? w.off + ((blowing ? w.dir * c.push : 0) - w.off) * WIND.ease : 0;
  return FIELD.mid + s.cfg.amp * across(SCRATCH) + off;
}

/* ---------------- the balance ---------------- */

let failed = 0;
let failedLean = 0;
let worstJoint = -1;

/**
 * The tower's lean, with one more plank laid on top when `w` is given. For each joint above the last braced platform,
 * the weight of everything over it (widths times middles) must lie over the plank under it: the lean is where it lies,
 * from -1 at that plank's left edge to 1 at its right, and the worst joint's is the tower's. No physics: sums only.
 */
export function leanWith(floors: readonly Floor[], x = 0, w = 0): number {
  let mass = w;
  let moment = w * x;
  let worst = 0;
  failed = 0;
  failedLean = 0;
  worstJoint = -1;
  for (let j = floors.length - (w > 0 ? 0 : 1); j >= 1; j--) {
    const f = floors[j];
    if (f) {
      if (f.anchor) break;
      mass += f.w;
      moment += f.w * f.x;
    }
    const under = floors[j - 1]!;
    const lean = (moment / mass - under.x) / (under.w / 2);
    if (Math.abs(lean) > Math.abs(worst)) { worst = lean; worstJoint = j; }
    if (Math.abs(lean) > LIMIT) { failed = j; failedLean = lean; }
  }
  return worst;
}

function measure(s: GameState): void {
  s.lean = leanWith(s.floors);
  s.joint = worstJoint;
  const tilt = s.lean > LEANING ? 1 : s.lean < -LEANING ? -1 : 0;
  if (tilt !== s.tilt) { s.tilt = tilt; events.push({ type: 'tilt', tilt }); }
}

/* ---------------- a drop ---------------- */

/** A slip: one of the run's few. True when the spare from the shop took it. */
function slip(s: GameState): boolean {
  s.slips++;
  s.streak = 0;
  if (s.spare > 0) { s.spare--; s.powerUpsUsed++; return true; }
  s.lives--;
  return false;
}

function miss(s: GameState): void {
  const m = s.mover;
  const d = s.missed;
  d.x = m.x; d.w = m.w; d.kind = m.kind; d.side = m.x >= top(s).x ? 1 : -1; d.at = s.step;
  d.caught = s.shield > 0;
  s.phase = 'miss';
  if (d.caught) {
    // the rope from the shop holds the plank: the same floor again, and no slip
    s.shield--;
    s.powerUpsUsed++;
    s.wait = TIMING.caught;
    events.push({ type: 'caught', x: m.x });
    return;
  }
  const spare = slip(s);
  s.wait = TIMING.miss;
  events.push({ type: 'miss', x: m.x, side: d.side, left: s.lives, spare });
}

/** Whether the horseshoe draws the plank now sliding if it is let go here. */
export const drawn = (s: GameState): boolean => s.pull > 0 && s.mover.kind !== 'log' && Math.abs(s.mover.x - top(s).x) <= MAGNET.reach;

/** The plank reaches the tower: what lies over the plank under it stays, the rest is sawn off. */
function land(s: GameState): void {
  const { cfg, mover: m } = s;
  const under = top(s);
  const n = s.floors.length;
  const dx = m.x - under.x;
  const off = Math.abs(dx);
  const perfect = off <= cfg.perfect;
  const star = m.kind === 'bonus' && off <= cfg.near;
  const magnet = m.kind === 'magnet' && off <= cfg.near;
  // a bonus plank that wins its star counts as a whole plank would; a perfect drop sits right on the middle
  const whole = star ? s.width : m.w;
  const mid = perfect ? under.x : m.x;
  let left = mid - whole / 2;
  let right = mid + whole / 2;
  if (m.kind === 'log') {
    // a log is never sawn: it holds where its middle lies over the plank under it, and rolls off otherwise
    if (off > under.w / 2) { miss(s); return; }
  } else {
    left = Math.max(left, under.x - under.w / 2);
    right = Math.min(right, under.x + under.w / 2);
    if (right - left <= 0.02) { miss(s); return; }
  }
  let x = (left + right) / 2;
  let w = right - left;
  // (under a hair's width nothing was sawn: a sum of fractions is not a cut)
  const cut = m.kind === 'log' || m.kind === 'gift' || whole - w < 0.001 ? 0 : whole - w;
  let kind: FloorKind = m.kind;
  let anchor = false;
  let fresh = false;
  let slipped = false;
  if (m.kind === 'gift') {
    // the gift opens into a new platform, as wide as the foundation
    w = cfg.width;
    x = clamp(x, w / 2 + MARGIN, FIELD.w - w / 2 - MARGIN);
    anchor = true;
  } else if (w < MIN_W) {
    // too thin to build on: Martinel brings a fresh plank, once for nothing and then for a slip
    fresh = true;
    kind = 'fresh';
    anchor = true;
    w = Math.min(cfg.width, FRESH_W);
    x = clamp(under.x, w / 2 + MARGIN, FIELD.w - w / 2 - MARGIN);
    if (s.rescued) { slipped = true; slip(s); } else s.rescued = true;
  }
  if (cut > 0) {
    const c = s.cut;
    c.w = cut; c.side = dx > 0 ? 1 : -1; c.x = dx > 0 ? right + cut / 2 : left - cut / 2; c.floor = n; c.hue = (n - 1) % 6; c.at = s.step;
  }

  let points: number = POINTS.floor;
  let grew = false;
  if (perfect && !fresh) {
    s.streak++;
    s.perfects++;
    if (s.streak > s.maxStreak) s.maxStreak = s.streak;
    points += POINTS.perfect * multiplier(s);
    if (s.streak >= GROW_AFTER && kind !== 'gift' && w < cfg.width) { w = Math.min(cfg.width, w + GROW); grew = true; }
  } else s.streak = 0;
  if (star) { s.stars++; points += POINTS.star; }
  if (s.doubleLeft > 0) { points *= 2; s.doubleLeft--; }
  if (s.slowLeft > 0) s.slowLeft--;
  if (s.pull > 0 && m.kind !== 'log') s.pull--;
  if (magnet) { s.pull = MAGNET.planks; s.powerUpsUsed++; }
  if (s.feast > 0) s.feast--;
  s.score += points;
  s.built++;
  s.width = w;
  s.floors.push({ x, w, kind, hue: (n - 1) % 6, anchor, perfect: perfect && !fresh, star, at: s.step });
  events.push({ type: 'land', x, w, floor: n, kind, perfect: perfect && !fresh, streak: s.streak, points, cut, star, magnet, grew, fresh, slip: slipped, left: s.lives });
  if (n > s.best) {
    s.best = n;
    if (n % 5 === 0) events.push({ type: 'marker', floor: n });
    if (cfg.mode === 'endless' && n % LANDING_EVERY === 0) {
      s.score += POINTS.landing;
      events.push({ type: 'milestone', floor: n, bonus: POINTS.landing });
      if (n % FEAST.every === 0) { s.feast = FEAST.planks; events.push({ type: 'feast' }); }
    }
  }
  s.phase = 'settle';
  s.wait = TIMING.settle;
  if (!cfg.balance) return;
  measure(s);
  if (!failed) return;

  // the weight has gone past an edge: everything above that joint slides off, softly, and costs a slip
  const from = failed;
  const dir = failedLean > 0 ? 1 : -1;
  s.fallen.length = 0;
  for (let i = from; i < s.floors.length; i++) s.fallen.push(s.floors[i]!);
  s.floors.length = from;
  s.fallenAt = s.step;
  s.fallenDir = dir;
  const spare = slip(s);
  s.width = Math.min(cfg.width, top(s).w);
  s.phase = 'topple';
  s.wait = TIMING.topple;
  events.push({ type: 'topple', count: s.fallen.length, dir, left: s.lives, spare });
  measure(s);
}

function goalMet(s: GameState): boolean {
  const g = s.cfg.goal;
  if (!g) return false;
  return (g.kind === 'floors' ? height(s) : g.kind === 'perfects' ? s.perfects : g.kind === 'stars' ? s.stars : s.score) >= g.n;
}

/** One step of 1/60 s. Returns what happened (the same array each time: read it before the next step). */
export function tick(s: GameState): readonly GameEvent[] {
  events.length = 0;
  if (s.status !== 'playing') return events;
  s.step++;
  s.timeMs += STEP_MS;
  windStep(s);
  const m = s.mover;
  if (s.phase === 'moving') {
    m.px = m.x;
    if (s.input.drop && m.t >= TIMING.grace) {
      // it falls from where it is seen now
      s.phase = 'falling';
      s.wait = TIMING.fall;
      events.push({ type: 'drop' });
    } else {
      moveStep(m, s.cfg.amp);
      m.x = FIELD.mid + s.cfg.amp * across(m) + s.wind.off;
    }
  } else if (--s.wait > 0) {
    // the horseshoe draws it in as it falls
    if (s.phase === 'falling' && drawn(s)) m.x += (top(s).x - m.x) / s.wait;
  } else {
    if (s.phase === 'falling') land(s);
    else if (s.phase === 'settle' && goalMet(s)) {
      // (first: the last floor asked for, on the last try, is a tower finished)
      s.status = 'won';
      events.push({ type: 'won' });
    } else if (s.lives <= 0) {
      s.status = 'lost';
      s.cause = s.phase === 'topple' ? 'lean' : 'slips';
      events.push({ type: 'lost', cause: s.cause });
    } else spawn(s, s.phase !== 'miss');
  }
  s.input.drop = false;
  return events;
}
