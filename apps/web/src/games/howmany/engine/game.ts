import { dealLevel, easier, type Dealer } from './deal';
import type { GameConfig, GameEvent, GameState, Target, Task } from './types';

/**
 * The rules (D-202). A level is a row of small tasks; each arrives (`in`), waits for the child for as long as it
 * takes (`ask`), and once done cheers for a moment (`out`) before the next comes. There is no clock, there are no
 * lives and nothing is ever lost: a wrong try makes the touched thing wobble, the game then shows the right way
 * (it counts aloud, it pairs the basket's things with the card's dots, it shows both groups' numbers), and the
 * child tries again. What went wrong comes back once more, a little later in the same level, in an easier
 * arrangement (`easier`). Input is written into the state by the small functions below, so a test and the bot play
 * exactly as a finger does.
 */
export const STEP_MS = 1000 / 60;
/** A task's arrival: the things pop in; where one thing comes or goes, or two groups join, a little longer, to be watched. */
export const IN_STEPS = 24;
export const IN_STEPS_LONG = 72;
/** The moment after a task is done, before the next. */
export const OUT_STEPS = 84;
/**
 * Counting aloud: the host's „let's count together” is heard to its end, then comes one number at a time, slowly enough
 * to be said and followed. Past ten the full ten goes by quickly and unsaid, and the slow counting goes on from there.
 */
export const TELL_LEAD = 84;
export const TELL_PACE = 38;
export const TELL_QUICK = 12;
export const POINTS = { first: 20, later: 10 } as const;
/** Tasks brought back in one level, at most: a level stays short however it goes. */
export const MAX_ENCORES = 3;
/** After this many wrong tries at a task the right thing to touch is pointed at. */
export const HINT_AFTER = 2;

export const current = (s: GameState): Task => s.queue[s.at]!;
/** The child may act. */
export const asking = (s: GameState): boolean => s.status === 'playing' && s.phase === 'ask';
/** How many are in the basket or in the box. */
export const have = (s: GameState): number => (current(s).form === 'fill' ? s.placed : s.basket.length);
/** The cards take a press: where things are tapped first, only once all are counted. */
export const cardsOpen = (s: GameState): boolean => asking(s) && (current(s).form !== 'countAsk' || s.count >= current(s).n);
/** How many numbers the game says when it counts a task aloud (0: this task is shown another way). */
export function tellTotal(t: Task): number {
  return t.kind === 'howmany' || t.kind === 'onemore' || t.kind === 'join' || t.form === 'read' || t.form === 'empty' ? t.answer : 0;
}
/** The step, from the start of the counting, at which number `n` of `total` is told, and whether it is said aloud. */
export function tellAt(n: number, total: number): number {
  const quick = total > 10 ? 9 : 0;
  return TELL_LEAD + Math.min(n - 1, quick) * TELL_QUICK + Math.max(0, n - 1 - quick) * TELL_PACE;
}
export const tellSaid = (n: number, total: number): boolean => total <= 10 || n >= 10;
/** Whether `what` (its `i`-th) is the thing that wobbled last in this task. */
export const shook = (s: GameState, what: Target, i = 0): boolean => s.nope === what && s.nopeI === i && s.nopeAt > s.since;
/** The level's own tasks done: what the bar shows (it fills only when the level is finished; a task brought back does not move it). */
export const progress = (s: GameState): number => (s.status === 'won' ? s.cfg.tasks : Math.min(s.done, s.cfg.tasks - 1));

function begin(s: GameState): void {
  const t = current(s);
  s.phase = 'in';
  s.phaseIn = t.kind === 'onemore' || t.kind === 'join' ? IN_STEPS_LONG : IN_STEPS;
  s.marks = t.kind === 'count' ? Array.from({ length: t.n }, () => 0) : [];
  s.count = 0;
  s.basket = [];
  s.placed = 0;
  s.off = t.cards.length ? t.cards.map(() => false) : [false, false];
  s.wrongs = 0;
  s.teach = -1;
  s.told = 0;
  s.hint = false;
  // a task brought back starts with its help in place: the dots to pair with, the two numbers shown as things
  s.paired = t.easy && (t.form === 'give' || t.form === 'fill');
  s.over = 0;
  s.since = ++s.rev;
  s.pending.push({ type: 'task', kind: t.kind, form: t.form, guide: t.guide, easy: t.easy });
}

export function createGame(cfg: GameConfig): GameState {
  const dealer: Dealer = { rng: cfg.seed >>> 0, lastN: 0, lastWhat: -1 };
  const queue = dealLevel(dealer, cfg.level, cfg.range);
  const s: GameState = {
    cfg, rng: dealer.rng, status: 'playing', step: 0, timeMs: 0,
    queue, at: 0, phase: 'in', phaseIn: 0,
    marks: [], count: 0, basket: [], placed: 0, off: [], wrongs: 0, teach: -1, told: 0, hint: false, paired: false, over: 0, since: 0,
    nope: 'card', nopeI: -1, nopeAt: -1,
    score: 0, done: 0, firsts: 0, misses: 0, streak: 0, maxStreak: 0, tapped: 0, encores: 0,
    rev: 0, pending: [],
  };
  begin(s);
  return s;
}

/* ---------------- what a touch does ---------------- */

function wobble(s: GameState, what: Target, i: number): void {
  s.nope = what;
  s.nopeI = i;
  s.nopeAt = ++s.rev;
}

/** A touch that asks for nothing and costs nothing: a thing counted already, an empty basket's key. */
function nope(s: GameState, what: Target, i: number): false {
  wobble(s, what, i);
  s.pending.push({ type: 'nope' });
  return false;
}

function right(s: GameState): void {
  const t = current(s);
  const first = s.wrongs === 0;
  const points = first ? POINTS.first : POINTS.later;
  s.score += points;
  s.streak = first ? s.streak + 1 : 0;
  if (s.streak > s.maxStreak) s.maxStreak = s.streak;
  if (!t.easy) {
    s.done++;
    if (first) s.firsts++;
    else if (s.encores < MAX_ENCORES) {
      // once more, two tasks on (or at the very end), in an easier arrangement
      const dealer: Dealer = { rng: s.rng, lastN: t.n, lastWhat: t.what };
      // (never between a count and the „just as many” that speaks of it)
      const later = Math.min(s.at + 2, s.queue.length);
      s.queue.splice(s.queue[later]?.echo ? later + 1 : later, 0, easier(dealer, t));
      s.rng = dealer.rng;
      s.encores++;
    }
  }
  s.phase = 'out';
  s.phaseIn = OUT_STEPS;
  s.hint = false;
  s.rev++;
  s.pending.push({ type: 'right', first, points, n: t.n });
}

/** A wrong try: nothing is taken away. The thing wobbles, the game shows the right way, and after two the answer is pointed at. */
function wrong(s: GameState, what: Target, i: number, over = 0): void {
  s.wrongs++;
  s.misses++;
  if (what === 'card' || what === 'side') s.off[i] = true;
  if (what === 'done') { s.paired = true; s.over = over; }
  // the counting begins, or, where it was over already, begins again; one still going on is not cut short
  if (s.teach < 0) s.teach = 0;
  else if (s.told && s.told >= tellTotal(current(s))) { s.teach = 0; s.told = 0; }
  if (s.wrongs >= HINT_AFTER) s.hint = true;
  wobble(s, what, i);
  s.pending.push({ type: 'wrong', hint: s.hint, over });
}

/** Tap to count: thing `i` gets the next number. A thing already counted only wobbles. */
export function tapThing(s: GameState, i: number): boolean {
  const t = current(s);
  if (!asking(s) || t.kind !== 'count' || i < 0 || i >= t.n) return false;
  if (s.marks[i]) return nope(s, 'thing', i);
  s.marks[i] = ++s.count;
  s.tapped++;
  s.rev++;
  const last = s.count === t.n;
  s.pending.push({ type: 'count', n: s.count, last });
  if (last && t.form === 'count') right(s);
  return true;
}

/** A number card is chosen. */
export function pickCard(s: GameState, i: number): boolean {
  const t = current(s);
  if (!cardsOpen(s) || t.kind === 'compare' || i < 0 || i >= t.cards.length || s.off[i]) return false;
  if (t.cards[i] === t.answer) right(s);
  else wrong(s, 'card', i);
  return true;
}

/** More and fewer: one of the two (groups or number cards) is chosen. */
export function pickSide(s: GameState, i: number): boolean {
  const t = current(s);
  if (!asking(s) || t.kind !== 'compare' || (i !== 0 && i !== 1) || s.off[i]) return false;
  if (i === t.answer) right(s);
  else wrong(s, 'side', i);
  return true;
}

/** The basket: thing `i` of those lying about goes in. */
export function putIn(s: GameState, i: number): boolean {
  const t = current(s);
  if (!asking(s) || t.form !== 'give' || i < 0 || i >= t.groups[0]!.n || s.basket.includes(i)) return false;
  s.basket.push(i);
  s.rev++;
  s.pending.push({ type: 'put', n: s.basket.length });
  return true;
}

/** The box of ten: one more from the heap goes in (a full box takes no more). */
export function addOne(s: GameState): boolean {
  const t = current(s);
  if (!asking(s) || t.form !== 'fill') return false;
  if (s.placed >= t.boxes * 10) return nope(s, 'heap', 0);
  s.placed++;
  s.rev++;
  s.pending.push({ type: 'put', n: s.placed });
  return true;
}

/** The last thing put in comes back out (of the basket or of the box). */
export function takeBack(s: GameState): boolean {
  const t = current(s);
  if (!asking(s) || (t.form !== 'give' && t.form !== 'fill')) return false;
  if (have(s) === 0) return nope(s, 'basket', 0);
  if (t.form === 'fill') s.placed--;
  else s.basket.pop();
  s.rev++;
  s.pending.push({ type: 'back', n: have(s) });
  return true;
}

/** The green key: „that is how many”. With nothing put in yet it only wobbles. */
export function done(s: GameState): boolean {
  const t = current(s);
  if (!asking(s) || (t.form !== 'give' && t.form !== 'fill')) return false;
  const n = have(s);
  if (n === 0) return nope(s, 'done', 0);
  if (n === t.answer) right(s);
  else wrong(s, 'done', 0, n > t.answer ? 1 : -1);
  return true;
}

/* ---------------- a step ---------------- */

const EVENTS: GameEvent[] = [];

/** One step. Time only moves what is being shown; nothing is ever lost by waiting. */
export function tick(s: GameState): readonly GameEvent[] {
  const events = EVENTS;
  events.length = 0;
  if (s.status !== 'playing') return events;
  s.step++;
  s.timeMs += STEP_MS;
  if (s.pending.length) { for (const e of s.pending) events.push(e); s.pending.length = 0; }

  if (s.phase === 'in') {
    if (--s.phaseIn <= 0) {
      const t = current(s);
      s.phase = 'ask';
      // a guided task is counted aloud first; a compared pair brought back shows its numbers as things at once
      if (t.guide || (t.easy && t.kind === 'compare')) s.teach = 0;
      if (t.guide && tellTotal(t) === 0) s.hint = true;
      s.rev++;
      events.push({ type: 'ask' });
    }
  } else if (s.phase === 'ask') {
    const total = tellTotal(current(s));
    if (s.teach >= 0 && s.told < total) {
      s.teach++;
      if (s.teach >= tellAt(s.told + 1, total)) {
        s.told++;
        s.rev++;
        const last = s.told === total;
        // once it is counted, a guided task points at the card
        if (last && current(s).guide) s.hint = true;
        events.push({ type: 'tell', n: s.told, last, said: tellSaid(s.told, total) });
      }
    }
  } else if (--s.phaseIn <= 0) {
    if (s.at + 1 >= s.queue.length) {
      s.status = 'won';
      s.rev++;
      events.push({ type: 'won' });
    } else {
      s.at++;
      begin(s);
      // (the new task is told at once, not a step later)
      for (const e of s.pending) events.push(e);
      s.pending.length = 0;
    }
  }
  return events;
}
