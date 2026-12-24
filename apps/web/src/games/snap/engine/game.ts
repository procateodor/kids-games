import { FOOD, type GameConfig, type GameEvent, type GameState, type LevelDef, type Line, type Rule, type SlipKind, type Thing, type ThingSpec } from './types';

/**
 * Snap!'s rules, one step at a time (60 a second). Every way to play comes down to one force on the thing (`drive`): a
 * finger, a mouse or a stick says it outright, a key or a switch builds it up. So the eight rules are written once
 * and are the same for everybody.
 */
export const STEP_MS = 1000 / 60;
const DT = STEP_MS / 1000;

/** Steps a thing takes to come to the table, the joy after one gave, and after the last of all. */
export const ENTER_STEPS = 20;
export const AFTER_STEPS = 42;
export const LAST_STEPS = 64;

/** A tap's nudge, the steps it takes, and how holding gathers pace after that (bends a second, and at most). */
const NUDGE = 0.13;
const NUDGE_STEPS = 7;
const HOLD_FROM = 11;
const HOLD_GAIN = 20;
const HOLD_MOST = 3.6;
/** To and fro, one press is one whole swing, however short: these steps, and as many bends in each. */
const SWING_STEPS = 16;
const SWING = 0.085;

/** Slips on one thing after which it gives anyway: nobody stays stuck. */
export const MERCY = 3;

/** The rules' own measures, before a level's `ease`. Bends, seconds, bends a second. */
export const TUNE = {
  /** Bent from `from` to 1 within `time`. */
  brisk: { from: 0.35, time: 0.5 },
  /** Slower than `pace`; twice as quick fills the stress in `1 / fill` seconds. */
  gentle: { from: 0.12, pace: 1.25, fill: 3, ease: 0.9 },
  /** Between the marks for `time`; past `most` it is crushed. The picture shows the pose at `pose`. */
  hold: { low: 0.55, high: 1.08, most: 1.42, time: 1, pose: 0.8 },
  /** The light crosses once in `period`; it is over the crease for `window`; a push in it to `at` is enough. */
  beat: { period: 2.2, window: 0.8, at: 0.62, stiff: 0.55, most: 1.1 },
  /** Bent past `at` to one side, then the other, `times` in all. */
  fro: { at: 0.72, times: 5 },
  /** Past `hump` it pushes back; through `at` it gives; it bears the strain for `time`. */
  spring: { hump: 0.6, at: 1.3, time: 1.4, low: 0.7 },
} as const;

export const POINTS = { clean: 100, streak: 20, streakMost: 5, crumbly: 40, line: 30 } as const;

const clamp = (n: number, lo: number, hi: number): number => Math.max(lo, Math.min(hi, n));

export function configFromLevel(level: LevelDef, seed = 1): GameConfig {
  return {
    mode: 'adventure', levelId: level.id, seed, things: level.things, unit: level.unit, late: level.index > 4, who: level.who, crumbs: level.crumbs, ease: level.ease ?? 1,
    par: { streak: level.streak, slips: level.slips },
  };
}

/** The lines a thing has: one in the middle, or several in even pieces, each with its place in the order. */
export function linesOf(spec: ThingSpec): Line[] {
  const order = spec.lines ?? [1];
  return order.map((n, i) => ({ at: ((i + 1) / (order.length + 1)) * 2 - 1, order: n, done: false }));
}

export function newThing(spec: ThingSpec): Thing {
  const lines = linesOf(spec);
  return {
    spec, lines, at: lines.findIndex((l) => l.order === 1),
    drive: 0, bend: 0, was: 0, pace: 0, base: 0, lock: false, lockAt: 0, pushAge: -1, nudge: 0, spent: false, dir: 1, byPush: false,
    crack: 0, rise: 0, fray: 0, stress: 0, stay: 0, wear: 0, last: 0, light: -1.4, lit: false, litAt: 0, strain: 0, told: false, slips: 0, idle: 0,
  };
}

export function createGame(cfg: GameConfig): GameState {
  return {
    cfg, status: 'playing', step: 0, timeMs: 0,
    input: { grip: false, raw: 0, push: 0, auto: true, side: 0 },
    phase: 'enter', wait: ENTER_STEPS, index: 0, thing: newThing(cfg.things[0]!),
    done: 0, clean: 0, eaten: 0, slips: 0, streak: 0, maxStreak: 0, score: 0,
  };
}

/** The line whose turn it is, and the line that a hold on `side` bends. */
export const nextLine = (t: Thing): number => {
  let best = -1;
  t.lines.forEach((l, i) => { if (!l.done && (best < 0 || l.order < t.lines[best]!.order)) best = i; });
  return best;
};
export function heldLine(t: Thing, side: -1 | 0 | 1): number {
  if (t.spec.rule !== 'order' || side === 0) return nextLine(t);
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
function answer(rule: Rule, t: Thing): number {
  const a = Math.abs(t.drive);
  const sign = t.drive < 0 ? -1 : 1;
  if (rule === 'beat' && !t.lit) { const s = TUNE.beat.stiff; return sign * (a <= s ? a : s + (a - s) * 0.3); }
  if (rule === 'spring') { const h = TUNE.spring.hump; return sign * (a <= h ? a : h + (a - h) * 0.4); }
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
  // between two things: a finger that stays down goes on from where it is; a key kept down is let go and pressed again
  t.was = t.bend;
  t.base = i.grip ? i.raw : 0;
  if (!i.push) t.spent = false; else if (t.pushAge >= 0 || s.phase === 'after') t.spent = true;
  s.wait--;
  if (s.wait > 0) return EVENTS;
  if (s.phase === 'enter') { s.phase = 'work'; EVENTS.push({ type: 'ready', index: s.index }); return EVENTS; }
  if (s.done >= s.cfg.things.length) { s.status = 'won'; EVENTS.push({ type: 'won' }); return EVENTS; }
  s.index++;
  const held = t.spent;
  s.thing = newThing(s.cfg.things[s.index]!);
  s.thing.spent = held;
  s.thing.base = t.base;
  s.phase = 'enter';
  s.wait = ENTER_STEPS;
  EVENTS.push({ type: 'enter', index: s.index });
  return EVENTS;
}

function work(s: GameState, t: Thing): void {
  const { input: i, cfg } = s;
  const rule = t.spec.rule;
  const ease = cfg.ease;
  t.was = t.bend;

  /* ---- the force ---- */

  if (t.lock) {
    // the hold slipped: it comes back when the finger lets go, or turns back a good way
    if (!i.grip || Math.abs(i.raw - t.lockAt) > 0.4) { t.lock = false; t.base = i.grip ? i.raw : 0; }
  }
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
      t.nudge = rule === 'fro' ? SWING_STEPS : NUDGE_STEPS;
      t.dir = i.auto && rule === 'fro' && t.last !== 0 ? (-t.last as -1 | 1) : (i.push as -1 | 1);
    }
    if (t.pushAge >= 0) t.pushAge++;
    t.byPush = true;
    let add = t.nudge-- > 0 ? NUDGE / NUDGE_STEPS : 0;
    if (t.pushAge > HOLD_FROM) add = Math.min(HOLD_MOST, (t.pushAge - HOLD_FROM) * DT * HOLD_GAIN) * DT;
    let to = t.drive + t.dir * add;
    // held with a key, a thing that wants to be held stops at its mark by itself: the key's skill is not to let go
    if (rule === 'hold') to = clamp(to, -TUNE.hold.pose, TUNE.hold.pose);
    // (the bend back through straight is no work of the child's)
    if (rule === 'fro') to = t.drive * t.dir < 0 ? t.drive * 0.7 + t.dir * 0.02 : t.dir * Math.min(1, Math.abs(t.drive) + SWING);
    t.drive = to;
  } else if (gripping) {
    t.byPush = false;
    t.nudge = 0;
    const want = clamp(i.raw - t.base, -1.6, 1.6);
    t.drive += (want - t.drive) * 0.5;
  } else {
    // let go: back towards straight, at once from a finger, slowly after a tap so the next one adds to it
    const slow = t.byPush && !t.lock && (rule === 'plain' || rule === 'gentle' || rule === 'order' || rule === 'hold');
    const back = slow ? 0.07 * DT : (t.byPush ? 2.6 : 5.5) * DT;
    t.drive = Math.abs(t.drive) <= back ? 0 : t.drive - Math.sign(t.drive) * back;
  }

  /* ---- the light, before the thing answers ---- */

  if (rule === 'beat') {
    const { period } = TUNE.beat;
    const span = 2.8 / period;
    t.light += span * DT;
    if (t.light > 1.4) t.light -= 2.8;
    const lit = Math.abs(t.light) <= (TUNE.beat.window * ease * span) / 2;
    if (lit && !t.lit) { t.litAt = before; EVENTS.push({ type: 'light' }); }
    t.lit = lit;
  }

  /* ---- the bend ---- */

  t.bend = answer(rule, t);
  const a = Math.abs(t.drive);
  const dir: -1 | 1 = t.drive < 0 ? -1 : 1;
  t.pace += ((a - before) / DT - t.pace) * 0.3;
  creak(t, before, a);

  /* ---- the rule ---- */

  switch (rule) {
    case 'plain':
      run(t, a);
      if (a >= 1) snap(s, t, dir);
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
      if (a >= 1) { if (late <= 0) snap(s, t, dir); else slip(s, t, 'fray'); }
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
      else if (a >= 1) snap(s, t, dir);
      break;
    }

    case 'hold': {
      const h = TUNE.hold;
      const low = h.low - (ease - 1) * 0.15;
      const at = a >= low && a <= h.high;
      if (at) { if (t.stay === 0) EVENTS.push({ type: 'mark' }); t.stay = Math.min(1, t.stay + DT / h.time); } else t.stay = Math.max(0, t.stay - DT * 0.5);
      t.crack = t.stay;
      if (a > h.most) slip(s, t, 'crush');
      else if (t.stay >= 1) snap(s, t, dir);
      break;
    }

    case 'order': {
      const right = nextLine(t);
      // (the half in the hand is chosen as it is taken: it does not change in the middle of a bend)
      if (a < 0.12) t.at = heldLine(t, i.grip || i.push ? i.side : 0);
      if (t.at === right) {
        run(t, a);
        if (a >= 1) lineGives(s, t, dir);
      } else {
        t.crack = Math.max(0, t.crack - DT);
        if (a >= 0.4 && !t.told) { t.told = true; EVENTS.push({ type: 'notyet' }); }
        if (a >= 1) slip(s, t, 'wrong');
      }
      if (a < 0.2) t.told = false;
      break;
    }

    case 'beat': {
      const b = TUNE.beat;
      run(t, t.lit ? a : Math.min(a, b.stiff) * 0.8);
      if (t.lit) { if (a >= b.at && a > t.litAt + 0.08) snap(s, t, dir); }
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
        if (t.wear >= of) { t.crack = 1; snap(s, t, dir); } else EVENTS.push({ type: 'wear', n: t.wear, of, side: dir });
      }
      break;
    }

    case 'spring': {
      const p = TUNE.spring;
      run(t, a / p.at);
      if (a >= p.at) { snap(s, t, dir); break; }
      if (a > p.low) t.strain += DT; else t.strain = Math.max(0, t.strain - DT * 3);
      const letGo = !gripping && !pushing && before > p.low;
      if (letGo || t.strain > p.time * ease) slip(s, t, 'swing');
      break;
    }
  }
}

/** Cracks run as far as it is bent and close only a little when it is let go. */
function run(t: Thing, a: number): void {
  const to = clamp((a - 0.3) / 0.7, 0, 1);
  t.crack = to > t.crack ? to : Math.max(to, t.crack - 0.35 * DT);
}

/** The creak: a sound at each small step of the bend, on the way there and not on the way back. */
function creak(t: Thing, before: number, a: number): void {
  if (a <= before) return;
  const top = t.spec.rule === 'spring' ? TUNE.spring.at : 1;
  const step = top / 11;
  if (Math.floor(a / step) > Math.floor(before / step)) EVENTS.push({ type: 'creak', level: clamp(a / top, 0, 1) });
}

function slip(s: GameState, t: Thing, kind: SlipKind): void {
  t.slips++;
  s.slips++;
  s.streak = 0;
  const left = s.cfg.crumbs - s.slips;
  EVENTS.push({ type: 'slip', kind, left: Math.max(0, left) });
  if (left < 0) { s.status = 'lost'; s.cause = 'crumbs'; EVENTS.push({ type: 'lost' }); return; }
  // enough of it: it gives as it is, a little crumbly, and the picnic goes on
  if (t.slips >= MERCY) { snap(s, t, t.drive < 0 ? -1 : 1); return; }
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

function lineGives(s: GameState, t: Thing, dir: -1 | 1): void {
  const line = t.lines[t.at]!;
  if (t.lines.filter((l) => !l.done).length === 1) { snap(s, t, dir); return; }
  const side = sideOf(t, t.at);
  line.done = true;
  s.score += POINTS.line;
  EVENTS.push({ type: 'line', at: line.at, side, left: t.lines.filter((l) => !l.done).length, points: POINTS.line, bend: t.bend });
  t.drive = 0;
  t.nudge = 0;
  t.bend = 0;
  t.was = 0;
  t.pace = 0;
  t.crack = 0;
  t.base = s.input.raw;
  t.at = heldLine(t, s.input.side);
  // a key kept down goes on to the next line, at the pace of a hold that has just begun
  if (t.pushAge > HOLD_FROM) t.pushAge = HOLD_FROM;
}

function snap(s: GameState, t: Thing, dir: -1 | 1): void {
  const clean = t.slips === 0;
  s.done++;
  if (FOOD.has(t.spec.kind)) s.eaten++;
  if (clean) { s.clean++; s.streak++; s.maxStreak = Math.max(s.maxStreak, s.streak); }
  const points = clean ? POINTS.clean + POINTS.streak * Math.min(POINTS.streakMost, s.streak - 1) : POINTS.crumbly;
  s.score += points;
  t.lines[t.at]!.done = true;
  t.crack = 1;
  s.phase = 'after';
  s.wait = s.done >= s.cfg.things.length ? LAST_STEPS : AFTER_STEPS;
  EVENTS.push({ type: 'snap', at: t.lines[t.at]!.at, clean, streak: s.streak, points, bend: t.bend || dir * 0.8, pace: Math.abs(t.pace), side: dir });
}
