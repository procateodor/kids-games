/**
 * Bright Sparks' round (D-196), pure and seeded: no DOM, no clock, no `Math.random`. A round is a list of questions
 * taken one at a time. Nothing hurries: the steps only count the time played and how long a friend thinks before
 * pointing. What a player asks for (`answer`, `lifeline`, `next`) is written into the state and taken at the next
 * step, so a test or the bot plays through the same doors as a finger.
 */
import type { BoostKind } from '../../kit/types';
import { rand, randInt } from '../../kit/rng';
import type { Action, GameConfig, GameEvent, GameState, Lifeline, Question } from './types';

export const STEP_MS = 1000 / 60;
/** A right answer's points, times the row it stands in (to five). */
export const POINTS = 10;
export const MAX_MULTIPLIER = 5;
/** How long the friend thinks before pointing (0.9 s), and how often the friend is right: four times in five. */
export const HINT_STEPS = 54;
export const HINT_ODDS = 0.8;
/** So many right answers in a row give a spark (one at a time): the next answer that is not right goes from the table, and the question waits once more. */
export const SPARK_ROW = 4;
/** The golden question's points: a round with a slip and this one is still worth less than one without a slip. */
export const GOLDEN = 30;
/** „Next” is taken only a moment after the answer (0.4 s), so one key pressed twice does not skip the fact. */
export const NEXT_AFTER = 24;

const EVENTS: GameEvent[] = [];
const NONE: readonly GameEvent[] = [];

export function createGame(cfg: GameConfig): GameState {
  return {
    cfg, rng: cfg.seed | 0, status: 'playing', timeMs: 0, steps: 0, since: 0,
    phase: 'ask', index: 0, picked: -1, hidden: [false, false, false, false], hint: -1, hintIn: 0,
    picks: [], score: 0, streak: 0, maxStreak: 0, right: 0,
    left: [...cfg.lifelines], used: 0, spare: 0, spared: 0, spark: false, sparked: 0, golden: null, known: false, gained: 0, input: null, rev: 0,
  };
}

/** The question on the table. */
export const current = (s: GameState): Question => s.golden ?? s.cfg.questions[Math.min(s.index, s.cfg.questions.length - 1)]!;
/** What a right answer is worth after `streak` right ones in a row (itself included). */
export const multiplier = (streak: number): number => Math.max(1, Math.min(MAX_MULTIPLIER, streak));
/** Whether an answer can be picked now: a question is waiting and „half” has not taken that answer away. */
export const canAnswer = (s: GameState, option: number): boolean =>
  s.status === 'playing' && s.phase === 'ask' && Number.isInteger(option) && option >= 0 && option < current(s).options.length && !s.hidden[option];
export const canUse = (s: GameState, which: Lifeline): boolean => s.status === 'playing' && s.phase === 'ask' && !s.golden && s.left.includes(which);
export const canNext = (s: GameState): boolean => s.status === 'playing' && s.phase !== 'ask' && s.since >= NEXT_AFTER;
/** The questions answered wrongly so far, in order: the facts that were new. */
export const missed = (s: GameState): Question[] => s.cfg.questions.filter((q, i) => i < s.picks.length && s.picks[i] !== q.right);
/** Whether the golden question comes after the facts now read again. */
export const asksGold = (s: GameState): boolean => s.phase === 'review' && !!s.cfg.extras && s.right >= s.cfg.need;
/** Whether the friend is still thinking. */
export const thinking = (s: GameState): boolean => s.hintIn > 0;

/* ---------------- what a player asks for ---------------- */

const ask = (s: GameState, a: Action) => { if (s.status === 'playing') s.input = a; };
export const answer = (s: GameState, option: number): void => { if (canAnswer(s, option)) ask(s, { type: 'answer', option }); };
export const lifeline = (s: GameState, which: Lifeline): void => { if (canUse(s, which)) ask(s, { type: 'lifeline', which }); };
export const next = (s: GameState): void => { if (canNext(s)) ask(s, { type: 'next' }); };

/** The help after a round was lost (kit/help.ts): each chance forgives one wrong answer. */
export function applyBoosts(s: GameState, boosts: readonly BoostKind[]): void {
  for (const b of boosts) if (b === 'chance') s.spare++;
}

/* ---------------- a step ---------------- */

function turn(s: GameState, phase: GameState['phase']) {
  s.phase = phase;
  s.since = 0;
}

function takeAnswer(s: GameState, option: number) {
  const q = current(s);
  const right = option === q.right;
  if (s.golden) {
    // it only gives: the round is won already, and neither its count nor its stars hear of it
    s.picked = option;
    s.known = right;
    s.gained = right ? GOLDEN : 0;
    s.score += s.gained;
    turn(s, 'shown');
    EVENTS.push({ type: 'goldenAnswered', right, points: s.gained });
    return;
  }
  if (!right && (s.spark || s.spare > 0)) {
    // forgiven: the answer goes, and the question can be answered again
    const { spark } = s;
    if (spark) { s.spark = false; s.sparked++; } else { s.spare--; s.spared++; }
    s.hidden[option] = true;
    s.streak = 0;
    if (s.hint === option) s.hint = -1;
    s.hintIn = 0;
    EVENTS.push({ type: 'spared', option, ...(spark ? { spark: true } : {}) });
    return;
  }
  s.picked = option;
  s.picks.push(option);
  s.hintIn = 0;
  if (right) {
    s.right++;
    s.streak++;
    s.maxStreak = Math.max(s.maxStreak, s.streak);
    s.gained = POINTS * multiplier(s.streak);
    s.score += s.gained;
  } else {
    s.streak = 0;
    s.gained = 0;
  }
  turn(s, 'shown');
  EVENTS.push({ type: 'answered', right, option, points: s.gained, streak: s.streak });
  // (none with the last question: there would be nothing to use it on)
  if (right && s.cfg.extras && s.streak % SPARK_ROW === 0 && !s.spark && s.index + 1 < s.cfg.questions.length) { s.spark = true; EVENTS.push({ type: 'spark' }); }
}

/** „Half”: two wrong answers go; one the friend points at stays if another can go instead. */
function takeHalf(s: GameState) {
  const q = current(s);
  for (let n = 0; n < 2; n++) {
    const wrong: number[] = [];
    for (let i = 0; i < q.options.length; i++) if (i !== q.right && !s.hidden[i]) wrong.push(i);
    if (wrong.length <= 1) break;
    const free = wrong.filter((i) => i !== s.hint);
    const from = free.length ? free : wrong;
    s.hidden[from[randInt(s, from.length)]!] = true;
  }
  EVENTS.push({ type: 'half' });
}

/** The friend's pick, made as the friend is asked: the right answer four times in five, else one of the wrong ones still shown. */
function friendsPick(s: GameState): number {
  const q = current(s);
  const sure = rand(s) < HINT_ODDS;
  const wrong: number[] = [];
  for (let i = 0; i < q.options.length; i++) if (i !== q.right && !s.hidden[i]) wrong.push(i);
  const slip = wrong.length ? wrong[randInt(s, wrong.length)]! : q.right;
  return sure ? q.right : slip;
}

function finish(s: GameState) {
  s.status = s.right >= s.cfg.need ? 'won' : 'lost';
  s.input = null;
  EVENTS.push(s.status === 'won' ? { type: 'won', perfect: s.right === s.cfg.questions.length } : { type: 'lost' });
}

function takeNext(s: GameState) {
  if (s.phase === 'shown' && s.index + 1 < s.cfg.questions.length) {
    s.index++;
    s.picked = -1;
    s.hint = -1;
    s.hintIn = 0;
    s.hidden = [false, false, false, false];
    turn(s, 'ask');
    EVENTS.push({ type: 'question', index: s.index });
    return;
  }
  const wrong = s.cfg.questions.length - s.right;
  // the facts that were new are read once more before the result; a round with nothing missed ends at once
  if (s.phase === 'shown' && wrong > 0 && !s.golden) {
    turn(s, 'review');
    EVENTS.push({ type: 'review', missed: wrong });
    return;
  }
  // the round is won and something in it was new: one of those facts is asked once more, for gold
  if (asksGold(s)) {
    const fresh = missed(s);
    s.golden = again(s, fresh[randInt(s, fresh.length)]!);
    s.picked = -1;
    s.hint = -1;
    s.hidden = [false, false, false, false];
    turn(s, 'ask');
    EVENTS.push({ type: 'golden' });
    return;
  }
  finish(s);
}

/** The question with its answers in another order: it is the answer that is to be known, not its place. */
function again(s: GameState, q: Question): Question {
  const order = q.options.map((_, i) => i);
  do for (let i = order.length - 1; i > 0; i--) { const j = randInt(s, i + 1); [order[i], order[j]] = [order[j]!, order[i]!]; }
  while (order.indexOf(q.right) === q.right);
  return { ...q, options: order.map((i) => q.options[i]!), right: order.indexOf(q.right) };
}

/** One step; returns what happened (the same array each time: read it before the next step). */
export function tick(s: GameState): readonly GameEvent[] {
  if (s.status !== 'playing') return NONE;
  EVENTS.length = 0;
  s.steps++;
  s.since++;
  s.timeMs += STEP_MS;
  // the friend's pick was made when asked (`hint` holds it, hidden); it shows once the thinking is done
  if (s.hintIn > 0 && --s.hintIn === 0) EVENTS.push({ type: 'hint', option: s.hint });
  const a = s.input;
  s.input = null;
  if (a) {
    if (a.type === 'answer' && canAnswer(s, a.option)) takeAnswer(s, a.option);
    else if (a.type === 'lifeline' && canUse(s, a.which)) {
      s.left = s.left.filter((l) => l !== a.which);
      s.used++;
      if (a.which === 'half') takeHalf(s);
      else {
        s.hint = friendsPick(s);
        s.hintIn = HINT_STEPS;
        EVENTS.push({ type: 'asked' });
      }
    } else if (a.type === 'next' && canNext(s)) takeNext(s);
  }
  if (EVENTS.length) s.rev++;
  return EVENTS;
}
