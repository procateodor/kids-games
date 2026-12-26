import { SPACING, dealRound, signsOf } from './deal';
import { ATTRS, type Bin, type GameConfig, type GameEvent, type GameState, type Rule, type Thing } from './types';

/** The simulation's fixed step: 60 a second. */
export const STEP_MS = 1000 / 60;
/** The pause between two rounds, in steps, and the moment in it when the signs turn over (by then the full containers stand on the wall's shelf: render/row.ts). */
export const TURN_STEPS = 124;
export const SWAP_AT = 60;
/** A thing put right, a golden one, and a round without a single miss. */
export const POINTS = { thing: 10, golden: 30, clean: 50 } as const;
export const MAX_MULT = 5;
/** After this many wrong tries with one thing, the right container glows when it is lifted. */
export const HINT_AFTER = 2;
/** The part of the shelf a hand reaches: a thing just riding in or about to leave is not there yet. */
const REACH = { from: 0.02, to: 0.98 } as const;
/** How far past the shelf's end a thing rides before it comes round again. */
const EXIT = 0.06;

/* ---------------- the rules ---------------- */

/** A thing has everything a sign shows (a counting sign's number aside). */
export function matches(t: Thing, r: Rule): boolean {
  for (const a of ATTRS) if (r[a] >= 0 && r[a] !== t[a]) return false;
  return true;
}

/** Whether a container takes a thing now: its sign fits and it is not full; the "not ours" basket takes what no sign fits. */
export function accepts(s: GameState, t: Thing, bin: Bin): boolean {
  const r = bin.rule;
  if (r.other) {
    for (const b of s.bins) if (!b.rule.other && matches(t, b.rule)) return false;
    return true;
  }
  return matches(t, r) && (r.count === 0 || bin.pile.length < r.count) && !hasOne(t, bin);
}

/** A container that shares out has one like this already. */
function hasOne(t: Thing, bin: Bin): boolean {
  const e = bin.rule.each;
  return !!e && bin.pile.some((o) => o[e.by] === t[e.by]);
}

/** The container a thing belongs in (the first that takes it), or -1. What the bot reads off the signs, and the hint. */
export function rightBin(s: GameState, t: Thing): number {
  for (let i = 0; i < s.bins.length; i++) if (accepts(s, t, s.bins[i]!)) return i;
  return -1;
}

export const multiplier = (s: GameState): number => Math.max(1, Math.min(MAX_MULT, s.streak));
export function thingById(s: GameState, id: number): Thing | null {
  for (const t of s.things) if (t.id === id) return t;
  return null;
}
export const heldThing = (s: GameState): Thing | null => (s.held < 0 ? null : thingById(s, s.held));
/** A thing a hand can reach: any on the table; on the shelf, those in view. */
export const inReach = (s: GameState, t: Thing): boolean => s.shelf === 0 || (t.x >= REACH.from && t.x <= REACH.to);
const playing = (s: GameState): boolean => s.status === 'playing' && s.phase === 'play';
/**
 * The container that glows: the one for the thing in hand, or for the one that has just gone back (the game says „look
 * where” at that very moment), once that thing has been put wrong twice.
 */
export function hintBin(s: GameState): number {
  const t = heldThing(s) ?? thingById(s, s.astray);
  return t && t.wrongs >= HINT_AFTER ? rightBin(s, t) : -1;
}

export function createGame(cfg: GameConfig): GameState {
  const s: GameState = {
    cfg, rng: cfg.seed | 0, status: 'playing', step: 0, timeMs: 0,
    round: 0, phase: 'play', turnIn: 0, bins: [], things: [], coming: [], slots: 0, shelf: 0, back: false, sized: false, base: { shape: -1, food: -1 }, nextId: 1,
    held: -1, over: -1, astray: -1, aim: 0, cursor: -1, keys: false, cols: 4,
    score: 0, streak: 0, maxStreak: 0, sorted: 0, misses: 0, roundMisses: 0, golden: 0, pending: [],
  };
  s.things = dealRound(s, cfg.rounds[0]!);
  return s;
}

/* ---------------- input: what a hand, a key or a pad does, written into the state ---------------- */

export const canLift = (s: GameState, id: number): boolean => {
  const t = thingById(s, id);
  return playing(s) && !!t && inReach(s, t);
};

/** Lifts a thing (a press on it, a tap). The one in hand, if any, goes back first. */
export function lift(s: GameState, id: number): boolean {
  if (!canLift(s, id)) return false;
  if (s.held === id) return true;
  if (s.held >= 0) putDown(s);
  s.held = id;
  s.over = -1;
  s.astray = -1;
  s.cursor = id;
  s.pending.push({ type: 'lift', id });
  return true;
}

/** Puts the thing in hand back where it was: never a miss. */
export function putDown(s: GameState): void {
  if (s.held < 0) return;
  s.pending.push({ type: 'down', id: s.held });
  s.held = -1;
  s.over = -1;
}

/** The thing in hand is over a container (it lights up), or over none (-1). */
export function hover(s: GameState, bin: number): void {
  s.over = s.held >= 0 && bin >= 0 && bin < s.bins.length ? bin : -1;
}

/** The first thing in reach after a place on the table (or the one furthest along the shelf): where the ring goes next. */
function nextThing(s: GameState, afterSlot: number): Thing | null {
  let best: Thing | null = null;
  let first: Thing | null = null;
  for (const t of s.things) {
    if (!inReach(s, t)) continue;
    if (s.shelf > 0) { if (!best || t.x > best.x) best = t; continue; }
    if (!first || t.slot < first.slot) first = t;
    if (t.slot > afterSlot && (!best || t.slot < best.slot)) best = t;
  }
  return best ?? first;
}

/** Drops the thing in hand into a container. Right: it stays. Wrong (or the container is full): it goes back, a miss. */
export function dropInto(s: GameState, bin: number): boolean {
  const t = heldThing(s);
  const b = s.bins[bin];
  if (!t || !b || !playing(s)) return false;
  s.held = -1;
  s.over = -1;
  if (!accepts(s, t, b)) {
    t.wrongs++;
    s.astray = t.id;
    s.misses++;
    s.roundMisses++;
    s.streak = 0;
    const twice = hasOne(t, b) && b.pile.length < b.rule.count;
    s.pending.push({ type: 'wrong', id: t.id, bin, full: !twice && !b.rule.other && matches(t, b.rule), ...(twice ? { twice } : {}), hint: t.wrongs >= HINT_AFTER });
    return false;
  }
  s.things.splice(s.things.indexOf(t), 1);
  b.pile.push(t);
  s.streak++;
  s.maxStreak = Math.max(s.maxStreak, s.streak);
  s.sorted++;
  if (t.golden) s.golden++;
  const points = (t.golden ? POINTS.golden : POINTS.thing) * multiplier(s);
  s.score += points;
  s.cursor = nextThing(s, t.slot)?.id ?? -1;
  s.pending.push({ type: 'sorted', id: t.id, bin, points, streak: s.streak, golden: t.golden, full: b.rule.count > 0 && b.pile.length >= b.rule.count });
  return true;
}

/** The thing the keys' ring is on: the one it was left on, or the first in reach. */
export function cursorThing(s: GameState): Thing | null {
  const t = thingById(s, s.cursor);
  return t && inReach(s, t) ? t : nextThing(s, -1);
}

/** The table's columns as the picture lays it out, so up and down go where they look. */
export function setCols(s: GameState, n: number): void { s.cols = Math.max(1, Math.floor(n)); }

/**
 * The arrow keys, the stick or the cross. With nothing in hand the ring moves among the things; with a thing in hand,
 * left and right choose the container it hangs over.
 */
export function moveCursor(s: GameState, dx: number, dy: number): void {
  if (!playing(s)) return;
  s.keys = true;
  if (s.held >= 0) {
    if (!dx) return;
    const n = s.bins.length;
    s.over = ((s.over < 0 ? s.aim : s.over + dx) + n) % n;
    s.aim = s.over;
    return;
  }
  const cur = thingById(s, s.cursor);
  if (!cur || !inReach(s, cur)) { s.cursor = nextThing(s, -1)?.id ?? -1; return; }
  let best: Thing | null = null;
  let wrap: Thing | null = null;
  let cost = Infinity;
  const along = s.shelf > 0 || dx !== 0;
  const dir = s.shelf > 0 ? (s.back ? -dx : dx) || dy : dx;
  const place = (t: Thing): number => (s.shelf > 0 ? t.x : t.slot) * dir;
  for (const t of s.things) {
    if (t === cur || !inReach(s, t)) continue;
    if (along) {
      // along the row: the next one that way, and round to the other end
      const d = place(t) - place(cur);
      if (d > 0 && d < cost) { cost = d; best = t; }
      if (!wrap || place(t) < place(wrap)) wrap = t;
    } else {
      const rows = (Math.floor(t.slot / s.cols) - Math.floor(cur.slot / s.cols)) * dy;
      const c = rows * 100 + Math.abs((t.slot % s.cols) - (cur.slot % s.cols));
      if (rows > 0 && c < cost) { cost = c; best = t; }
    }
  }
  const to = best ?? wrap;
  if (to) s.cursor = to.id;
}

/** Space, Enter or the pad's A: lifts the ringed thing, or drops the thing in hand into the chosen container. */
export function act(s: GameState): void {
  if (!playing(s)) return;
  s.keys = true;
  if (s.held >= 0) { dropInto(s, s.over >= 0 ? s.over : Math.min(s.aim, s.bins.length - 1)); return; }
  const t = cursorThing(s);
  if (t && lift(s, t.id)) s.over = Math.min(s.aim, s.bins.length - 1);
}

/** A number key: the thing in hand (or the ringed one) goes straight into that container. */
export function pickBin(s: GameState, bin: number): void {
  if (!playing(s) || bin < 0 || bin >= s.bins.length) return;
  s.keys = true;
  if (s.held < 0) {
    const t = cursorThing(s);
    if (!t || !lift(s, t.id)) return;
  }
  s.aim = bin;
  dropInto(s, bin);
}

/** A pointer is in use: the keys' ring hides. */
export function pointed(s: GameState): void { s.keys = false; }

/* ---------------- a step ---------------- */

const events: GameEvent[] = [];

export function tick(s: GameState): readonly GameEvent[] {
  events.length = 0;
  for (const e of s.pending) events.push(e);
  s.pending.length = 0;
  if (s.status !== 'playing') return events;
  s.step++;
  s.timeMs += STEP_MS;

  if (s.phase === 'turn') {
    s.turnIn--;
    if (s.turnIn === SWAP_AT) {
      // the signs turn over: the next round's containers stand there, its things are on their way
      s.round++;
      const before = signsOf(s);
      s.coming = dealRound(s, s.cfg.rounds[s.round]!);
      events.push({ type: 'signs', round: s.round, fresh: signsOf(s) !== before });
    } else if (s.turnIn <= 0) {
      s.things = s.coming;
      s.coming = [];
      s.phase = 'play';
      s.roundMisses = 0;
      s.cursor = -1;
      events.push({ type: 'deal', round: s.round, shelf: s.shelf > 0 });
    }
    return events;
  }

  if (s.shelf > 0) {
    const v = 1 / (s.shelf * 60);
    let last = 0;
    for (const t of s.things) {
      t.px = t.x;
      if (t.id !== s.held) t.x += v;
      if (t.x < last) last = t.x;
    }
    for (const t of s.things) {
      if (t.x <= 1 + EXIT || t.id === s.held) continue;
      // not picked: it comes round again behind the others. A miss for the stars, nothing more
      t.x = t.px = last = Math.min(-EXIT, last - SPACING);
      t.laps++;
      s.misses++;
      s.roundMisses++;
      events.push({ type: 'lap', id: t.id });
    }
  }

  if (!s.things.length) {
    const clean = s.roundMisses === 0;
    const bonus = clean ? POINTS.clean : 0;
    const last = s.round >= s.cfg.rounds.length - 1;
    s.score += bonus;
    events.push({ type: 'round', round: s.round, clean, bonus, last });
    if (last) { s.status = 'won'; events.push({ type: 'won' }); }
    else { s.phase = 'turn'; s.turnIn = TURN_STEPS; }
  }
  return events;
}
