import type { Half } from '@/games/kit/duel';
import type { GameOutcome } from '@/games/kit/types';
import type { Desk } from '@/platform/audio/player';
import { SIDES, across, liliesFor, type Played, type Side } from '../match';
import type { Live } from '../live';
import { GOOD_THING, GRACE_MS, MOST_MS, TURN_MS, isTurnOver, playedIn, pointsOf, type Run, type TurnRule } from '../turns';
import type { Difficulty } from '@/games/kit/types';
import { Shade, type Ink } from './ghost';

/*
 * One round of two games played at once: what the halves have in common. The time they share, the lilies each opens over
 * as many goes as it takes, waiting for both when one waits, a new go for one while the other plays on, the end for both
 * at once, and the few numbers each half tells of its figure for the other's picture. No screen: Both.tsx has that.
 */

/** Time goes on only while a game steps, and never by more than this at once. */
const MOST_GAP_MS = 100;
/** So near the end nobody is sent off once more: the 3-2-1 would still be counting. */
export const TOO_LATE_MS = 3_500;
/** A pause menu comes up with the page's next drawing: the two may have gone on by then. */
const LATE_MENU_MS = 250;

export interface TableIo {
  rule: TurnRule;
  pace: Readonly<Record<Side, Difficulty>>;
  marks: Readonly<Record<Side, readonly number[]>>;
  live: Readonly<Record<Side, Live>>;
  /** Whom each child has chosen to be. */
  friend: Readonly<Record<Side, string>>;
  ink: Readonly<Record<Side, Ink>>;
  still(): boolean;
  /** Whether the other child is to be seen. */
  ghosts(): boolean;
  onLily(side: Side, n: number): void;
  /** Both games wait, or go on. */
  onHeld(held: boolean): void;
  /** A half has nothing more to play: it waits for the end with its board as it is. */
  onOut(side: Side): void;
  /** The round is over for both. */
  onOver(): void;
  onPad(side: Side, button: string): void;
  /** One place for the sounds of both, and how far to its own side each is heard (0 to 1). */
  desk: Desk;
  pan: number;
  now?(): number;
}

interface Goes { base: number; points: number; score: number; time: number; count: number; row: number; run: Run | null; fresh: boolean; state: 'on' | 'out' | 'done' }

export interface Table {
  readonly half: Readonly<Record<Side, Half>>;
  readonly held: boolean;
  /** Both have set off. */
  begin(): void;
  hold(): void;
  go(): void;
  /** A game reports the end of a go (`onFinish`). */
  finished(side: Side, outcome: GameOutcome): void;
  /** What the round leaves behind for each. */
  played(side: Side): Played;
  drop(): void;
}

export function createTable(io: TableIo): Table {
  const now = io.now ?? (() => performance.now());
  const whole = io.rule.acts ? MOST_MS : io.rule.ms ?? TURN_MS;
  const goes = (): Goes => ({ base: 0, points: 0, score: 0, time: 0, count: 0, row: 0, run: null, fresh: true, state: 'on' });
  const at: Record<Side, Goes> = { left: goes(), right: goes() };
  const shade: Record<Side, Shade> = { left: new Shade(io.ink.right, io.still), right: new Shade(io.ink.left, io.still) };
  const pauses: Partial<Record<Side, () => void>> = {};
  const resumes: Partial<Record<Side, () => void>> = {};
  const again: Partial<Record<Side, () => void>> = {};
  let stage: 'before' | 'play' | 'closing' | 'over' = 'before';
  let held = false;
  let spent = 0;
  let last = 0;
  /** Whose menu had not come up yet when the two went on: until when it only lets its game go on too. */
  const late: Partial<Record<Side, number>> = {};

  const settle = () => {
    if (stage === 'closing' && SIDES.every((side) => at[side].state !== 'on')) { stage = 'over'; io.onOver(); }
    // (a game of thinking ends by its own acts: with both done there is nothing to wait for)
    else if (stage === 'play' && SIDES.every((side) => at[side].state === 'done')) { stage = 'over'; io.onOver(); }
  };
  const close = () => { if (stage === 'play') { stage = 'closing'; settle(); } };

  const step = (side: Side, run: Run) => {
    const mine = at[side];
    // (a go that was still being counted in as the round ended)
    if (stage === 'over' || stage === 'before') { if (stage === 'over' && run.status === 'playing') run.status = 'won'; return; }
    const t = now();
    spent += Math.max(0, Math.min(MOST_GAP_MS, t - last));
    last = t;
    if ((run.timeMs ?? 0) < mine.time) { mine.base += mine.points; mine.points = mine.score = 0; mine.fresh = true; }
    if (mine.state === 'out') mine.state = 'on';
    mine.run = run;
    mine.time = run.timeMs ?? 0;
    const gain = (run.score ?? 0) - mine.score;
    mine.score = run.score ?? 0;
    mine.points = pointsOf(io.rule, run);
    const before = io.live[side].lilies;
    const lilies = liliesFor(io.marks[side], mine.base + mine.points);
    io.live[side].tell(lilies, spent / whole);
    for (let n = before + 1; n <= lilies; n++) io.onLily(side, n);
    // the time is up for both at once, on a good thing of either, or a little later without one
    if (spent >= whole + GRACE_MS || (spent >= whole && gain >= GOOD_THING)) close();
    if (run.status !== 'playing') return;
    if (stage !== 'play' || (io.rule.acts && isTurnOver(io.rule, run, gain))) { mine.state = 'done'; run.status = 'won'; }
  };

  const hold = () => {
    if (held || stage === 'before' || stage === 'over') return;
    held = true;
    io.onHeld(true);
    for (const side of SIDES) pauses[side]?.();
  };
  const go = () => {
    if (!held) return;
    held = false;
    last = now();
    io.onHeld(false);
    for (const side of SIDES) {
      if (resumes[side]) resumes[side](); else late[side] = now() + LATE_MENU_MS;
      const once = again[side];
      delete again[side];
      once?.();
    }
  };

  const half = (side: Side): Half => ({
    side,
    friend: io.friend[side],
    ink: io.ink[side],
    tell(write, safe) {
      if (stage === 'before') return;
      shade[across(side)].tell(write, at[side].fresh, safe);
      at[side].fresh = false;
    },
    ghost: () => shade[side].frame(io.ghosts() && at[across(side)].state !== 'out' && stage !== 'before', now()),
    mine: (e) => (side === 'left' ? LEFT : RIGHT).test(e.code),
    step: (run) => step(side, run as Run),
    frame: (alpha) => { shade[across(side)].share = alpha; },
    hold: (pause) => { pauses[side] = pause; },
    paused: (resume) => {
      const missed = !held && now() < (late[side] ?? 0);
      delete late[side];
      if (missed) { resume(); return () => {}; }
      resumes[side] = resume;
      hold();
      return () => {
        delete resumes[side];
        // (a game that goes on by a key of its own takes the other along; one whose go has just ended has only left its menu)
        queueMicrotask(() => { if (held && !resumes[side] && at[side].state !== 'out') go(); });
      };
    },
    out(retry) {
      if (stage !== 'play' || at[side].state === 'done' || whole - spent < TOO_LATE_MS) { io.onOut(side); return; }
      if (held) again[side] = retry; else retry();
    },
    pad: (button) => io.onPad(side, button),
    // (the first is the left one's, the second the right one's)
    getGamepads: () => [navigator.getGamepads().filter((pad) => pad?.connected)[side === 'left' ? 0 : 1] ?? null],
    seat: (sound) => sound.seatAt(io.desk, io.pan * (side === 'left' ? -1 : 1)),
  });

  return {
    half: { left: half('left'), right: half('right') },
    get held() { return held; },
    begin() { stage = 'play'; last = now(); },
    hold, go,
    finished(side, outcome) {
      const mine = at[side];
      if (stage === 'before') return;
      const { count, row } = playedIn(io.rule, io.pace[side], io.marks[side], mine.run, outcome);
      mine.count += count;
      mine.row = Math.max(mine.row, row);
      if (mine.state !== 'done') mine.state = 'out';
      settle();
    },
    played(side) {
      const { base, points, count, row } = at[side];
      return { points: base + points, count, row, lilies: Math.max(io.live[side].lilies, 1), plain: liliesFor(io.rule.marks[io.pace[side]], base + points) };
    },
    drop() { stage = 'over'; },
  };
}

/** The keys that steer each half on one keyboard. */
const LEFT = /^(Key[QWEASD]|Space)$/;
const RIGHT = /^(Arrow(Up|Down|Left|Right)|Enter|NumpadEnter|ShiftRight)$/;
