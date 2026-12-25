import { rand } from '../../kit/rng';
import { FOOD, type Ask, type GameConfig, type GameEvent, type GameState, type LevelDef, type Line, type Rule, type SlipKind, type Table, type Thing, type ThingSpec } from './types';

/**
 * Snap!'s rules, one step at a time (60 a second). Every way to play comes down to one force on the thing (`drive`): a
 * finger, a mouse or a stick says it outright, a key or a switch builds it up. So the ten rules are written once
 * and are the same for everybody.
 */
export const STEP_MS = 1000 / 60;
const DT = STEP_MS / 1000;
const TAU = Math.PI * 2;

/** Steps a thing takes to come to the table, the joy after one gave, and after the last of all. */
export const ENTER_STEPS = 14;
export const AFTER_STEPS = 20;
export const LAST_STEPS = 64;

/** A tap's nudge, the steps it takes, and how holding gathers pace after that (bends a second, and at most). */
const NUDGE = 0.13;
const NUDGE_STEPS = 7;
const HOLD_FROM = 11;
const HOLD_GAIN = 20;
const HOLD_MOST = 3.6;
/** The same for a thing that wants to be held at its mark: slow enough to see the mark come, and let go. */
const HOLD_CALM = 0.8;
/** To and fro, one press is one whole swing, however short: these steps, and as many bends in each. */
const SWING_STEPS = 16;
const SWING = 0.085;
/** While the firefly flies, one press is one whole push, as a finger's is: in its light it gives, long before or after it slips. */
const PUSH_STEPS = 14;
const PUSH = 0.08;

/** After a line has given, the steps before the next one feels the hand, and the pace (bends a second) at which a hand is still in its last stroke. */
const REST_STEPS = 12;
const STROKE = 0.9;
/** What is done in one pull, if it is done at the first go. */
const ONE_GO: ReadonlySet<Rule> = new Set(['plain', 'order', 'brisk', 'gentle', 'spring', 'pile']);
/** What a stroke that runs on would spoil at once. */
const CAREFUL: ReadonlySet<Rule> = new Set(['gentle', 'hold', 'beat', 'spring']);

/** Crumbs that are not counted at all: a table for the joy of it. */
export const FREE = 99;
/** Steps the dots to remember are shown after a wrong try, and steps a thing is let be until they come back. */
const PEEK = 80;
const LET_BE = 55;

/** Slips on one thing after which it gives anyway: nobody stays stuck. */
export const MERCY = 3;
/** How much more patient a thing's rules are for each slip on it. */
const KINDER = 0.15;
/** Endless: things to a table. */
export const WAVE = 7;
/** Endless and calm: the tables at which a first slip can still be put right. */
const LEARNING = 3;

/** The rules' own measures, before a level's `ease`. Bends, seconds, bends a second. */
export const TUNE = {
  /** Bent from `from` to 1 within `time`. */
  brisk: { from: 0.35, time: 0.5 },
  /** Slower than `pace`; twice as quick fills the stress in `1 / fill` seconds. */
  gentle: { from: 0.12, pace: 1.25, fill: 3, ease: 0.9 },
  /** Between the marks for `time`; past `most` it is crushed. The picture shows the pose at `pose`. */
  hold: { low: 0.55, high: 1.08, most: 1.42, time: 1, pose: 0.8 },
  /** The same with a mark that wanders: about `pose`, `far` to each side, there and back in `period`, `room` to each side of it. Within `near` of it, going along, the stay fills more than twice as quickly. */
  wander: { pose: 0.74, far: 0.27, period: 3.4, room: 0.25, near: 0.13, best: 1.25, calm: 0.5, most: 0.62 },
  /** The light crosses once in `period`; it is over the crease for `window`; a push in it to `at` is enough. */
  beat: { period: 2.2, window: 0.8, at: 0.62, stiff: 0.55, most: 1.1 },
  /** A light that hops: where it sits, a while on each. */
  hops: { sit: 1, spots: [-0.85, 0.5, 0, -0.45, 0.9, 0, -1.1, 0] },
  /** Bent past `at` to one side, then the other, `times` in all. */
  fro: { at: 0.72, times: 5 },
  /** Past `hump` it pushes back; through `at` it gives; it bears the strain for `time`. */
  spring: { hump: 0.6, at: 1.3, time: 1.4, low: 0.7 },
  /** A bundle of `times`: the first stick gives at `from`, each other `step` further on; begun again from below `low`, the next gives at `from` again. */
  pile: { from: 0.45, step: 0.18, times: 5, low: 0.3, apart: 4 },
  /** The friend pulls for `pull` of each `period`, after `wait`; bent to `at` meanwhile it cracks, twice as far when the child's pull (`with` bends of it) came in the friend's. */
  heave: { wait: 0.4, period: 1.35, pull: 0.62, at: 0.6, with: 0.3, times: 3 },
} as const;

export const POINTS = { clean: 100, streak: 20, streakMost: 5, crumbly: 40, line: 30, wish: 50 } as const;
/** How much care a rule asks: what a friend wishes for is the hardest that lies there. */
const CARE: Record<Rule, number> = { plain: 0, brisk: 1, hold: 1, fro: 1, order: 1, pile: 0, heave: 1, gentle: 2, beat: 2, spring: 2 };

const clamp = (n: number, lo: number, hi: number): number => Math.max(lo, Math.min(hi, n));

export function configFromLevel(level: LevelDef, seed = 1): GameConfig {
  return {
    mode: 'adventure', levelId: level.id, seed, things: level.things, pick: level.pick, tables: [{ unit: level.unit, late: level.index > 4, who: level.who }], crumbs: level.crumbs, mercy: MERCY, ease: level.ease,
    par: { streak: level.streak, slips: level.slips },
  };
}

/** A level lost before begins with a hand (kit/help.ts): `n` times room for a slip more, and rules a little more patient. */
export const helped = (cfg: GameConfig, n: number): GameConfig => ({ ...cfg, crumbs: cfg.crumbs + n, ease: cfg.ease + n * 0.1 });

/** The lines a thing has: one in the middle, or several in even pieces (or as long as its `sizes` say), each with its place in the order. */
export function linesOf(spec: ThingSpec): Line[] {
  const order = spec.lines ?? [1];
  const own: Ask = { rule: spec.rule === 'order' ? 'plain' : spec.rule, way: spec.way ?? 0 };
  const long = spec.sizes ?? [...order, 1].map(() => 1);
  const all = long.reduce((n, q) => n + q, 0);
  return order.map((n, i) => ({ at: (long.slice(0, i + 1).reduce((m, q) => m + q, 0) / all) * 2 - 1, order: n, done: false, ...(spec.each?.[i] ?? own) }));
}

export function newThing(spec: ThingSpec): Thing {
  const lines = linesOf(spec);
  const at = lines.findIndex((l) => l.order === 1);
  return {
    spec, lines, at, rule: lines[at]!.rule, way: lines[at]!.way, clock: 0, mark: TUNE.hold.pose,
    drive: 0, bend: 0, was: 0, pace: 0, base: 0, lock: false, lockAt: 0, rest: 0, hand: 0, back: false, pushAge: -1, nudge: 0, spent: false, dir: 1, byPush: false,
    crack: 0, rise: 0, fray: 0, stress: 0, stay: 0, wear: 0, last: 0, light: -1.4, lit: false, litAt: 0, strain: 0, wind: 0, met: true, veiled: false, peek: 0, first: true, peak: 0, told: false, slips: 0, idle: 0,
  };
}

export function createGame(cfg: GameConfig): GameState {
  const s: GameState = {
    cfg, status: 'playing', step: 0, timeMs: 0,
    input: { grip: false, raw: 0, push: 0, auto: true, side: 0, take: -1 },
    phase: 'enter', wait: ENTER_STEPS, index: 0, thing: newThing(cfg.things[0]!),
    left: cfg.things.map((_, i) => i), eye: 0, armed: false, wish: -1, asks: 0,
    done: 0, clean: 0, eaten: 0, slips: 0, streak: 0, maxStreak: 0, score: 0, rng: cfg.seed, wave: 1, from: 0, spare: 0, patient: 0,
  };
  next(s);
  return s;
}

const endless = (s: GameState): boolean => s.cfg.mode === 'endless';
/** The table that is laid now, and whether everything for it is done. */
export const tableOf = (s: GameState): Table => s.cfg.tables[(s.wave - 1) % s.cfg.tables.length]!;
export const ready = (s: GameState): boolean => s.done > 0 && s.done === s.index + 1 && (!s.left.length || (endless(s) && s.done - s.from >= WAVE));
/** The things of this table: all of a level's, or the endless one's own few. */
export const tableThings = (s: GameState): readonly ThingSpec[] => (endless(s) ? s.cfg.things.slice(s.from, s.from + WAVE) : s.cfg.things);
/** What lies there to choose from (places in `cfg.things`). */
export const offered = (s: GameState): number[] => { const n = s.cfg.pick + (endless(s) ? Math.min(2, Math.floor(s.wave / 3)) : 0); return s.left.slice(0, n).filter((i) => !endless(s) || i < s.from + WAVE); };
/** The rules' patience now: the table's, and more while what was bought for it lasts. */
export const easeOf = (s: GameState): number => { const { ease, grow } = s.cfg; return (grow ? Math.max(grow[1], ease - grow[0] * (s.wave - 1)) : ease) + (s.patient > 0 ? 0.4 : 0); };
/** What is asked of a thing: all its lines' rules, the hardest of them, and a line more is more work. */
const care = (t: ThingSpec): number => Math.max(...linesOf(t).map((l) => CARE[l.rule])) + (t.lines?.length ?? 0) * 0.5;

/** The next thing: chosen of several, or the one whose turn it is. */
function next(s: GameState): void {
  const on = offered(s).map((i) => s.cfg.things[i]!);
  if (on.length < 2) { come(s, 0); return; }
  s.phase = 'pick'; s.eye = 0; s.armed = false;
  s.asks = s.index % 2 ? 1 : 0;
  // (now and then nobody wishes for anything, but not the first time)
  let best = -1;
  if (rand(s) < 0.8 || !s.done) on.forEach((t, i) => { if (best < 0 || care(t) > care(on[best]!)) best = i; });
  s.wish = best;
}
function come(s: GameState, at: number): void {
  const held = s.thing.spent; const { base } = s.thing;
  s.thing = newThing(s.cfg.things[s.left.splice(at, 1)[0]!]!);
  s.thing.spent = held;
  s.thing.base = base;
  s.phase = 'enter';
  s.wait = ENTER_STEPS;
}

/** The line whose turn it is (of several with the same place, the one in the hand), and the line that a hold on `side` bends. */
export const nextLine = (t: Thing): number => {
  let best = t.lines[t.at]?.done === false ? t.at : -1;
  t.lines.forEach((l, i) => { if (!l.done && (best < 0 || l.order < t.lines[best]!.order)) best = i; });
  return best;
};
export function heldLine(t: Thing, side: -1 | 0 | 1): number {
  if (t.lines.length < 2 || side === 0) return nextLine(t);
  if (side < 0) return t.lines.findIndex((l) => !l.done);
  for (let i = t.lines.length - 1; i >= 0; i--) if (!t.lines[i]!.done) return i;
  return -1;
}
/** The end a line's piece comes off at: the nearer free end of what is left. */
export function sideOf(t: Thing, at: number): -1 | 1 {
  const left = t.lines.findIndex((l) => !l.done);
  return at === left && at !== lastOpen(t) ? -1 : 1;
}
const lastOpen = (t: Thing): number => { for (let i = t.lines.length - 1; i >= 0; i--) if (!t.lines[i]!.done) return i; return -1; };

/** What the thing answers to a force: most give way to it as it is; a stiff or a springy one lags behind. */
export function answer(t: Thing, drive = t.drive): number {
  const { rule } = t;
  const a = Math.abs(drive);
  const sign = drive < 0 ? -1 : 1;
  if (rule === 'beat' && !t.lit) { const s = TUNE.beat.stiff; return sign * (a <= s ? a : s + (a - s) * 0.3); }
  if (rule === 'spring') { const h = TUNE.spring.hump; return sign * (a <= h ? a : h + (a - h) * 0.4); }
  if (rule === 'pile') return sign * Math.min(1.05, a * 0.75);
  if (rule === 'heave') return sign * Math.min(1.05, a * 0.5 + t.wind * (a > 0.1 ? 0.45 : 0.22));
  if (rule === 'hold') { const h = TUNE.hold.low; return sign * (a <= h ? a : h + (a - h) * 0.5); }
  return sign * Math.min(a, 1.05);
}

const EVENTS: GameEvent[] = [];

/** One step. The list returned is reused by the next. */
export function tick(s: GameState): readonly GameEvent[] {
  EVENTS.length = 0;
  if (s.status !== 'playing') return EVENTS;
  s.step++;
  s.timeMs += STEP_MS;
  const t = s.thing;
  const i = s.input;
  if (s.phase === 'work') { work(s, t); return EVENTS; }
  if (s.phase === 'pick') { if (s.step === 1) EVENTS.push({ type: 'pick', n: offered(s).length }); pick(s); return EVENTS; }
  // between two things: a finger that stays down goes on from where it is; a key kept down is let go and pressed again
  t.was = t.bend;
  t.base = i.grip ? i.raw : 0;
  if (!i.push) t.spent = false; else if (t.pushAge >= 0 || s.phase === 'after') t.spent = true;
  s.wait--;
  if (s.wait > 0) return EVENTS;
  // (a finger still down from the thing before: its way back up does not bend this one the other way)
  if (s.phase === 'enter') { s.phase = 'work'; t.back = i.grip && t.rule !== 'plain' && t.rule !== 'fro'; EVENTS.push({ type: 'ready', index: s.index }); return EVENTS; }
  if (!s.left.length) { s.status = 'won'; EVENTS.push({ type: 'won' }); return EVENTS; }
  s.index++;
  if (endless(s) && s.index - s.from >= WAVE) { s.from = s.index; s.wave++; EVENTS.push({ type: 'wave', wave: s.wave }); }
  next(s);
  EVENTS.push((s.phase as GameState['phase']) === 'pick' ? { type: 'pick', n: offered(s).length } : { type: 'enter', index: s.index });
  return EVENTS;
}

/** The game is set down for a while: the thing in the hand lies straight again, and nothing has slipped. */
export function layDown(s: GameState): void {
  const t = s.thing;
  if (s.phase !== 'work') return;
  t.drive = t.nudge = t.pace = t.rise = t.strain = 0;
  if (t.peak > 0) t.peak = 0;
  t.byPush = false;
}

/** Several lie there: one is touched, or marked with the arrows (or the stick) and taken with a push. */
function pick(s: GameState): void {
  const i = s.input;
  const n = offered(s).length;
  let at = i.take >= 0 && i.take < n ? i.take : -1;
  if (at < 0) {
    const still = !i.push && (!i.grip || Math.abs(i.raw) < 0.3);
    if (still) s.armed = true;
    else if (s.armed) {
      s.armed = false;
      if (i.side) { s.eye = (s.eye + i.side + n) % n; EVENTS.push({ type: 'eye', at: s.eye }); } else at = s.eye;
    }
  }
  if (at < 0) return;
  const wished = at === s.wish;
  if (wished) s.score += POINTS.wish;
  EVENTS.push({ type: 'picked', at, wished });
  s.thing.spent = i.push !== 0;
  come(s, at);
  EVENTS.push({ type: 'enter', index: s.index });
}

function work(s: GameState, t: Thing): void {
  const { input: i } = s;
  // what has slipped is more patient the next time
  const ease = easeOf(s) + t.slips * KINDER;
  t.was = t.bend;
  t.clock++;
  // several lines: the half in the hand is chosen as it is taken, and does not change in the middle of a bend
  const many = t.lines.length > 1;
  if (many && Math.abs(t.drive) < 0.12) aim(t, i.grip || i.push ? i.side : 0);
  const wrong = many && t.at !== nextLine(t);
  const { rule } = t;
  if (rule === 'hold') { const w = TUNE.wander; t.mark = t.way ? w.pose + w.far * Math.sin((t.clock * DT * TAU) / w.period) : TUNE.hold.pose; }

  /* ---- the force ---- */

  if (t.lock) {
    // the hold slipped: it comes back when the finger lets go, or turns back a good way (going on in the same stroke is no new try)
    const far = Math.sign(t.lockAt - t.base) * (i.raw - t.lockAt);
    if (far > 0) t.lockAt = i.raw;
    if (!i.grip || far < -0.4) { t.lock = false; t.base = i.raw; t.back = true; }
  }
  if (!i.grip) { t.rest = 0; t.back = false; } else if (!t.lock) {
    const pace = Math.abs(i.raw - t.hand) / DT;
    // a line has just given: the hand is still going, and what comes next has not begun
    if (t.rest > 0) { t.base = i.raw; if (--t.rest === 0 && (wrong || CAREFUL.has(rule)) && pace > STROKE) t.rest = 1; }
    // the way back to where the finger took hold only lets go: it does not bend the thing the other way
    if (t.back) { if (t.base * (t.base - i.raw) > 0) t.base = t.base * i.raw > 0 ? i.raw : 0; if (t.base === 0 || Math.abs(t.drive) > 0.3) t.back = false; }
  }
  t.hand = i.raw;
  if (!i.push) { t.spent = false; t.pushAge = -1; }
  // (a tap is whole however short it was: its nudge runs to its end)
  const pushing = (i.push !== 0 && !t.spent) || (t.nudge > 0 && !i.grip);
  const gripping = i.grip && !t.lock;
  if (gripping || pushing) { if (t.idle > 0) EVENTS.push({ type: 'grab' }); t.idle = 0; } else t.idle++;
  if (!i.grip) t.base = 0;

  const before = Math.abs(t.drive);
  if (pushing) {
    if (t.pushAge < 0 && i.push !== 0) {
      t.pushAge = 0;
      t.nudge = rule === 'fro' ? SWING_STEPS : rule === 'beat' && !wrong ? PUSH_STEPS : NUDGE_STEPS;
      t.dir = i.auto && rule === 'fro' && t.last !== 0 ? (-t.last as -1 | 1) : (i.push as -1 | 1);
    }
    if (t.pushAge >= 0) t.pushAge++;
    t.byPush = true;
    let add = t.nudge-- > 0 ? NUDGE / NUDGE_STEPS : 0;
    if (t.pushAge > HOLD_FROM) add = Math.min(rule === 'hold' ? HOLD_CALM : HOLD_MOST, (t.pushAge - HOLD_FROM) * DT * HOLD_GAIN) * DT;
    // (a thing that wants to be held stays where the key has bent it once that is let go: the key's skill is to stop at the mark)
    let to = t.drive + t.dir * add;
    // (the bend back through straight is no work of the child's)
    if (rule === 'beat') to = t.nudge >= 0 ? t.drive + t.dir * PUSH : t.drive;
    if (rule === 'pile' || rule === 'heave') to = clamp(to, -1.6, 1.6);
    if (rule === 'fro') to = t.drive * t.dir < 0 ? t.drive * 0.7 + t.dir * 0.02 : t.dir * Math.min(1, Math.abs(t.drive) + SWING);
    t.drive = to;
  } else if (gripping) {
    t.byPush = false;
    t.nudge = 0;
    const want = clamp(i.raw - t.base, -1.6, 1.6);
    t.drive += (want - t.drive) * 0.5;
  } else {
    // let go: back towards straight, at once from a finger, slowly after a tap so the next one adds to it
    const slow = t.byPush && !t.lock && (rule === 'plain' || rule === 'gentle' || rule === 'hold' || rule === 'pile');
    // (so slowly that a tap every two seconds still gets there; what was bent past its mark is back at it sooner)
    const back = slow ? (rule === 'hold' && before > t.mark ? 0.07 : 0.03) * DT : (t.byPush ? 2.6 : 5.5) * DT;
    t.drive = Math.abs(t.drive) <= back ? 0 : t.drive - Math.sign(t.drive) * back;
  }

  /* ---- the light, before the thing answers ---- */

  if (rule === 'beat') {
    // (it waits for a push that was begun in it: pressed in the light, it gives)
    const lit = shine(t, TUNE.beat.window * ease) || (t.lit && t.byPush && pushing && t.nudge >= 0);
    if (lit && !t.lit) { t.litAt = before; EVENTS.push({ type: 'light' }); }
    // (the first light may pass while it is looked at)
    if (!lit && t.lit && ++t.wear > 1) t.first = false;
    t.lit = lit;
  }

  if (rule === 'heave') {
    const h = TUNE.heave;
    const sec = t.clock * DT - h.wait; const p = sec < 0 ? 1 : (sec % h.period) / h.period / h.pull;
    if (p < 1 && t.wind === 0) { t.litAt = before; t.met = false; EVENTS.push({ type: 'light' }); }
    t.wind = p < 1 ? Math.max(0.001, Math.sin(p * Math.PI)) : 0;
  }

  /* ---- the bend ---- */

  t.bend = answer(t);
  const a = Math.abs(t.drive);
  const dir: -1 | 1 = t.drive < 0 ? -1 : 1;
  t.pace += ((a - before) / DT - t.pace) * 0.3;
  creak(t, before, a);

  // dots to remember are gone once it bends, and there again when it is let be
  if (t.peek > 0) t.peek--;
  if (t.spec.veil) t.veiled = t.peek === 0 && (a > 0.25 || (t.veiled && t.idle < LET_BE));

  /* ---- the rule ---- */

  if (wrong) {
    t.crack = Math.max(0, t.crack - DT);
    if (a >= 0.4 && !t.told) { t.told = true; t.first = false; t.peek = PEEK; EVENTS.push({ type: 'notyet' }); }
    if (a < 0.2) t.told = false;
    if (a >= 1) slip(s, t, 'wrong');
    return;
  }
  // let go or turned back half way: the next go is not the first
  // (what a stroke that took the last line still does to this one is no go of its own)
  if (t.peak >= 0) t.peak = Math.max(t.peak, a); else if (a < 0.1 && !pushing && !gripping) t.peak = 0;
  if (a < t.peak - 0.3 && ONE_GO.has(rule)) t.first = false;
  switch (rule) {
    case 'plain':
    case 'order':
      run(t, a);
      if (a >= 1) gives(s, t, dir);
      break;

    case 'brisk': {
      const { from, time } = TUNE.brisk;
      if (a < from) { t.rise = 0; t.fray = Math.max(0, t.fray - DT * 2); } else t.rise += DT;
      const late = t.rise - time * ease;
      if (late > 0) {
        if (t.fray === 0) EVENTS.push({ type: 'warn', rule });
        t.fray = Math.min(1, Math.max(t.fray, 0.15) + DT * 1.6);
      }
      run(t, a * 0.7);
      if (a >= 1) { if (late <= 0) gives(s, t, dir); else slip(s, t, 'fray'); }
      break;
    }

    case 'gentle': {
      const g = TUNE.gentle;
      const over = a > g.from ? t.pace / (g.pace * ease) - 1 : 0;
      if (over > 0) {
        if (t.stress < 0.35 && t.stress + over * g.fill * DT >= 0.35) EVENTS.push({ type: 'warn', rule });
        t.stress = Math.min(1, t.stress + over * g.fill * DT);
      } else t.stress = Math.max(0, t.stress - g.ease * DT);
      run(t, a);
      if (t.stress >= 1 || (a >= 1 && t.stress > 0.6)) slip(s, t, 'crumble');
      else if (a >= 1) gives(s, t, dir);
      break;
    }

    case 'hold': {
      const h = TUNE.hold;
      const w = TUNE.wander;
      const low = t.way ? t.mark - w.room * ease : h.low - (ease - 1) * 0.15;
      const at = a >= low && a <= (t.way ? t.mark + w.room : h.high);
      // (lost once on the way and found again is still the first go)
      if (at) { t.last = 1; if (t.stay === 0) EVENTS.push({ type: 'mark' }); t.stay = Math.min(1, t.stay + (t.way ? (Math.abs(a - t.mark) <= w.near * ease ? w.best : w.calm) : 1) * DT / h.time); } else { if (t.last && ++t.wear > 1) t.first = false; t.last = 0; t.stay = Math.max(0, t.stay - DT * 0.5); }
      t.crack = t.stay;
      if (a > (t.way ? t.mark + w.most : h.most)) slip(s, t, 'crush');
      else if (t.stay >= 1) gives(s, t, dir);
      break;
    }

    case 'beat': {
      const b = TUNE.beat;
      run(t, t.lit ? a : Math.min(a, b.stiff) * 0.8);
      if (t.lit) { if (a >= b.at && a > t.litAt + 0.08) gives(s, t, dir); }
      else if (a >= b.most) slip(s, t, 'early');
      // between two lights a finger that rests, wherever it is, comes to hold the thing only a little bent: there is always a push left for the next
      else if (gripping) { const rest = b.stiff * 0.8; t.base += (i.raw - clamp(i.raw, -rest, rest) - t.base) * DT * 3; }
      break;
    }

    case 'fro': {
      const f = TUNE.fro;
      const of = Math.max(3, Math.round(f.times / ease));
      t.crack = Math.min(1, t.wear / of);
      if (a >= f.at && dir !== t.last) {
        t.last = dir;
        t.wear++;
        if (t.wear >= of) { t.crack = 1; gives(s, t, dir); } else EVENTS.push({ type: 'wear', n: t.wear, of, side: dir });
      }
      break;
    }

    case 'pile': {
      const p = TUNE.pile;
      if (a < p.low) t.strain = p.from;
      // (one crack after another, however quick the hand)
      if (a >= t.strain && t.clock - t.litAt >= p.apart) { t.strain += p.step; t.litAt = t.clock; t.wear++; if (t.wear < p.times) EVENTS.push({ type: 'wear', n: t.wear, of: p.times, side: dir }); }
      t.crack = Math.min(1, t.wear / p.times);
      if (t.wear >= p.times) gives(s, t, dir);
      break;
    }

    case 'heave': {
      const h = TUNE.heave;
      if (!t.met && t.wind > 0.3 && a >= h.at) {
        t.met = true;
        const along = a - t.litAt >= h.with;
        t.wear += along ? 2 : 1;
        // (one of its pulls may be only met)
        if (!along) { if (t.last) t.first = false; t.last = 1; }
        if (t.wear < h.times) EVENTS.push({ type: 'wear', n: t.wear, of: h.times, side: dir });
      }
      t.crack = Math.min(1, t.wear / h.times);
      if (t.wear >= h.times) gives(s, t, dir);
      break;
    }

    case 'spring': {
      const p = TUNE.spring;
      run(t, a / p.at);
      if (a >= p.at) { gives(s, t, dir); break; }
      if (a > p.low) t.strain += DT; else t.strain = Math.max(0, t.strain - DT * 3);
      const letGo = !gripping && !pushing && before > p.low;
      if (letGo || t.strain > p.time * ease) slip(s, t, 'swing');
      break;
    }
  }
}

/** The line that is bent now, and what it asks. */
function aim(t: Thing, side: -1 | 0 | 1): void {
  const at = heldLine(t, side);
  if (at < 0) return;
  t.at = at;
  const right = at === nextLine(t);
  t.rule = right ? t.lines[at]!.rule : 'plain';
  t.way = right ? t.lines[at]!.way : 0;
}

/** Moves the light on and says whether it is over the crease (0), for `window` seconds each time it is there. */
function shine(t: Thing, window: number): boolean {
  const { period } = TUNE.beat;
  const sec = t.clock * DT;
  if (t.way === 2) {
    // it sits a while, and is over to the next place in a moment
    const { sit, spots } = TUNE.hops;
    const n = Math.floor(sec / sit); const into = sec - n * sit;
    const from = n ? spots[(n - 1) % spots.length]! : -1.4; const to = spots[n % spots.length]!;
    const k = Math.min(1, into / 0.22);
    t.light = from + (to - from) * k * k * (3 - 2 * k);
    return to === 0 && into > 0.1 && into < Math.min(sit, 0.1 + window);
  }
  const span = 2.8 / period;
  if (t.way === 1) { const p = (sec * span) % 5.2; t.light = (p < 2.6 ? p : 5.2 - p) - 1.3; } else t.light = ((sec * span) % 2.8) - 1.4;
  return Math.abs(t.light) <= (window * span) / 2;
}

/** Cracks run as far as it is bent and close only a little when it is let go. */
function run(t: Thing, a: number): void {
  const to = clamp((a - 0.3) / 0.7, 0, 1);
  t.crack = to > t.crack ? to : Math.max(to, t.crack - 0.35 * DT);
}

/** The creak: a sound at each small step of the bend, on the way there and not on the way back. */
function creak(t: Thing, before: number, a: number): void {
  if (a <= before) return;
  const top = t.rule === 'spring' ? TUNE.spring.at : 1;
  const step = top / 11;
  if (Math.floor(a / step) > Math.floor(before / step)) EVENTS.push({ type: 'creak', level: clamp(a / top, 0, 1) });
}

function slip(s: GameState, t: Thing, kind: SlipKind): void {
  const mercy = endless(s) && s.wave > LEARNING ? 1 : s.cfg.mercy;
  t.slips++;
  t.first = false;
  t.peek = PEEK;
  s.streak = 0;
  // on an endless table a slip that can be put right costs nothing yet: what counts is the order that is spoiled
  const spoiled = endless(s) && t.slips >= mercy;
  const spare = spoiled && s.spare > 0;
  if (spare) s.spare--; else if (spoiled || !endless(s)) s.slips++;
  const left = s.cfg.crumbs - s.slips;
  EVENTS.push({ type: 'slip', kind, left: Math.max(0, left), spoiled, spare });
  if (left < 0) { s.status = 'lost'; s.cause = 'crumbs'; EVENTS.push({ type: 'lost' }); return; }
  // enough of it: it gives as it is, a little crumbly, and the picnic goes on
  if (t.slips >= mercy) { snap(s, t, t.drive < 0 ? -1 : 1); return; }
  t.lock = s.input.grip;
  t.lockAt = s.input.raw;
  t.spent = s.input.push !== 0;
  t.byPush = false;
  t.drive *= 0.25;
  t.nudge = 0;
  t.stress = 0;
  t.stay *= 0.4;
  t.rise = 0;
  t.strain = 0;
}

/** A line gives: the thing is done, or a piece of it is off and the next line is bent. */
function gives(s: GameState, t: Thing, dir: -1 | 1): void {
  if (t.lines.filter((l) => !l.done).length > 1) lineGives(s, t); else snap(s, t, dir);
}

/** One more in a row, if it gave at the first go. */
function inRow(s: GameState, t: Thing): void { s.streak = t.first ? s.streak + 1 : 0; s.maxStreak = Math.max(s.maxStreak, s.streak); }

function lineGives(s: GameState, t: Thing): void {
  const line = t.lines[t.at]!;
  const side = sideOf(t, t.at);
  line.done = true;
  inRow(s, t);
  s.score += POINTS.line;
  EVENTS.push({ type: 'line', at: line.at, side, left: t.lines.filter((l) => !l.done).length, points: POINTS.line, bend: t.bend, first: t.first });
  // the next line starts afresh
  t.drive = t.nudge = t.bend = t.was = t.pace = t.crack = t.rise = t.fray = t.stress = t.stay = t.wear = t.last = t.clock = t.wind = t.strain = t.litAt = 0;
  t.peak = -1;
  t.met = t.first = true;
  t.lit = false;
  t.base = s.input.raw;
  t.rest = REST_STEPS;
  aim(t, s.input.side);
  t.back = t.at !== nextLine(t) || (t.rule !== 'plain' && t.rule !== 'fro');
  // a key kept down goes on to the next line, at the pace of a hold that has just begun; not to one that wants care
  if (t.pushAge > HOLD_FROM) t.pushAge = HOLD_FROM;
  if (t.at !== nextLine(t) || CAREFUL.has(t.rule)) t.spent = s.input.push !== 0;
}

function snap(s: GameState, t: Thing, dir: -1 | 1): void {
  const clean = t.slips === 0;
  s.done++;
  if (s.patient > 0) s.patient--;
  if (FOOD.has(t.spec.kind)) s.eaten++;
  if (clean) s.clean++;
  inRow(s, t);
  const points = clean ? POINTS.clean + POINTS.streak * clamp(s.streak - 1, 0, POINTS.streakMost) : POINTS.crumbly;
  s.score += points;
  t.lines[t.at]!.done = true;
  t.crack = 1;
  s.phase = 'after';
  s.wait = ready(s) ? LAST_STEPS : AFTER_STEPS;
  EVENTS.push({ type: 'snap', at: t.lines[t.at]!.at, clean, streak: s.streak, points, bend: t.bend || dir * 0.8, pace: Math.abs(t.pace), side: dir, first: t.first });
}
