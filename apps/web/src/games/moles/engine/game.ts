import { rand, randInt, type HasRng } from '../../kit/rng';
import type { BoostKind } from '../../kit/types';
import { POINTS, SWEEP_STEPS, buildScript, pickKind } from './script';
import { FRIENDS, GIFTS, type GameConfig, type GameEvent, type GameState, type GiftKind, type Goal, type Hole, type Kind, type Leaving, type MoleKind, type Plan } from './types';

export { POINTS } from './script';

/** The simulation's fixed step: 60 a second. */
export const STEP_MS = 1000 / 60;

/** How long a thing takes to come out (the picture's; it can be tapped from the first step) and to go back in. */
export const RISE_STEPS = 10;
export const DOWN_STEPS = 16;
/** A tickled mole giggles a moment on its way down. */
export const GIGGLE_STEPS = 30;
/** How long each kind stays up, as a share of a plain mole's stay. */
export const STAY: Record<Kind, number> = { mole: 1, helmet: 1.5, quick: 0.6, gold: 0.7, sleepy: 0.9, friend: 0.85, slow: 1.4, sun: 1.4, scare: 1.4, feather: 1.4 };
/** A gift never stays less than this. */
const GIFT_STEPS = 3 * 60;
/** The scarecrow's moles stay up this long, and leave without a carrot. */
export const SCARE_STEPS = 4.5 * 60;
/** How long a gift's power runs, and how long the shop's (D-174). */
export const POWER_STEPS = { slow: 10 * 60, double: 12 * 60, feather: 9 * 60 } as const;
export const BOOST_STEPS = { slow: 60 * 60, double: 40 * 60 } as const;
/**
 * Endless: after every so many waves the moles come in a parade (D-254), one after another along the burrows, so far
 * apart (a share of the garden's first pause). None of them takes a carrot; the last brings one back.
 */
export const PARADE_EVERY = 3;
const PARADE_GAP = 0.42;
/** The shop's fence stops this many moles. */
export const FENCE = 2;
/** Where a garden eases (`Plan.ease`): after a carrot is taken nothing new rises for this long, and each mole already out stays at least that long more. */
export const BREATH_STEPS = 90;
export const WAIT_STEPS = 150;
export const MAX_COMBO = 5;
/** One more chance, where the clock runs out before the goal: this many seconds more. */
export const MORE_SEC = 15;
/** Taps that may wait for one step. */
const MAX_TAPS = 8;

/** The boosts an endless run can start with (D-174). */
export const BOOSTS: readonly BoostKind[] = ['slow', 'double', 'chance', 'shield'];

/**
 * Laughter that catches (D-284). A tickled mole's laugh rings on from its burrow for so many steps; another tickled
 * meanwhile laughs with it, and enough of them one after another roll together into a ball, which waits in the barrow
 * (two at most) until the child lets it go. Each ball made asks one mole more of the next, up to `MOST_CHAIN`; in the
 * biggest garden, where many are out at once, two more, up to `MOST_CHAIN_BIG`: a ball stays a rare thing there too.
 */
export const RING_STEPS = 90;
export const ringSteps = (s: GameState): number => s.cfg.ring ?? RING_STEPS;
/** It makes at least so many laugh (three, that of two balls): where fewer are out it calls the next ones up, of those due within so many steps. */
const COMPANY = 2;
const CALL_AHEAD = 6 * 60;
export const MOST_BALLS = 2;
export const MOST_CHAIN = 6;
export const MOST_CHAIN_BIG = 8;
/** The ball let go: it hops out of the barrow (two join first), then its laughter crosses the garden in so many steps; that of two stays in it for a while. */
export const HOP_STEPS = 6;
export const JOIN_STEPS = 14;
export const CROSS_STEPS = 34;
export const LINGER_STEPS = 150;
/** Those it makes laugh laugh longer, so the whole garden does it together. */
export const WAVE_GIGGLE = 56;

const STEALS: Record<MoleKind, boolean> = { mole: true, helmet: true, quick: true, sleepy: true, gold: false };
export const isGift = (k: Kind | null): k is GiftKind => k === 'slow' || k === 'sun' || k === 'scare' || k === 'feather';
export const isMole = (k: Kind | null): k is MoleKind => k !== null && k !== 'friend' && !isGift(k);

/* ---------------- the keys: every burrow has its own, placed as on a keyboard ---------------- */

/** The letters of the burrows, row by row (a grid is at most 4 by 3). */
export const KEY_ROWS = ['qwer', 'asdf', 'zxcv'] as const;
/** The letter on a burrow. */
export const keyOf = (hole: number, cols: number): string => KEY_ROWS[Math.floor(hole / cols)]?.[hole % cols] ?? '';
/** The burrow a key means: its letter by place, or its number in reading order (1 to 9, then 0, - and = as they follow on the keyboard). -1: none. */
export function holeForKey(key: string, cols: number, rows: number): number {
  if (key.length !== 1) return -1;
  for (let r = 0; r < rows; r++) {
    const c = KEY_ROWS[r]!.indexOf(key);
    if (c >= 0 && c < cols) return r * cols + c;
  }
  const n = '1234567890-='.indexOf(key);
  return n < cols * rows ? n : -1;
}

/* ---------------- a run ---------------- */

const newHole = (): Hole => ({ kind: null, phase: 'down', t: 0, len: 0, hp: 0, who: 0, stage: 0, safe: false, march: 0, how: 'left', hitAt: -1000 });

export function createGame(cfg: GameConfig): GameState {
  const s: GameState = {
    cfg, rng: cfg.seed | 0, status: 'playing', step: 0, timeMs: 0,
    holes: Array.from({ length: cfg.grid.cols * cfg.grid.rows }, newHole),
    script: [], next: 0, taps: [], tapAt: -1000, cursor: 0,
    carrots: cfg.carrots, spare: 0, fence: 0, oops: 0,
    score: 0, combo: 0, maxCombo: 0, power: { slow: 0, double: 0, feather: 0 },
    laugh: { at: [], left: 0, need: cfg.laugh ?? 0 }, balls: 0, letGo: false, roll: null,
    tickled: 0, golds: 0, stolen: 0, mistakes: 0, gifts: 0, goalMet: false, extra: 0,
    wave: 1, waveLeft: cfg.pace ? cfg.pace.waveSec * 60 : 0, rest: 0, spawnIn: 60, giftIn: -1, nextGrow: cfg.pace ? cfg.pace.regrow : 0,
    parade: 0, paradeIn: 0, turns: 0, due: null, meant: [-1, -1], early: [],
  };
  if (cfg.plan) s.script = buildScript(s, cfg.plan, cfg.grid.cols, cfg.grid.rows);
  return s;
}

/** A run's boosts, put in before its first step (D-174). */
export function applyBoosts(s: GameState, boosts: readonly BoostKind[]): void {
  for (const b of boosts) {
    if (b === 'chance') s.spare++;
    else if (b === 'shield') s.fence = FENCE;
    else if (b === 'slow') s.power.slow = BOOST_STEPS.slow;
    else if (b === 'double') s.power.double = BOOST_STEPS.double;
  }
}

export const multiplier = (s: GameState): number => Math.max(1, Math.min(MAX_COMBO, s.combo));
/** The steps of an adventure round, and the seconds left on its clock (null in endless, which has none). */
export const totalSteps = (s: GameState): number => (s.cfg.plan ? s.cfg.plan.sec * 60 + s.extra : 0);
export const timeLeft = (s: GameState): number | null => (s.cfg.plan ? Math.max(0, Math.ceil((totalSteps(s) - s.step) / 60)) : null);

/** Whether the level's goal is reached now. */
export function goalReached(s: GameState): boolean {
  const g = s.cfg.goal;
  if (!g) return false;
  return g.kind === 'count' ? s.tickled >= g.n : g.kind === 'score' ? s.score >= g.n : g.kind === 'gold' ? s.golds >= g.n : s.carrots >= g.n;
}

/* ---------------- input: plain values the screen writes before a step ---------------- */

/** A tap on a burrow (a finger, the mouse, its key). It is taken at the next step. */
export function tapAt(s: GameState, hole: number): void {
  if (hole >= 0 && hole < s.holes.length && s.taps.length < MAX_TAPS) s.taps.push(hole);
}
/** The cursor of the arrow keys and the gamepad: one burrow across or down, never off the grid. */
export function moveCursor(s: GameState, dx: number, dy: number): void {
  const { cols, rows } = s.cfg.grid;
  const c = Math.max(0, Math.min(cols - 1, (s.cursor % cols) + dx));
  const r = Math.max(0, Math.min(rows - 1, Math.floor(s.cursor / cols) + dy));
  s.cursor = r * cols + c;
}
/** A tap on the burrow under the cursor (Space, Enter, the pad's A). */
export function tapCursor(s: GameState): void { tapAt(s, s.cursor); }

/** Lets the ball of laughter go (both, where two wait). It is taken at the next step; nothing happens where none waits. */
export function letGo(s: GameState): void { if (s.balls > 0) s.letGo = true; }

/* ---------------- a step ---------------- */

const events: GameEvent[] = [];

/**
 * How far the garden has eased (`Plan.ease`): 0 until the second carrot is taken, then one more with each. The first
 * carrot lost brings only a breather, so a round with one mistake at most (the third star) is never an eased one.
 */
export const eased = (s: GameState): number => (s.cfg.plan && s.cfg.plan.ease > 0 ? Math.max(0, s.stolen - 1) : 0);

/** How long the crumbs wiggle, and how long a plain mole stays up now, in steps. */
const tellSteps = (s: GameState): number => Math.round((s.cfg.plan ?? s.cfg.pace!).tell * 60);
export function stayNow(s: GameState): number {
  const plan = s.cfg.plan;
  if (plan) return (plan.stay[0] + (plan.stay[1] - plan.stay[0]) * Math.min(1, s.step / totalSteps(s))) * 60 * (1 + plan.ease * eased(s));
  const p = s.cfg.pace!;
  return Math.max(p.stay[1], p.stay[0] * Math.pow(p.ramp, (s.wave - 1) * 0.6)) * 60;
}
/** Endless: the pause between pop-ups in this wave, in seconds. */
export const gapNow = (s: GameState): number => Math.max(s.cfg.pace!.gap[1], s.cfg.pace!.gap[0] * Math.pow(s.cfg.pace!.ramp, s.wave - 1));
/** How many things may be up or coming at once: the plan's own number, one fewer each time the garden eases; in endless, more as the waves go. */
export function capNow(s: GameState): number {
  const plan = s.cfg.plan;
  if (plan) return Math.max(1, plan.cap - eased(s));
  return Math.min(2 + Math.floor((s.wave - 1) / 2), Math.max(2, Math.floor(s.holes.length * 0.45)));
}

/** Two gardens at once: the chance of the `nth` thing of its sort (`what`), the same in both whatever either child has done before. */
const chanceOf = (s: GameState, what: number, nth: number): HasRng =>
  ({ rng: (s.cfg.seed ^ Math.imul(nth + 1, 0x9e3779b1) ^ Math.imul(what, 0x85ebca6b)) | 0 });

/** The burrow meant, or where that one is taken the next free one after it; -1: none. */
function freeFrom(s: GameState, meant: number): number {
  for (let k = 0; k < s.holes.length; k++) { const i = (meant + k) % s.holes.length; if (s.holes[i]!.kind === null) return i; }
  return -1;
}

/** A free burrow at random (not `not`), or -1. */
function freeHole(s: GameState, not = -1): number {
  let n = 0;
  for (let i = 0; i < s.holes.length; i++) if (s.holes[i]!.kind === null && i !== not) n++;
  if (!n) return -1;
  let k = randInt(s, n);
  for (let i = 0; i < s.holes.length; i++) if (s.holes[i]!.kind === null && i !== not && k-- === 0) return i;
  return -1;
}

function put(s: GameState, i: number, kind: Kind, phase: Hole['phase'], len: number, safe = false, by: HasRng = s): Hole {
  const h = s.holes[i]!;
  h.kind = kind; h.phase = phase; h.t = 0; h.len = len;
  h.hp = kind === 'helmet' ? 2 : 1;
  h.who = kind === 'friend' ? randInt(by, FRIENDS.length) : 0;
  h.stage = 0; h.safe = safe; h.march = 0; h.how = 'left'; h.hitAt = -1000;
  return h;
}

/** Something starts to come: the crumbs wiggle at a free burrow (`hole` when it is free, any other when not). False: no room. */
function spawn(s: GameState, kind: Kind, hole: number, by: HasRng = s): boolean {
  const i = hole >= 0 && s.holes[hole]?.kind === null ? hole : freeHole(s);
  if (i < 0) return false;
  put(s, i, kind, 'tell', tellSteps(s), false, by);
  events.push({ type: 'tell', hole: i });
  return true;
}

/** The things up or coming that count towards the room there is (the scarecrow's moles do not). */
function busy(s: GameState): number {
  let n = 0;
  for (const h of s.holes) if (h.kind !== null && h.phase !== 'down' && !h.safe) n++;
  return n;
}

function leave(h: Hole, how: Leaving): void {
  h.phase = 'down';
  h.t = 0;
  h.len = how === 'tickled' ? GIGGLE_STEPS : DOWN_STEPS;
  h.how = how;
}

/** Points for a good tap: the combo grows, and the points with it. */
function award(s: GameState, base: number): number {
  s.combo++;
  if (s.combo > s.maxCombo) s.maxCombo = s.combo;
  const points = base * multiplier(s) * (s.power.double > 0 ? 2 : 1);
  s.score += points;
  return points;
}

function takeGift(s: GameState, kind: GiftKind, hole: number): void {
  s.gifts++;
  if (kind === 'slow') s.power.slow = Math.max(s.power.slow, POWER_STEPS.slow);
  else if (kind === 'sun') s.power.double = Math.max(s.power.double, POWER_STEPS.double);
  else if (kind === 'feather') s.power.feather = Math.max(s.power.feather, POWER_STEPS.feather);
  else {
    // the scarecrow: a mole jumps out of every free burrow, and none of them takes a carrot
    for (let i = 0; i < s.holes.length; i++) if (s.holes[i]!.kind === null) put(s, i, 'mole', 'up', SCARE_STEPS, true);
  }
  events.push({ type: 'gift', hole, kind });
}

/** The burrows next door (left, right, above, below): where the big feather reaches. */
export function nextDoor(i: number, cols: number, rows: number): number[] {
  const c = i % cols;
  const out: number[] = [];
  if (c > 0) out.push(i - 1);
  if (c < cols - 1) out.push(i + 1);
  if (i >= cols) out.push(i - cols);
  if (i < cols * (rows - 1)) out.push(i + cols);
  return out;
}

/** The big feather: a tap tickles the moles out next door too. Friends and gifts there are only brushed: nothing happens to them. */
function brush(s: GameState, i: number): number {
  if (s.power.feather <= 0) return 0;
  const { cols, rows } = s.cfg.grid;
  const near = nextDoor(i, cols, rows).filter((n) => s.holes[n]!.phase === 'up' && isMole(s.holes[n]!.kind));
  events.push({ type: 'brush', hole: i, reached: near.length });
  for (const n of near) tickle(s, n);
  return near.length;
}

/** The burrow just tickled laughs with those that still do; enough of them roll into a ball. */
function catches(s: GameState, i: number): void {
  const l = s.laugh;
  if (!l.need) return;
  // (with the barrow full it only laughs: there is no room for another)
  const full = s.balls >= MOST_BALLS;
  if (l.left <= 0 || full) l.at = [];
  l.at.push(i);
  l.left = ringSteps(s);
  if (full) return;
  events.push({ type: 'laugh', hole: i, n: l.at.length, need: l.need });
  if (l.at.length < l.need) return;
  s.balls++;
  events.push({ type: 'ball', hole: i, balls: s.balls, from: l.at });
  l.at = [];
  l.left = 0;
  l.need = s.cfg.grid.cols > 3 ? Math.min(MOST_CHAIN_BIG, l.need + 2) : Math.min(MOST_CHAIN, l.need + 1);
}

/** The step of its way on which a ball let go reaches burrow `i`: the laughter goes out from the barrow, under the garden's right corner. */
export function reachAt(i: number, cols: number, rows: number, big: boolean): number {
  const far = (c: number, r: number) => Math.hypot(cols - 0.6 - c, (rows - r) * 1.3);
  return (big ? JOIN_STEPS : HOP_STEPS) + Math.round((CROSS_STEPS * (far(i % cols, Math.floor(i / cols)) - 1.3)) / (far(0, 0) - 1.3));
}

/**
 * The ball of laughter on its way. Every mole out where it passes laughs too, a pot or no pot, and one whose crumbs stir
 * comes to see what is so funny. That of two balls stays in the garden a while: whoever comes out laughs. Friends only laugh
 * along, and gifts wait for a finger. Where hardly anyone is out, those who would come next come at once (`call`); a ball
 * that met nobody all the same rolls home into the barrow.
 */
function rolling(s: GameState): void {
  if (s.letGo && !s.roll && s.balls > 0) {
    s.roll = { t: 0, big: s.balls > 1, n: 0, turn: s.holes.map(() => 0) };
    s.balls = 0;
    events.push({ type: 'roll', big: s.roll.big });
    call(s, s.roll.big ? COMPANY + 1 : COMPANY);
  }
  s.letGo = false;
  const w = s.roll;
  if (!w) return;
  w.t++;
  const { cols, rows } = s.cfg.grid;
  for (let i = 0; i < s.holes.length; i++) {
    const h = s.holes[i]!;
    if (w.t < reachAt(i, cols, rows, w.big)) continue;
    const first = w.turn[i] === 0;
    if (first) w.turn[i] = 1;
    if (!isMole(h.kind) || !(first || w.big || w.turn[i] === 2)) continue;
    if (h.phase === 'tell') { h.len = Math.min(h.len, h.t + 1); w.turn[i] = 2; }
    // (it is out before it laughs)
    if (h.phase !== 'up') continue;
    if (h.t < RISE_STEPS) { w.turn[i] = 2; continue; }
    w.turn[i] = 1;
    if (h.hp > 1) { h.hp = 1; events.push({ type: 'pot', hole: i, wave: true }); }
    tickle(s, i, true);
    w.n++;
  }
  if (w.t >= rollSteps(w.big)) {
    s.roll = null;
    if (!w.n) s.balls = Math.min(MOST_BALLS, s.balls + (w.big ? 2 : 1));
    events.push({ type: 'rolled', big: w.big, n: w.n });
  }
}

/**
 * Laughter calls: with fewer than `want` moles out or coming, the next ones come now, each instead of its own time: out of
 * the round's script, before the next pause in endless, and for two at once off the turns to come. So a round has as many
 * moles as ever. The calm after a wave stays calm.
 */
function call(s: GameState, want: number): void {
  let n = 0;
  for (const h of s.holes) if (isMole(h.kind) && h.phase !== 'down') n++;
  if (s.cfg.plan) {
    for (let k = s.next; k < s.script.length && n < want; k++) {
      const sp = s.script[k]!;
      if (sp.at > s.step + CALL_AHEAD) return;
      if (!isMole(sp.kind) || sp.hole >= 0) continue;
      if (!spawn(s, sp.kind, -1)) return;
      s.script.splice(k--, 1);
      n++;
    }
  } else if (s.rest <= 0) {
    for (let k = 0; k < 4 && n < want; k++) {
      if (s.cfg.shared) {
        const nth = s.turns + k;
        const kind = pickKind(chanceOf(s, 1, nth), mixNow(s.wave));
        if (kind === 'friend' || s.early.includes(nth) || !spawn(s, kind, -1, chanceOf(s, 2, nth))) continue;
        s.early.push(nth);
      } else {
        if (!spawn(s, pickKind(s, mixNow(s.wave), true), -1)) return;
        s.spawnIn += Math.round(gapNow(s) * 60);
      }
      n++;
    }
  }
}

/** How long the ball's laughter is in the garden, from the moment it is let go. */
export const rollSteps = (big: boolean): number => CROSS_STEPS + (big ? JOIN_STEPS + LINGER_STEPS : HOP_STEPS + RISE_STEPS + 2);

function tap(s: GameState, i: number): void {
  const h = s.holes[i]!;
  s.tapAt = s.step;
  if (h.kind === 'friend' && h.phase === 'up' && h.t >= RISE_STEPS) { friend(s, i); return; }
  if (isGift(h.kind) && h.phase === 'up') {
    const kind = h.kind;
    h.hitAt = s.step;
    leave(h, 'taken');
    takeGift(s, kind, i);
    return;
  }
  const out = h.phase === 'up' && isMole(h.kind);
  if (out) {
    const n = s.tickled;
    tickle(s, i);
    // (a pot or a nightcap takes a tap more: the laugh rings on meanwhile)
    if (s.tickled > n) catches(s, i);
    else if (s.laugh.left > 0) s.laugh.left = ringSteps(s);
  }
  // (a tap on an empty burrow between two moles is a good one while the feather is in hand)
  if (brush(s, i) > 0 || out) return;
  if (h.kind === null) {
    // an empty burrow: nothing lost but the combo
    s.combo = 0;
    events.push({ type: 'miss', hole: i });
    return;
  }
  // a moment too early or too late: no harm done (nor is there in a friend still on the way out: the finger was
  // already coming down when only the crumbs moved, and nobody could have seen who it was)
  events.push({ type: 'puff', hole: i });
}

/** A friend tapped by mistake. */
function friend(s: GameState, i: number): void {
  const h = s.holes[i]!;
  h.hitAt = s.step;
  // (in a round, one more chance also forgives the friend that would have stopped it)
  const spare = !!s.cfg.plan && s.spare > 0 && s.oops + 1 >= s.cfg.oops;
  if (spare) s.spare--; else s.oops++;
  s.mistakes++;
  s.combo = 0;
  leave(h, 'oops');
  events.push({ type: 'oops', hole: i, who: h.who, left: Math.max(0, s.cfg.oops - s.oops), spare });
}

/** A mole that is out is tickled: a pot comes off first, a sleepy one moves on, any other giggles and dives back. */
function tickle(s: GameState, i: number, wave = false): void {
  const h = s.holes[i]!;
  h.hitAt = s.step;
  if (--h.hp > 0) {
    events.push({ type: 'pot', hole: i });
    return;
  }
  const kind = h.kind as MoleKind;
  if (kind === 'sleepy' && h.stage === 0 && !wave) {
    // the sleepy mole rolls over and tunnels to another burrow: watch where the crumbs wiggle
    const to = freeHole(s, i);
    if (to >= 0) {
      const points = award(s, POINTS.nudge);
      leave(h, 'moved');
      put(s, to, 'sleepy', 'tell', tellSteps(s)).stage = 1;
      events.push({ type: 'yawn', hole: i, to, points, combo: s.combo });
      events.push({ type: 'tell', hole: to });
      return;
    }
  }
  const full = s.carrots >= s.cfg.carrots;
  const points = award(s, h.march === 2 && full ? POINTS.back : kind === 'sleepy' && h.stage === 1 ? POINTS.sleepy - POINTS.nudge : POINTS[kind]);
  s.tickled++;
  if (kind === 'gold') s.golds++;
  leave(h, 'tickled');
  if (wave) h.len = WAVE_GIGGLE;
  events.push({ type: 'tickle', hole: i, kind, points, combo: s.combo, ...(wave ? { wave } : {}) });
  if (h.march === 2) {
    // the parade's last mole gives its carrot to the garden
    if (!full) s.carrots++;
    events.push({ type: 'back', hole: i, carrots: s.carrots, full });
  }
}

/** A mole nobody tickled goes back in with a carrot, unless the fence or the spare chance stops it. */
function steal(s: GameState, h: Hole, i: number): void {
  s.combo = 0;
  if (s.fence > 0) {
    s.fence--;
    leave(h, 'left');
    events.push({ type: 'stolen', hole: i, left: s.carrots, saved: 'fence' });
  } else if (s.spare > 0) {
    s.spare--;
    leave(h, 'left');
    events.push({ type: 'stolen', hole: i, left: s.carrots, saved: 'spare' });
  } else {
    s.carrots--;
    s.stolen++;
    s.mistakes++;
    leave(h, 'took');
    if (s.cfg.plan && s.cfg.plan.ease > 0) {
      // the garden goes easier on a child who has just lost a carrot: nothing new rises for a moment, and the moles
      // already out wait a little longer (from the second carrot on they are more patient too, and fewer come at once)
      s.rest = BREATH_STEPS;
      for (let k = 0; k < s.holes.length; k++) {
        const o = s.holes[k]!;
        if (o !== h && o.phase === 'up' && isMole(o.kind) && o.len - o.t < WAIT_STEPS) o.len = o.t + WAIT_STEPS;
      }
    }
    events.push({ type: 'stolen', hole: i, left: s.carrots, saved: null });
  }
}

/** The burrows' own time: crumbs, then up, then down, then empty. */
function advance(s: GameState): void {
  const slow = s.power.slow > 0 ? 0.5 : 1;
  for (let i = 0; i < s.holes.length; i++) {
    const h = s.holes[i]!;
    if (h.kind === null) continue;
    h.t += h.phase === 'up' ? slow : 1;
    if (h.t < h.len) continue;
    if (h.phase === 'tell') {
      h.phase = 'up';
      h.t = 0;
      h.len = h.march ? s.cfg.pace!.stay[0] * 60 : isGift(h.kind) ? Math.max(GIFT_STEPS, stayNow(s) * STAY[h.kind]) : stayNow(s) * STAY[h.kind];
      events.push({ type: 'up', hole: i, kind: h.kind, who: h.who });
    } else if (h.phase === 'up') {
      if (isMole(h.kind) && STEALS[h.kind] && !h.safe) steal(s, h, i);
      else leave(h, 'left');
    } else {
      h.kind = null;
    }
  }
}

/** Adventure: the script's pop-ups as their time comes, each waiting for room. */
function scripted(s: GameState): void {
  if (s.rest > 0) { s.rest--; return; }
  while (s.next < s.script.length && s.script[s.next]!.at <= s.step) {
    const sp = s.script[s.next]!;
    // a pop-up waits for room (a row's moles, which have their own burrows, wait only in a garden that has eased)
    if ((sp.hole < 0 || eased(s) > 0) && !isGift(sp.kind) && busy(s) >= capNow(s)) break;
    // a row that had to wait (a carrot was just taken) still pops one after another, not all at once
    const before = sp.hole % s.cfg.grid.cols > 0 ? s.holes[sp.hole - 1]! : null;
    if (before && before.kind !== null && before.phase === 'tell' && before.t < SWEEP_STEPS) break;
    if (!spawn(s, sp.kind, sp.hole)) break;
    s.next++;
  }
}

const MIX: Plan['mix'] = { mole: 10, quick: 0, friend: 0, helmet: 0, gold: 0, sleepy: 0 };

/** The burrows as the parade walks them: the top row from the left, the next from the right, and so on. */
export function paradePath(cols: number, rows: number): number[] {
  const path: number[] = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) path.push(r * cols + (r % 2 ? cols - 1 - c : c));
  return path;
}

/** The parade's next mole starts to come, in its own burrow (one still taken is passed by; the last goes wherever there is room). */
function march(s: GameState): void {
  if (--s.paradeIn > 0) return;
  const { cols, rows } = s.cfg.grid;
  const last = s.parade === 1;
  // (two gardens keep one time: what the last one had to wait is taken off the calm after it)
  const late = s.cfg.shared ? -s.paradeIn : 0;
  const at = paradePath(cols, rows)[cols * rows - s.parade]!;
  s.paradeIn = Math.round(s.cfg.pace!.gap[0] * PARADE_GAP * 60);
  if (s.holes[at]!.kind === null || last) {
    const i = s.holes[at]!.kind === null ? at : freeHole(s);
    // (no room for the last one yet: it waits)
    if (i < 0) return;
    put(s, i, 'mole', 'tell', tellSteps(s), true).march = last ? 2 : 1;
    events.push({ type: 'tell', hole: i });
  }
  if (--s.parade === 0) s.rest = Math.max(1, Math.max(s.rest, tellSteps(s) + s.cfg.pace!.stay[0] * 60 + 60) - late);
}

/** What the moles of wave `w` are, by weight. */
function mixNow(w: number): Plan['mix'] {
  MIX.quick = w >= 2 ? 3 : 0;
  MIX.gold = w >= 2 ? 0.8 : 0;
  MIX.friend = w >= 3 ? 2.5 : 0;
  MIX.helmet = w >= 4 ? 3 : 0;
  MIX.sleepy = w >= 6 ? 2 : 0;
  return MIX;
}

/**
 * Two gardens at once: things come by the clock and not as there is room, so both children are at the same one at the same
 * moment. In a garden that is full the thing waits, until it is the next one's turn.
 */
function turns(s: GameState): void {
  if (s.spawnIn <= 0) {
    const nth = s.turns++;
    const by = chanceOf(s, 1, nth);
    const kind = pickKind(by, mixNow(s.wave));
    s.spawnIn = Math.round(gapNow(s) * 60 * (0.8 + rand(by) * 0.4));
    // (not where the last two were meant to come: those may still be out for one child and not for the other)
    let hole = randInt(by, s.holes.length);
    while (s.meant.includes(hole)) hole = (hole + 1) % s.holes.length;
    s.meant = [s.meant[1], hole];
    s.due = { kind, hole, nth };
    // (laughter had it out before its time)
    if (s.early.includes(nth)) { s.early = s.early.filter((k) => k !== nth); s.due = null; }
  }
  const d = s.due;
  if (!d || busy(s) >= capNow(s)) return;
  const i = freeFrom(s, d.hole);
  if (i >= 0 && spawn(s, d.kind, i, chanceOf(s, 2, d.nth))) s.due = null;
}

/** Endless: waves that tighten, each with a calm moment after it (or the moles' parade, every third time); new kinds join as the waves go, and every wave from the second has a gift. */
function waves(s: GameState): void {
  const p = s.cfg.pace!;
  if (s.rest > 0) {
    if (s.parade > 0) { march(s); return; }
    if (--s.rest > 0) return;
    s.wave++;
    s.waveLeft = p.waveSec * 60;
    s.spawnIn = 30;
    s.giftIn = 60 + randInt(s.cfg.shared ? chanceOf(s, 3, s.wave) : s, Math.round(s.waveLeft * 0.6));
    events.push({ type: 'wave', wave: s.wave });
    return;
  }
  if (--s.waveLeft <= 0) {
    s.rest = Math.round(p.restSec * 60);
    if (s.wave % PARADE_EVERY === 0) {
      s.parade = s.holes.length;
      // (a moment first, for the wave's last moles to go)
      s.paradeIn = 90;
      events.push({ type: 'parade' });
    }
    return;
  }
  if (s.giftIn > 0 && --s.giftIn === 0) {
    const by = s.cfg.shared ? chanceOf(s, 4, s.wave) : s;
    const kind = GIFTS[randInt(by, GIFTS.length)]!;
    if (!spawn(s, kind, s.cfg.shared ? freeFrom(s, randInt(by, s.holes.length)) : -1)) s.giftIn = 30;
  }
  s.spawnIn--;
  if (s.cfg.shared) { turns(s); return; }
  if (s.spawnIn > 0) return;
  if (busy(s) < capNow(s) && spawn(s, pickKind(s, mixNow(s.wave)), -1)) s.spawnIn = Math.round(gapNow(s) * 60 * (0.8 + rand(s) * 0.4));
  else s.spawnIn = 6;
}

function win(s: GameState): void {
  // the carrots still in the garden are worth a little each
  const bonus = POINTS.carrot * s.carrots;
  s.score += bonus;
  s.status = 'won';
  events.push({ type: 'won', bonus });
}

/** The clock ran out before the goal, with a chance in hand: some seconds more, and moles to fill them. */
function moreTime(s: GameState, plan: Plan, goal: Goal): void {
  s.spare--;
  s.extra += MORE_SEC * 60;
  const golds = goal.kind === 'gold' ? goal.n - s.golds : 0;
  const more = buildScript(s, { ...plan, sec: MORE_SEC, first: new Array<'gold'>(golds).fill('gold'), gifts: [], rows: 0 }, s.cfg.grid.cols, s.cfg.grid.rows);
  for (const sp of more) { sp.at += s.step; s.script.push(sp); }
  events.push({ type: 'more' });
}

function lose(s: GameState, cause: NonNullable<GameState['cause']>): void {
  // a round that has said its goal is met is won, whatever stops it
  if (s.cfg.goal?.kind !== 'carrots' && goalReached(s)) { win(s); return; }
  s.status = 'lost';
  s.cause = cause;
  events.push({ type: 'lost', cause });
}

/** One step of 1/60 s. Returns what happened (the same array each time: read it before the next step). */
export function tick(s: GameState): readonly GameEvent[] {
  events.length = 0;
  if (s.status !== 'playing') return events;
  s.step++;
  s.timeMs += STEP_MS;
  if (s.power.slow > 0) s.power.slow--;
  if (s.power.double > 0) s.power.double--;
  if (s.power.feather > 0) s.power.feather--;

  for (let i = 0; i < s.taps.length; i++) tap(s, s.taps[i]!);
  s.taps.length = 0;
  if (s.laugh.left > 0 && --s.laugh.left === 0) s.laugh.at = [];
  rolling(s);

  advance(s);

  const { plan, pace, goal } = s.cfg;
  if (plan) scripted(s);
  else if (pace) {
    waves(s);
    // a carrot grows back every so many points, and a mistake with a friend is forgotten with it
    while (s.score >= s.nextGrow) {
      s.nextGrow += pace.regrow;
      if (s.oops > 0) s.oops--;
      if (s.carrots < s.cfg.carrots) { s.carrots++; events.push({ type: 'grown', carrots: s.carrots }); }
    }
  }

  if (s.cfg.shared) {
    // (beside another child nobody is out: new carrots, and a friend tapped by mistake is forgiven)
    s.oops = 0;
    if (s.carrots <= 0) { s.carrots = s.cfg.carrots; events.push({ type: 'replant' }); }
  }
  if (s.carrots <= 0 || (goal?.kind === 'carrots' && s.carrots < goal.n)) { lose(s, 'carrots'); return events; }
  if (s.oops >= s.cfg.oops) { lose(s, 'friends'); return events; }
  if (!plan || !goal) return events;
  if (!s.goalMet && goal.kind !== 'carrots' && goalReached(s)) {
    s.goalMet = true;
    s.goalAt = s.step;
    events.push({ type: 'goal' });
  }
  if (s.step >= totalSteps(s)) {
    if (goalReached(s)) win(s);
    else if (s.spare > 0) moreTime(s, plan, goal);
    else lose(s, 'time');
  }
  return events;
}
