import { rand, randInt, type HasRng } from '../../kit/rng';
import type { BoostKind } from '../../kit/types';
import type { FruitKind, GameConfig, GameEvent, GameState, Item, PowerKind, Variant } from './types';

/** The simulation's fixed step: 60 a second. */
export const STEP_MS = 1000 / 60;
const DT = 1 / 60;

/** The field and what stands in it, in its own units (the same on every screen). */
export const FIELD = { w: 10, h: 12 } as const;
/** Where fruit hangs in the crowns, the basket's rim and the grass. */
export const HANG_Y = 1.1;
export const RIM_Y = 10.2;
export const GROUND_Y = 11.2;
/** The nearest a fruit lands to the field's sides. */
export const X_MIN = 0.7;
export const X_MAX = FIELD.w - 0.7;
const SIDE = 0.5;
/**
 * The basket: its pace under a key or a stick, how much a gift widens it, how far past its edge a fruit still counts
 * as caught (a child's catch is never stingier than it looks) and how deep under the rim its mouth reaches.
 */
export const BASKET = { speed: 9.5, wide: 1.5, pad: 0.22, depth: 0.45 } as const;
/** How long each timed power runs, in steps. */
export const POWER_STEPS = { wide: 12 * 60, magnet: 10 * 60, slow: 8 * 60, bounce: 10 * 60 } as const;
/** As the other games name it for the shop's tests: the same in ms. */
export const POWER_MS = { wide: 12_000, magnet: 10_000, slow: 8_000, bounce: 10_000 } as const;
/** Slow time: the share of its pace the game's own time keeps. */
export const SLOW = 0.55;
/** The magnet: how far to the side it reaches, how fast it draws a fruit in, and from how far down the field. */
const MAGNET = { reach: 3.4, pull: 3.6, from: 3 } as const;
export const POINTS = { fruit: 10, golden: 50, gift: 20, other: 5, melon: 100 } as const;
/** The trampoline: how fast it throws a fruit up and what draws it down again. It rises a third of the field and is back at the rim in some two seconds. */
export const BOUNCE = { up: 6.9, g: 5.6 } as const;
/** The stork: before which waves it comes (the third, then each third), its height and pace, and its melon's fall and swing. */
export const STORK = { every: 3, y: 2.7, pace: 4.2, rest: 260, fall: 2.3, swing: 0.8 } as const;
const GOLDEN_SPEED = 1.4;
const GIFT_SPEED = 0.85;
/** The pace a player is asked to keep between two fruit, in units a second: well under the basket's own under a key. */
const REACH = 5.5;
/** One more chance, where the clock runs out before the goal: this many seconds more. */
export const MORE_SEC = 15;
/** Endless: the quiet between two waves, in steps. */
const CALM_STEPS = 130;

/** The boosts an endless run can start with (D-174). */
export const BOOSTS: readonly BoostKind[] = ['shield', 'magnet', 'slow', 'chance'];

/** A basket that has not moved for this long (5 s) is left standing. */
const IDLE_STEPS = 300;

const clamp = (n: number, lo: number, hi: number): number => Math.max(lo, Math.min(hi, n));

export function createGame(cfg: GameConfig): GameState {
  const r = cfg.rules;
  return {
    cfg, rng: cfg.seed | 0, status: 'playing', step: 0, timeMs: 0, t: 0,
    items: [], queue: [], nextId: 1, movedAt: 0,
    basket: { x: FIELD.w / 2, px: FIELD.w / 2, w: r.basket },
    input: { target: null, dir: 0 },
    score: 0, combo: 0, maxCombo: 0, caught: 0, kindCaught: 0, goldens: 0, missed: 0, rotten: 0, slips: 0, spare: 0, shield: 0,
    power: { wide: 0, magnet: 0, slow: 0, bounce: 0 }, stork: null,
    wind: r.gusts ? 0 : r.wind, windTo: r.gusts ? 0 : r.wind, gustIn: r.gusts ? 150 : 0, gusts: 0,
    plan: { nextT: 0, x: FIELD.w / 2, lastT: 0, n: 0, giftT: r.giftEvery * 36, waveT: -1, visitT: -1 },
    wave: 1, goalMet: false, extra: 0, powerUpsUsed: 0,
  };
}

/** A run's boosts, put in before its first step (D-174): a power from the start, or one more mistake forgiven. */
export function applyBoosts(s: GameState, boosts: readonly BoostKind[]): void {
  for (const b of boosts) {
    if (b === 'chance') s.spare++;
    else if (b === 'shield') s.shield = 1;
    else if (b === 'magnet') s.power.magnet = POWER_STEPS.magnet * 2;
    else if (b === 'slow') s.power.slow = POWER_STEPS.slow * 2;
  }
}

/** The basket's width now (a gift may have widened it). */
export const basketWidth = (s: GameState): number => s.cfg.rules.basket * (s.power.wide > 0 ? BASKET.wide : 1);
/** What a fruit is worth times: one more for every two caught in a row, up to five. */
export const multiplier = (s: GameState): number => Math.max(1, Math.min(5, 1 + Math.floor(s.combo / 2)));
/** Mistakes the run still allows (-1 where none ever ends it). */
export const slipsLeft = (s: GameState): number => (s.cfg.rules.maxSlips > 0 ? Math.max(0, s.cfg.rules.maxSlips - s.slips) : -1);
/** What the third star counts: good fruit missed and rotten fruit caught. */
export const mistakes = (s: GameState): number => s.missed + s.rotten;
/** How far the goal has got, in its own count. */
export function progress(s: GameState): number {
  const g = s.cfg.goal;
  return !g ? 0 : g.type === 'score' ? s.score : g.type === 'kind' ? s.kindCaught : s.caught;
}
/** The game step a clocked harvest ends at. */
const clockEnd = (s: GameState): number => (s.cfg.clockSec + s.extra) * 60;
/** Whole seconds left on the harvest's clock (null where there is none). */
export const clockLeft = (s: GameState): number | null => (s.cfg.clockSec > 0 ? Math.max(0, Math.ceil((clockEnd(s) - s.t) / 60)) : null);
/**
 * A thing that leaves its branch gathers speed as it falls, `GRAVITY` units a second each second, up to its own `speed`,
 * and keeps that to the grass. `fallen` is the seconds it has been falling when it is at height `y`; `fallTime` the
 * seconds it still needs from there to the basket's rim.
 */
export const GRAVITY = 6;
const fallen = (y: number, speed: number): number => {
  const d = Math.max(0, y - HANG_Y);
  const run = (speed * speed) / (2 * GRAVITY);
  return d < run ? Math.sqrt((2 * d) / GRAVITY) : speed / GRAVITY + (d - run) / speed;
};
export const fallTime = (y: number, speed: number): number => Math.max(0, fallen(RIM_Y, speed) - fallen(y, speed));
/** How far a thing at height `y` falls in the next `dt` seconds. */
function fallBy(y: number, speed: number, dt: number): number {
  const t = fallen(y, speed);
  const speedUp = Math.max(0, Math.min(dt, speed / GRAVITY - t));
  return speedUp * GRAVITY * (t + speedUp / 2) + (dt - speedUp) * speed;
}
/** Game steps until a thing reaches the basket's rim. */
export const stepsToRim = (it: Item): number => it.hang + rimTime(it) * 60;
/** The seconds a thing in the air needs to the rim, from height `y`; one the trampoline threw up goes up first. */
export const rimTime = (it: Item, y = it.y): number =>
  it.vy === undefined ? fallTime(y, it.speed) : Math.max(0, (Math.sqrt(Math.max(0, it.vy * it.vy + 2 * BOUNCE.g * (RIM_Y - y))) - it.vy) / BOUNCE.g);
/** Where the melon is at height `y`: it swings, and hangs still again as it comes to the rim. */
const melonAt = (x: number, y: number): number => x + STORK.swing * Math.sin(((RIM_Y - y) / (RIM_Y - STORK.y)) * Math.PI * 3);
/** Where a thing will reach the basket's rim if the wind stays as it is: its shadow on the grass lies there. */
export const landingX = (s: GameState, it: Item): number => it.melonX ?? clamp(it.x + s.wind * rimTime(it), SIDE, FIELD.w - SIDE);

/* ---------------- input: plain values the screen writes before a step ---------------- */

/** A finger or the mouse: the basket's middle goes to `x` (in units from the field's left). Null lets go. */
export function aimAt(s: GameState, x: number | null): void { s.input.target = x; }
/** Keys or a stick: -1 left, 1 right, 0 still (a stick gives the values between). Holding a side lets go of a finger's place. */
export function hold(s: GameState, dir: number): void {
  s.input.dir = clamp(dir, -1, 1);
  if (dir) s.input.target = null;
}

/* ---------------- the planner: what falls, where and when ---------------- */

const events: GameEvent[] = [];

/** The seed of the `nth` thing of its sort (`what`), where two play at once: the same on both sides, whatever either child has done before. */
const seedOf = (s: GameState, what: number, nth: number): number => (s.cfg.seed ^ Math.imul(nth + 1, 0x9e3779b1) ^ Math.imul(what, 0x85ebca6b)) | 0;
/** Whose chance decides: the run's own, or that of the thing itself where two play at once. */
const chanceOf = (s: GameState, what: number, nth: number): HasRng => (s.cfg.shared ? { rng: seedOf(s, what, nth) } : s);

/** Endless: how far the waves have come (0 in a level, which keeps its pace). */
const grown = (s: GameState): number => (s.cfg.grow ? Math.floor(s.plan.n / s.cfg.grow.every) : 0);
/** The fall of a plain fruit now, in units a second. */
export function fallSpeed(s: GameState): number {
  const g = s.cfg.grow;
  return g ? Math.min(g.fallMax, s.cfg.rules.fall + g.fall * grown(s)) : s.cfg.rules.fall;
}
function gapSteps(s: GameState): number {
  const g = s.cfg.grow;
  return (g ? Math.max(g.gapMin, s.cfg.rules.gap * Math.pow(g.gapK, grown(s))) : s.cfg.rules.gap) * 60;
}
function rottenShare(s: GameState): number {
  const g = s.cfg.grow;
  return g ? Math.min(g.rottenMax, s.cfg.rules.rotten + g.rotten * grown(s)) : s.cfg.rules.rotten;
}
/** Game steps from a thing's showing in a crown to its landing, for the slowest thing a group may hold. */
const leadSteps = (s: GameState): number => (s.cfg.rules.hang + fallTime(HANG_Y, fallSpeed(s) * GIFT_SPEED * 0.94)) * 60 + 2;

/**
 * Between where fruit may land. A steady wind carries everything the same way, so the fruit is hung upwind of its
 * landing and lands a little off the windward side; gusts cannot be known ahead, so the fruit is hung nearer the
 * middle and the wind spreads it.
 */
function landLo(s: GameState): number {
  const r = s.cfg.rules;
  const carry = r.wind * fallTime(HANG_Y, fallSpeed(s));
  return r.gusts ? X_MIN + Math.abs(carry) * 0.5 : Math.max(X_MIN, SIDE + carry);
}
function landHi(s: GameState): number {
  const r = s.cfg.rules;
  const carry = r.wind * fallTime(HANG_Y, fallSpeed(s));
  return r.gusts ? X_MAX - Math.abs(carry) * 0.5 : Math.min(X_MAX, FIELD.w - SIDE + carry);
}
/** Half the widest the basket gets in this run. */
function widest(s: GameState): number {
  const r = s.cfg.rules;
  return (r.basket * (r.gifts.includes('wide') || r.firstGift === 'wide' ? BASKET.wide : 1)) / 2;
}
/** The least a rotten fruit lands from the middle of a basket that catches the good one beside it: its catch margin and room to stand. */
const apart = (s: GameState): number => widest(s) + BASKET.pad + (s.cfg.rules.gusts ? 0.8 : 0.55);

/** Plans one thing to land at `landT` (game time) on `x`: it shows in a crown early enough to wobble, then drops. */
function put(s: GameState, landT: number, x: number, kind: FruitKind, variant: Variant, power: PowerKind | null, must: boolean): void {
  const r = s.cfg.rules;
  // nothing is left in the air when a harvest's clock ends
  if (s.cfg.clockSec > 0 && landT > clockEnd(s) - 12) return;
  const speed = fallSpeed(s) * (power ? GIFT_SPEED : variant === 'golden' ? GOLDEN_SPEED : 1) * (0.94 + 0.12 * rand(s));
  const fallSteps = fallTime(HANG_Y, speed) * 60;
  const x0 = clamp(x - (r.gusts ? 0 : r.wind) * (fallSteps / 60), SIDE, FIELD.w - SIDE);
  s.queue.push({ id: s.nextId++, kind, variant, power, must, x: x0, y: HANG_Y, px: x0, py: HANG_Y, speed, hang: r.hang * 60, at: landT - fallSteps - r.hang * 60 });
}

/** A good fruit (or a golden one): it counts unless the goal names another kind, and the planner goes on from where it lands. */
function fruit(s: GameState, landT: number, x: number, kind: FruitKind, golden = false): void {
  const goal = s.cfg.goal;
  put(s, landT, x, kind, golden ? 'golden' : 'plain', null, !golden && (goal?.type !== 'kind' || kind === goal.kind));
  s.plan.x = x;
  s.plan.lastT = landT;
}

function pickKind(s: GameState): FruitKind {
  const goal = s.cfg.goal;
  if (goal?.type === 'kind' && goal.kind && rand(s) < 0.55) return goal.kind;
  const kinds = s.cfg.rules.kinds;
  return kinds[randInt(s, kinds.length)] ?? 'apple';
}

/** Whether the basket has been left standing. (Where two play at once the fruit falls the same for both, and nobody's basket moves it.) */
const idle = (s: GameState): boolean => !s.cfg.shared && s.step - s.movedAt > IDLE_STEPS;

/** A landing place a player can reach from the last one in the time between the two, and never the same place twice. */
function pickX(s: GameState, landT: number, lo: number, hi: number): number {
  const p = s.plan;
  const reach = clamp((REACH * (landT - p.lastT)) / 60, 1.2, 5);
  let x = p.x + (rand(s) * 2 - 1) * reach;
  if (Math.abs(x - p.x) < 0.9) x = p.x + (x < p.x ? -0.9 : 0.9);
  if (x < lo || x > hi) x = p.x - (x - p.x);
  x = clamp(x, lo, hi);
  // a basket left standing is not fed: what comes next lands beside it, on the side with more room (D-204: an empty
  // hand finished a level that no clock ends)
  const b = s.basket;
  const least = b.w / 2 + BASKET.pad + 0.3;
  if (idle(s)) {
    // (gusts carry fruit about as it falls: it hangs at the field's far side then)
    if (s.cfg.rules.gusts) return b.x < FIELD.w / 2 ? X_MAX : X_MIN;
    if (Math.abs(x - b.x) < least) x = b.x < FIELD.w / 2 ? b.x + least + rand(s) : b.x - least - rand(s);
  }
  return clamp(x, lo, hi);
}

/** One good fruit, sometimes with a rotten one beside it, sometimes golden. */
function single(s: GameState, t0: number, lo: number, hi: number, gap: number): void {
  const from = s.plan.x;
  const x = pickX(s, t0, lo, hi);
  const kind = pickKind(s);
  if (idle(s) || rand(s) >= rottenShare(s)) { fruit(s, t0, x, kind, rand(s) < s.cfg.rules.golden); return; }
  // (measured from where the basket's middle can be: by the field's side it cannot stand right under the fruit)
  const half = widest(s);
  const mid = clamp(x, half, FIELD.w - half);
  const least = apart(s);
  const d = least + rand(s) * 1.2;
  // where the fruit comes fast, the rotten one lands beyond the good one, not on the way to it
  let side = gap < 66 ? (x >= from ? 1 : -1) : rand(s) < 0.5 ? -1 : 1;
  if ((side > 0 ? hi - mid : mid - lo) < d) side = -side;
  const room = side > 0 ? hi - mid : mid - lo;
  if (room >= least) put(s, t0 + rand(s) * 12 - 6, mid + side * Math.min(d, room), pickKind(s), 'rotten', null, false);
  fruit(s, t0, x, kind);
}

/** The next group of fruit, landing from `plan.nextT` on. */
function nextGroup(s: GameState): void {
  const r = s.cfg.rules;
  const p = s.plan;
  const g = s.cfg.grow;
  if (s.cfg.shared) s.rng = seedOf(s, 1, p.n);
  const wave = !!g && p.n > 0 && p.n % g.every === 0;
  if (wave) {
    // the stork comes in the quiet, once the last fruit is down, and the wave waits for it
    if ((p.n / g.every) % STORK.every === STORK.every - 1) { p.visitT = Math.max(p.lastT, s.t); p.nextT += STORK.rest; }
    p.nextT += CALM_STEPS;
  }
  const gap = gapSteps(s);
  const lead = leadSteps(s);
  // (for two, by the plan alone: slow time brings the one of them to it a part of a step later)
  const t0 = Math.max(p.nextT, (s.cfg.shared ? 0 : s.t) + lead);
  if (s.cfg.clockSec > 0 && t0 > clockEnd(s) - 12) { p.nextT = Infinity; return; }
  if (wave) p.waveT = t0 - lead;
  const lo = landLo(s);
  const hi = landHi(s);
  let last = t0;
  let rest = 1;
  const roll = r.patterns[randInt(s, r.patterns.length)] ?? 'single';
  // (a row or a zigzag would cross a basket left standing)
  const kind = idle(s) ? 'single' : roll;
  const gift = p.n === 0 && r.firstGift ? r.firstGift : r.gifts.length && t0 >= p.giftT ? r.gifts[randInt(s, r.gifts.length)]! : null;

  if (gift) {
    const x = pickX(s, t0, lo, hi);
    put(s, t0, x, 'apple', 'plain', gift, false);
    p.x = x;
    p.lastT = t0;
    p.giftT = t0 + r.giftEvery * 60 * (0.8 + 0.4 * rand(s));
    rest = 0.8;
  } else if (kind === 'row' || kind === 'rush') {
    // a row across the field, one after another: a sweep of the basket (a rush is a row of golden ones)
    const n = 3 + randInt(s, kind === 'rush' ? 2 : 3);
    const each = Math.max(18, gap * 0.5);
    const stride = 1 + 0.4 * rand(s);
    const span = stride * (n - 1);
    let x = pickX(s, t0, lo, hi);
    let dir = rand(s) < 0.5 ? -1 : 1;
    if (x + dir * span < lo || x + dir * span > hi) dir = -dir;
    x = dir > 0 ? clamp(x, lo, Math.max(lo, hi - span)) : clamp(x, Math.min(hi, lo + span), hi);
    const k = pickKind(s);
    for (let i = 0; i < n; i++) fruit(s, t0 + i * each, clamp(x + dir * stride * i, lo, hi), k, kind === 'rush');
    last = t0 + (n - 1) * each;
    rest = 1.25;
  } else if (kind === 'zigzag') {
    // there and back between two places
    const n = 4 + randInt(s, 3);
    const each = Math.max(24, gap * 0.6);
    const swing = Math.min(3.2, ((REACH * each) / 60) * 0.85, (hi - lo) * 0.8);
    const x = pickX(s, t0, lo, hi);
    const dir = x + swing > hi ? -1 : x - swing < lo ? 1 : rand(s) < 0.5 ? -1 : 1;
    const k = pickKind(s);
    for (let i = 0; i < n; i++) fruit(s, t0 + i * each, clamp(x + (i % 2 ? dir * swing : 0), lo, hi), k);
    last = t0 + (n - 1) * each;
    rest = 1.25;
  } else if (kind === 'pair') {
    // two at once, far apart: a good fruit, and a golden one or a gift across the field. A choice.
    const x = pickX(s, t0, lo, hi);
    const far = clamp(x > FIELD.w / 2 ? x - 4.4 - rand(s) : x + 4.4 + rand(s), lo, hi);
    const bonus = r.gifts.length > 0 && rand(s) < 0.3 ? r.gifts[randInt(s, r.gifts.length)]! : null;
    put(s, t0, far, pickKind(s), bonus ? 'plain' : 'golden', bonus, false);
    fruit(s, t0, x, pickKind(s));
  } else if (kind === 'trap' && hi - lo >= apart(s) * 2 + 0.6) {
    // a good fruit between two rotten ones: stand right under it (it lands a little later, there is a way in to find)
    const d = apart(s);
    last = t0 + 24;
    const x = pickX(s, last, lo + d, hi - d);
    put(s, last + 4, x - d - 0.3 * rand(s), pickKind(s), 'rotten', null, false);
    put(s, last - 4, x + d + 0.3 * rand(s), pickKind(s), 'rotten', null, false);
    fruit(s, last, x, pickKind(s));
  } else single(s, t0, lo, hi, gap);

  p.n++;
  p.nextT = last + gap * rest;
}

/* ---------------- a step ---------------- */

/** A mistake: forgiven by a spare, or counted against the run's limit where the run has one. Returns whether the run goes on. */
function slip(s: GameState, counted: boolean): boolean {
  if (!counted) return false;
  if (s.spare > 0) { s.spare--; return true; }
  s.slips++;
  return false;
}

function endIfSpent(s: GameState): void {
  if (s.cfg.rules.maxSlips > 0 && s.slips >= s.cfg.rules.maxSlips) {
    // the harvest stops here; where its goal was met already, it is a harvest brought in
    if (s.cfg.goal && progress(s) >= s.cfg.goal.n) { s.status = 'won'; events.push({ type: 'won' }); return; }
    s.status = 'lost';
    s.cause = 'slips';
    events.push({ type: 'lost', cause: 'slips' });
  }
}

/** Something fell into the basket. */
function take(s: GameState, it: Item): void {
  if (it.melonX !== undefined) {
    s.score += POINTS.melon;
    events.push({ type: 'melon', x: it.x, points: POINTS.melon });
    return;
  }
  if (it.power) {
    s.powerUpsUsed++;
    if (it.power === 'shield') s.shield = 1;
    // (never less than what is left: the shop's start is longer than a gift's)
    else s.power[it.power] = Math.max(s.power[it.power], POWER_STEPS[it.power]);
    s.score += POINTS.gift;
    events.push({ type: 'gift', x: it.x, power: it.power, points: POINTS.gift });
    return;
  }
  if (it.variant === 'rotten') {
    if (s.shield > 0) {
      s.shield--;
      events.push({ type: 'rotten', x: it.x, shielded: true, spare: false, left: slipsLeft(s) });
      return;
    }
    s.rotten++;
    s.combo = 0;
    const spare = slip(s, s.cfg.rules.maxSlips > 0);
    events.push({ type: 'rotten', x: it.x, shielded: false, spare, left: slipsLeft(s) });
    endIfSpent(s);
    return;
  }
  s.caught++;
  if (!it.must && it.variant !== 'golden') {
    // a kind the goal does not ask for: a few points, and nothing else changes
    s.score += POINTS.other;
    events.push({ type: 'catch', x: it.x, kind: it.kind, golden: false, points: POINTS.other, combo: s.combo, counted: false });
    return;
  }
  const golden = it.variant === 'golden';
  s.combo++;
  if (s.combo > s.maxCombo) s.maxCombo = s.combo;
  if (golden) s.goldens++;
  if (s.cfg.goal?.type === 'kind' && it.kind === s.cfg.goal.kind) s.kindCaught++;
  const points = (golden ? POINTS.golden : POINTS.fruit) * multiplier(s) * (it.vy === undefined ? 1 : 2);
  s.score += points;
  events.push({ type: 'catch', x: it.x, kind: it.kind, golden, points, combo: s.combo, counted: true });
}

/** Something reached the grass. Only a good fruit that counts is a loss. */
function land(s: GameState, it: Item): void {
  // the trampoline throws up again whatever is worth catching
  if (s.power.bounce > 0 && (it.must || it.variant === 'golden' || it.power)) {
    it.y = GROUND_Y - 0.2;
    it.vy = -BOUNCE.up;
    s.items.push(it);
    events.push({ type: 'bounce', x: it.x });
    return;
  }
  // (what it threw up and let go of as it was folded away is no loss)
  if (!it.must || it.vy !== undefined) {
    events.push({ type: 'gone', x: it.x, variant: it.variant, gift: !!it.power });
    return;
  }
  s.missed++;
  s.combo = 0;
  const counted = s.cfg.rules.maxSlips > 0 && s.cfg.rules.strict;
  const spare = slip(s, counted);
  events.push({ type: 'miss', x: it.x, kind: it.kind, counted, spare, left: slipsLeft(s) });
  endIfSpent(s);
}

/** One step of 1/60 s. Returns what happened (the same array each time: read it before the next step). */
export function tick(s: GameState): readonly GameEvent[] {
  events.length = 0;
  if (s.status !== 'playing') return events;
  const r = s.cfg.rules;
  const p = s.plan;
  s.step++;
  s.timeMs += STEP_MS;
  // the game's own time: slow time stretches it
  const rate = s.power.slow > 0 ? SLOW : 1;
  s.t += rate;

  // the powers run down
  if (s.power.wide > 0) s.power.wide--;
  if (s.power.magnet > 0) s.power.magnet--;
  if (s.power.slow > 0) s.power.slow--;
  if (s.power.bounce > 0) s.power.bounce--;

  // the basket: to the finger's place at once (a child's hand is the basket), or along at a steady pace under a key
  const b = s.basket;
  b.px = b.x;
  b.w = basketWidth(s);
  if (s.input.target !== null) b.x = s.input.target;
  else if (s.input.dir) b.x += s.input.dir * BASKET.speed * DT;
  b.x = clamp(b.x, b.w / 2, FIELD.w - b.w / 2);
  if (Math.abs(b.x - b.px) > 0.01) s.movedAt = s.step;

  // the wind: a gust turns it every few seconds, and it comes round slowly
  if (r.gusts) {
    s.gustIn -= rate;
    if (s.gustIn <= 0) {
      const by = chanceOf(s, 2, s.gusts++);
      const dir = s.windTo === 0 ? (rand(by) < 0.5 ? -1 : 1) : rand(by) < 0.25 ? 0 : -Math.sign(s.windTo);
      s.windTo = dir * r.wind;
      s.gustIn = Math.round((4 + 3 * rand(by)) * 60);
      events.push({ type: 'gust', dir });
    }
    const turn = 1.4 * DT * rate;
    s.wind += clamp(s.windTo - s.wind, -turn, turn);
  }

  // what comes next, planned just before it shows; then what shows now
  for (let n = 0; n < 4 && s.t + leadSteps(s) >= p.nextT; n++) nextGroup(s);
  if (p.waveT >= 0 && s.t >= p.waveT) {
    p.waveT = -1;
    s.wave++;
    events.push({ type: 'wave', wave: s.wave });
  }
  if (p.visitT >= 0 && s.t >= p.visitT) {
    p.visitT = -1;
    const by = chanceOf(s, 3, s.wave);
    const dir = rand(by) < 0.5 ? -1 : 1;
    s.stork = { x: dir > 0 ? -1.5 : FIELD.w + 1.5, dir, drop: 3 + 4 * rand(by) };
    events.push({ type: 'stork' });
  }
  if (s.stork) {
    const k = s.stork;
    k.x += k.dir * STORK.pace * rate * DT;
    if (k.drop !== null && (k.x - k.drop) * k.dir >= 0) {
      s.items.push({ id: s.nextId++, kind: 'apple', variant: 'plain', power: null, must: false, x: k.drop, y: STORK.y, px: k.drop, py: STORK.y, speed: STORK.fall, hang: 0, at: s.t, melonX: k.drop });
      k.drop = null;
    }
    if (k.x < -2.5 || k.x > FIELD.w + 2.5) s.stork = null;
  }
  for (let i = s.queue.length - 1; i >= 0; i--) {
    const q = s.queue[i]!;
    if (q.at > s.t) continue;
    s.queue.splice(i, 1);
    s.items.push(q);
    events.push({ type: 'spawn', x: q.x });
  }

  // what falls: into the basket, or on to the grass
  // (a rotten fruit counts only over the basket as it is drawn: one that falls past its edge fell past)
  const reach = b.w / 2 + BASKET.pad;
  const magnet = s.power.magnet > 0;
  for (let i = s.items.length - 1; i >= 0 && s.status === 'playing'; i--) {
    const it = s.items[i]!;
    it.px = it.x;
    it.py = it.y;
    if (it.hang > 0) { it.hang -= rate; continue; }
    if (it.vy === undefined) it.y += fallBy(it.y, it.speed, rate * DT);
    else { it.vy += BOUNCE.g * rate * DT; it.y += it.vy * rate * DT; }
    if (it.melonX !== undefined) it.x = melonAt(it.melonX, it.y);
    else it.x += s.wind * rate * DT;
    if (magnet && it.melonX === undefined && it.variant !== 'rotten' && it.y > MAGNET.from && Math.abs(b.x - it.x) < MAGNET.reach) {
      const pull = MAGNET.pull * DT;
      it.x += clamp(b.x - it.x, -pull, pull);
    }
    it.x = clamp(it.x, SIDE, FIELD.w - SIDE);
    if (!(it.vy! < 0) && it.y >= RIM_Y - 0.15 && it.y <= RIM_Y + BASKET.depth && Math.abs(it.x - b.x) <= (it.variant === 'rotten' ? b.w / 2 : reach)) {
      s.items.splice(i, 1);
      take(s, it);
    } else if (!(it.vy! < 0) && it.y >= GROUND_Y - 0.2) {
      s.items.splice(i, 1);
      land(s, it);
    }
  }
  if (s.status !== 'playing') return events;

  // the goal: a level with no clock ends as it is met; a harvest runs to its clock's end
  const goal = s.cfg.goal;
  if (goal) {
    const met = progress(s) >= goal.n;
    if (s.cfg.clockSec <= 0) {
      if (met) { s.status = 'won'; events.push({ type: 'won' }); }
    } else {
      if (met && !s.goalMet) { s.goalMet = true; events.push({ type: 'goal' }); }
      if (s.t >= clockEnd(s)) {
        if (s.goalMet) { s.status = 'won'; events.push({ type: 'won' }); }
        else if (s.spare > 0) {
          s.spare--;
          s.extra += MORE_SEC;
          p.nextT = s.t;
          events.push({ type: 'more' });
        }
        else { s.status = 'lost'; s.cause = 'time'; events.push({ type: 'lost', cause: 'time' }); }
      }
    }
  }
  return events;
}
