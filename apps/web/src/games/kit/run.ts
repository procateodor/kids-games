import { useEffect, useRef, useState, useSyncExternalStore, type RefObject } from 'react';
import { useSettings } from '@/platform/settings/settingsStore';
import { turnWatch, useDuel, useHalf } from './duel';
import { endlessRun } from './help';
import { stage } from './stage';
import type { CalloutTone } from './Overlays';
import type { GameSound } from './sound';
import type { ShellStrings } from './strings';
import type { GameOutcome } from './types';

/*
 * How a game runs, the same for every game (D-143; taken out of Snake as it was): the loop (fixed simulation steps,
 * drawn at the display's rate), the 3-2-1 before every start and resume, the pause on leaving the window, the board's
 * canvas kept to its box and to the theme, the sound with the app's mute, and the two ways a game speaks (a callout
 * over the board, a line for screen readers). Each is a small hook with plain inputs; the game keeps its own state.
 */

/** A frame never simulates more than this much time, so a tab that was away does not fast-forward. */
export const MAX_FRAME_MS = 250;
/** At most this many steps in one frame: a slow device falls behind rather than freezing. */
export const MAX_STEPS_PER_FRAME = 4;
/** How long each of 3, 2, 1 shows, and how long the last word („Hai!”) does. */
export const COUNT_MS = 600;
export const GO_MS = 350;
/** Where the countdown starts: 3 before a first go and after a pause, 1 when trying again (the board is known and the hands are on it: a second less to wait). */
export const COUNT_FROM = { start: 3, again: 1 } as const;
/** The pause between the end of a run and its result panel: long enough for the board's own win (D-210) or crash to be seen. */
export const RESULT_DELAY_MS = { won: 2000, feasted: 1200, lost: 1100 } as const;
/** A press this soon after the end was still meant for the play, and does not call the result. */
const LOOK_MS = 700;
/** The results still to come, and whether the game is just being left: a run kept on the way out has nobody to show its result to. */
const awaited = new Set<() => void>();
let leaving = false;

/**
 * Brings the result after the run's last picture: a win has two seconds of its own feast (D-228: it had one, and a
 * child had just begun to laugh at it when the veil came), a loss one. Whoever will not wait presses anywhere: a win's
 * result comes at once. `feasted`: the game has shown its feast before it told of the end. `wait`: the last picture
 * begins only so much later. Returns what brings it now. A child who leaves takes the result along (`useGameLoop`).
 */
export function resultAfter(won: boolean, show: () => void, feasted = false, wait = 0): { now(): void; drop(): void } {
  if (leaving) return { now() {}, drop() {} };
  const from = performance.now() + wait;
  const drop = () => {
    awaited.delete(drop);
    window.clearTimeout(timer);
    window.removeEventListener('pointerdown', press, true);
    window.removeEventListener('keydown', press, true);
  };
  const now = () => { drop(); show(); };
  const press = (e: Event) => {
    if ((e as KeyboardEvent).repeat || performance.now() - from < LOOK_MS) return;
    // (a key of the bar, leaving or the sound, does what it says)
    if (e.type === 'keydown' ? (e as KeyboardEvent).key !== ' ' && (e as KeyboardEvent).key !== 'Enter' : e.target instanceof Element && e.target.closest('button')) return;
    now();
  };
  const timer = window.setTimeout(now, wait + (won ? (feasted ? RESULT_DELAY_MS.feasted : RESULT_DELAY_MS.won) : RESULT_DELAY_MS.lost));
  awaited.add(drop);
  if (won) { window.addEventListener('pointerdown', press, true); window.addEventListener('keydown', press, true); }
  return { now, drop };
}

/** The loop's clock for one run: time owed to the simulation, the last frame's time (0 = not running), and how far between two steps the frame is. */
export interface LoopClock { acc: number; last: number; alpha: number; /** The run has passed the record, and it was told (`recordFalls`). */ told?: boolean; /** The record came close, and it was told (`recordNears`). */ close?: boolean; /** Its result has been reported: a run the child left goes on standing as `playing` until its page has gone. */ done?: boolean }
export const newClock = (): LoopClock => ({ acc: 0, last: 0, alpha: 1 });

/**
 * Whether an endless run has just passed the record: true once in a run, at that very step, so a game tells it as it
 * falls and not only on the result (D-212). A first run has no record to beat.
 */
export function recordFalls(run: LoopClock & { s: { status: string; score?: number } }, mode: string, best = 0): boolean {
  if (run.told || mode !== 'endless' || best <= 0 || run.s.status !== 'playing' || !((run.s.score ?? 0) > best)) return false;
  return (run.told = true);
}

/** The record is „close” from this share of it on: at a child's pace some two to thirty seconds of play before it falls, by the game. */
export const RECORD_NEAR = 0.9;
/** A record under this falls a second after it is „close”, or together with it: there is nothing to tell before it. */
const RECORD_LEAST = 200;

/**
 * Whether an endless run has just come close to the record: true once in a run, and only on the way up to it, never
 * once it has fallen (one jump may go past both). It is said while the child plays and there is something to do about
 * it; the result says nothing of how close a run came.
 */
export function recordNears(run: LoopClock & { s: { status: string; score?: number } }, mode: string, best = 0): boolean {
  if (run.close || run.told || mode !== 'endless' || best < RECORD_LEAST || run.s.status !== 'playing') return false;
  const score = run.s.score ?? 0;
  if (score < best * RECORD_NEAR || score > best) return false;
  return (run.close = true);
}

/**
 * The record told after a step, the same way in every endless game: a word and the friend's hop as it comes close, then
 * as it falls the gold pill, the hop, and `falls` for the tune and the picture's sparks.
 */
export function tellRecord(run: LoopClock & { s: { status: string; score?: number } }, mode: string, best: number | undefined, t: Pick<ShellStrings, 'newBest' | 'nearBest'>, io: {
  shout(text: string, tone: CalloutTone, hold?: boolean): void; say(text: string, force?: boolean): void; cheer(): void; falls(): void;
}): void {
  const near = recordNears(run, mode, best);
  if (!near && !recordFalls(run, mode, best)) return;
  if (!near) io.falls();
  const words = near ? t.nearBest : t.newBest;
  io.shout(words, near ? 'info' : 'gold', true);
  io.say(words, true);
  io.cheer();
}

export interface GameLoop {
  /** The current run's clock; null before a run exists (nothing steps, nothing is drawn). */
  clock(): (LoopClock & { s?: { status: string; score?: number; cfg?: { mode?: string } } }) | null;
  /** Whether the simulation advances: the phase is `playing` and the run is not over. */
  running(): boolean;
  /** The fixed step in ms, read before every step (a game may speed up as it goes). */
  stepMs(): number;
  /** One step of the simulation. */
  step(now: number): void;
  /** The run ended during this frame's steps, before the frame is drawn, or the child left it (`endlessRun.keep`). Called again for the same run, it does nothing. */
  ended(): void;
  /** What the run would report if it ended now: reading it ends nothing. */
  outcome(): GameOutcome;
  /** After a running frame's steps, `steps` of them taken (0 when none was due): the place to refresh the bar. Not on the frame the run ends in: that is `ended`'s. */
  after?(now: number, steps: number): void;
  /** Every frame, running or not: `alpha` is how far the frame is between the last step and the next (1 when stopped). */
  draw(alpha: number, now: number): void;
  /**
   * A panel lies over the board (the start panel, the pause menu, the result: D-204). The board behind it then stands still (D-156, D-157):
   * it is drawn a few times a second, for a change of size or of theme, and always as it was at the moment the panel
   * came up. The panel blurs what is under it, and a picture that changes every frame makes the browser blur the whole
   * board again every frame; one that changes a few times a second would be seen to stutter through the blur.
   */
  covered?(): boolean;
}

/** A pace slower than this (ms a frame: under 45 a second) from the first frames on is put to the governor's trial. */
const SLOW_PACE_MS = 22;

/** Of the frames drawn while a panel covers the board, one in this many. */
const COVERED_EVERY = 6;

/**
 * Watches how evenly frames come while a game runs and says when the board should be drawn with fewer pixels (D-156).
 * It first learns the screen's own interval (60, 90 or 120 frames a second) from the quickest of its first frames;
 * then, two seconds at a time, it counts the frames that came late (more than one and a half intervals after the one
 * before). Two such stretches in a row with more than a seventh of their frames late, and the board's pixel ratio
 * comes down by a quarter (never under half of the screen's own). It never goes back up within a visit: a device
 * that could not keep up will not keep up a minute later. `frame` returns the new share, or null for no change.
 *
 * A device that is slow from the first frame has no quick frames to be measured against: its own slow pace would be
 * taken for the screen's (D-158). So a pace under 45 frames a second at the start is put to a trial: fewer pixels for
 * forty frames. If the frames then come a tenth quicker, drawing was the cost and the fewer pixels stay (and the trial
 * is made once more if the pace is still slow); if not, something else sets the pace (a phone saving its battery shows
 * 30 frames a second whatever is drawn) and the pixels are given back for good.
 */
export function createGovernor(): { frame(gapMs: number): number | null } {
  let warm: number[] = [];
  let warmed = 0;
  let prev = 0;
  let trial: { pace: number; share: number } | null = null;
  let tried = false;
  let base = 0;
  let frames = 0;
  let spent = 0;
  let late = 0;
  let strikes = 0;
  let share = 1;
  return {
    frame(gap) {
      // a pause, a tab left and come back to, a frame's time that makes no sense. (A long frame after a slow one is no
      // pause but a device at its slowest, the one that needs this most: its frames were all passed over.)
      const slow = prev > SLOW_PACE_MS * 2;
      prev = gap;
      if (!(gap > 0) || gap > (slow ? 600 : 120)) return null;
      if (!base) {
        warm.push(gap);
        warmed += gap;
        // forty frames, or two seconds of them where they are few
        if (warm.length < 40 && (warmed < 2000 || warm.length < 12)) return null;
        base = warm.toSorted((a, b) => a - b)[Math.floor(warm.length / 5)]!;
        warm = [];
        warmed = 0;
        if (trial) {
          const helped = base < trial.pace * 0.9;
          const before = trial.share;
          trial = null;
          if (!helped) { tried = true; share = before; return share; }
        }
        if (!tried && base > SLOW_PACE_MS && share > 0.5) {
          trial = { pace: base, share };
          share = Math.max(0.5, share * 0.7);
          base = 0;
          return share;
        }
        return null;
      }
      frames++;
      spent += gap;
      if (gap > base * 1.6) late++;
      if (spent < 2000) return null;
      const bad = late / frames > 1 / 7;
      frames = 0;
      spent = 0;
      late = 0;
      strikes = bad ? strikes + 1 : 0;
      if (strikes < 2 || share <= 0.5) return null;
      strikes = 0;
      share = Math.max(0.5, share * 0.75);
      return share;
    },
  };
}

/**
 * A frame's time may sit this far from a whole number of the screen's intervals and still count as one: 3 ms, or three
 * tenths of the interval where that is less (a 120 Hz screen). Safari's times on a 60 Hz pace were measured from 15 to
 * 19 ms.
 */
const fit = (period: number): number => Math.min(3, period * 0.3);
/** After this many frames in a row that fit no whole number of intervals, the screen's interval is learned again. */
const RELEARN_AFTER = 30;

/**
 * A steady clock for the frames (D-158). The browser tells each frame its time, and Safari and Firefox tell it in whole
 * milliseconds: a screen that shows a frame every 16.67 ms is reported as 16, 17, 17, 16… The games move by the time
 * passed, so in those browsers everything on the board went 4 % too far on one frame and 2 % short on the next, a
 * shimmer of about a pixel on anything that scrolls (measured in WebKit: the road's step from one frame to the next
 * changed by 0.9 px on average and 3.5 px at worst, against 0.07 px in Chrome, whose clock is finer).
 *
 * The screen itself is regular, so the clock learns its interval (the quickest of the first frames, then a running
 * average, which is exact over many frames because the rounding does not add up) and counts each frame as a whole
 * number of intervals: one, or two or three when frames were dropped. It is pulled gently towards the browser's own
 * time so the two never part, and falls back to the browser's time for a frame that fits no whole number (and learns
 * again when that goes on: the screen changed its rate). `tick` takes the browser's time and returns the steady one.
 */
export function createFrameClock(): { tick(now: number): number; period(): number } {
  let warm: number[] = [];
  let last = 0;
  let steady = 0;
  let period = 0;
  let sum = 0;
  let count = 0;
  let odd = 0;
  return {
    tick(now) {
      const gap = now - last;
      const first = !last;
      last = now;
      // the first frame, a pause, a tab left and come back to
      if (first || !(gap > 0) || gap > 120) { steady = Math.max(steady, now); return steady; }
      if (!period) {
        warm.push(gap);
        steady = Math.max(steady, now);
        if (warm.length >= 12) {
          const quick = warm.toSorted((a, b) => a - b)[2]!;
          const ones = warm.filter((g) => Math.abs(g - quick) <= fit(quick));
          sum = ones.reduce((a, b) => a + b, 0);
          count = ones.length;
          period = sum / count;
          warm = [];
          odd = 0;
        }
        return steady;
      }
      const n = Math.max(1, Math.round(gap / period));
      if (n > 4 || Math.abs(gap - n * period) > fit(period)) {
        steady += gap;
        if (++odd >= RELEARN_AFTER) period = 0;
      } else {
        odd = 0;
        sum = sum * 0.99 + gap;
        count = count * 0.99 + n;
        period = sum / count;
        steady += n * period;
      }
      const off = now - steady;
      steady = Math.abs(off) > 6 ? now : steady + off * 0.04;
      return steady;
    },
    /** The screen's interval as learned, in ms; 0 while it is not known. */
    period: () => period,
  };
}

/**
 * The picture's age (D-162). A frame draws the game a part of a step back from its newest step: as far back as the
 * time owed to the simulation falls short of the next step. Where the screen and the simulation keep the same pace (a
 * 60 Hz screen, 60 steps a second) that shortfall is the same on every frame, whatever it happened to be when the run
 * began; and a run began with nothing owed, so every frame showed the step before the newest. A press was then seen a
 * whole step late (measured in Norișor: 24 ms from the key to the frame that shows it, where 8 ms is the wait for the
 * next frame alone). Until D-158 the browser's uneven times moved that shortfall about; the steady clock held it still,
 * at its worst.
 *
 * So the time owed is kept just under a whole step once a frame's steps are taken, and the picture is the newest step
 * but for a millisecond: a run starts there (`leadIn`), and a nudge of at most a hundredth of a step a frame holds it
 * there (`inStep`) as the screen's pace drifts (59.94 Hz against 60). On a 120 Hz screen, where every other frame
 * falls between two steps, those frames show half a step back and the others the newest. Both do nothing where the
 * screen and the step are in no simple ratio (a 75 Hz screen; Snake, whose step is its own).
 */
function paceOf(step: number, period: number): number {
  if (!(step > 0) || !(period > 0)) return 0;
  const lo = Math.min(step, period);
  const hi = Math.max(step, period);
  const k = Math.round(hi / lo);
  return k <= 4 && Math.abs(hi - k * lo) <= lo * 0.01 ? lo : 0;
}
/** How far under a whole interval the time owed is kept, so a frame a little early does not tip over it. */
const slack = (lo: number): number => Math.max(0.5, lo * 0.06);
/** The time owed (ms) that a run starts or resumes with, or 0 where the screen's pace is not known or not the step's. */
export function leadIn(step: number, period: number): number {
  const lo = paceOf(step, period);
  return lo ? step - slack(lo) : 0;
}
/** The nudge (ms) for the time owed after a frame's steps: towards just under a whole interval, a hundredth of a step at most. */
export function inStep(acc: number, step: number, period: number): number {
  const lo = paceOf(step, period);
  if (!lo) return 0;
  const want = lo - slack(lo) - (acc % lo);
  const most = step * 0.01;
  return Math.max(-most, Math.min(most, want));
}

/*
 * A device that cannot keep up gives way in two steps, and never back within a visit (one shared rule for every game).
 * First the bar rests: the friend in it breathes and blinks by script, some fifteen parts written, laid out and painted
 * again every frame, which on a slow tablet takes about as long as the whole board does; he then stands still, and the
 * goal's bar moves without its spring. Only if frames still come late is the board drawn with fewer pixels. Both are
 * remembered until the page is loaded again, so the next level does not start slow to find it out anew.
 */
let restful = false;
const restHeard = new Set<() => void>();
const hearRest = (cb: () => void) => { restHeard.add(cb); return () => { restHeard.delete(cb); }; };
const restNow = () => restful;
/** True once frames have been coming late: what only decorates the bar stands still. */
export const useRestful = (): boolean => useSyncExternalStore(hearRest, restNow, restNow);

/** How long the bar's readings stand before they are read again (ms): sixteen times a second, five where frames come late (each time is a render of the whole bar). */
export const hudEvery = (): number => (restful ? 200 : 60);

/** Each game's governor and the share of the pixels it has come to. */
const governed = new Map<string, { governor: ReturnType<typeof createGovernor>; share: number }>();

/** A running frame's time told to the game's governor; the new share of the pixels, or null for no change. */
export function giveWay(game: string, gapMs: number): number | null {
  const g = governedOf(game);
  const next = g.governor.frame(gapMs);
  if (next === null) return null;
  if (!restful) {
    // (measured afresh from here: the pixels are touched only if this was not enough)
    restful = true;
    g.governor = createGovernor();
    for (const cb of [...restHeard]) cb();
    return null;
  }
  return (g.share = next);
}
function governedOf(game: string) {
  let g = governed.get(game);
  if (!g) governed.set(game, g = { governor: createGovernor(), share: 1 });
  return g;
}
/** The share of the screen's pixels a game's board starts at: 1, or what it came down to earlier in this visit. */
export const pixelShare = (game: string): number => governedOf(game).share;
/** Test hook: a page just loaded. */
export function resetGivingWay(): void { restful = false; governed.clear(); }

/** The mounted boards: each is told the share of the pixels it is to be drawn at. (One game is on the screen at a time, and where two children play at once, the same one twice.) */
const boards = new Map<(share: number) => void, string>();
function frameGap(gapMs: number): void {
  const [game] = boards.values();
  const next = game === undefined ? null : giveWay(game, gapMs);
  if (next !== null) for (const board of boards.keys()) board(next);
}

/**
 * Where a game's vehicle was at the step before: its place and its turn. A game's loop keeps it (`keepPose`, just
 * before each step), and the picture draws the vehicle between it and where it is now (`mix`, by the loop's `alpha`).
 * Before D-156 the pictures drew a part of a step back along the speed the vehicle has *now*, which is the same thing
 * only while the speed does not change: a bump, a bounce, a puff or a thruster changes it within one step, and the
 * vehicle then jumped by a few pixels from one frame to the next, most of all on a 120 Hz screen, where every other
 * frame falls between two steps.
 */
export interface Pose { x: number; y: number; a: number }
export const keepPose = (p: Pose, x: number, y: number, a = 0): void => { p.x = x; p.y = y; p.a = a; };
export const mix = (from: number, to: number, share: number): number => from + (to - from) * share;

/**
 * The loop: every animation frame adds the time passed (capped) to the clock, takes the fixed steps that are due (a few
 * at most), and draws. The callbacks are read fresh each frame, so they may close over the latest props and state; the
 * loop itself lives for the component's lifetime.
 */
export function useGameLoop(loop: GameLoop) {
  const latest = useRef(loop);
  latest.current = loop;
  const half = useHalf();
  useEffect(() => {
    let raf = 0;
    let count = 0;
    // the moment a panel came up over the board: the board is drawn as of then while the panel is there
    let held = 0;
    const steady = createFrameClock();
    const frame = (stamp: number) => {
      raf = requestAnimationFrame(frame);
      // every time below is the steady clock's, never the browser's own (whole milliseconds in Safari, D-158)
      const now = steady.tick(stamp);
      const l = latest.current;
      const c = l.clock();
      if (!c) return;
      if (!stage.hold && l.running()) {
        // (of two halves one says how the frames come: they are the same frames)
        if (c.last && half?.side !== 'right') frameGap(now - c.last);
        const dt = c.last ? Math.min(MAX_FRAME_MS, now - c.last) : 0;
        // a run that starts or resumes shows its newest step from the first frame on (D-162)
        if (!c.last) c.acc = Math.max(c.acc, leadIn(l.stepMs(), steady.period()));
        c.last = now;
        c.acc += dt;
        let steps = 0;
        // the phase cannot change inside a frame, so `running` here asks only whether the run has ended
        while (c.acc >= l.stepMs() && l.running() && steps < MAX_STEPS_PER_FRAME) {
          c.acc -= l.stepMs();
          l.step(now);
          if (c.s) (half ?? turnWatch).step?.(c.s);
          if (c.s) stage.stepped?.(c.s, l.stepMs());
          steps++;
        }
        // what a frame could not take is let go: a slow device gets a slower game, and after a hitch the game goes on at
        // its own pace. (Kept, it was run through at four steps a frame as soon as frames came quicker: a game at four
        // times its speed, and a player thrown into what came during the hitch.)
        const step = l.stepMs();
        if (c.acc >= step) c.acc = step - slack(step);
        const over = !l.running();
        if (over) { c.acc = 0; l.ended(); }
        else c.acc += inStep(c.acc, l.stepMs(), steady.period());
        c.alpha = over ? 1 : c.acc / l.stepMs();
        half?.frame(c.alpha);
        // (on the last frame `ended` has settled the bar: read once more it would have the combo and the powers back for good)
        if (!over) l.after?.(now, steps);
      } else {
        c.last = 0;
        if (l.covered?.()) {
          // behind a panel the board stands still, and is drawn a few times a second, not every frame; but at once as the
          // panel comes: the board of the next level was blank under its start panel until the sixth frame
          if (!held) count = 0;
          held ||= now;
          if (count++ % COVERED_EVERY) return;
          l.draw(c.alpha, held);
          return;
        }
      }
      held = 0;
      l.draw(c.alpha, now);
    };
    raf = requestAnimationFrame(frame);
    const now = { state: () => latest.current.clock()?.s ?? null, live: () => latest.current.running() };
    stage.run = now;
    const score = () => {
      const c = latest.current.clock();
      const s = c?.s;
      return s?.cfg?.mode === 'endless' && s.status === 'playing' && !c?.done ? s.score ?? 0 : 0;
    };
    const keep = () => { if (score() > 0) latest.current.ended(); };
    Object.assign(endlessRun, { keep, score, outcome: () => (score() > 0 ? latest.current.outcome() : null) });
    return () => {
      cancelAnimationFrame(raf);
      if (stage.run === now) stage.run = null;
      // (the browser's or the phone's own way back asks nobody)
      leaving = true;
      try { keep(); } finally { leaving = false; }
      awaited.forEach((drop) => drop());
      if (endlessRun.keep === keep) Object.assign(endlessRun, { keep: () => {}, score: () => 0, outcome: () => null });
    };
    // (a round's half is the same from its first frame to its last)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}

/**
 * 3, 2, 1, go: while `active`, counts `count` down from 3 with a blip each, says `go` at 0 (a higher blip, and
 * `onGo` for the screen reader's line), then calls `onDone`, which starts the play.
 */
export function useCountdown({ active, count, setCount, sound, go, onGo, onDone }: {
  active: boolean; count: number; setCount(n: number): void; sound: GameSound; go: string; onGo(word: string): void; onDone(): void;
}) {
  const latest = useRef({ setCount, onGo, onDone });
  latest.current = { setCount, onGo, onDone };
  const counting = useRef(false);
  useEffect(() => {
    if (!active) { counting.current = false; return; }
    if (!counting.current) {
      counting.current = true;
      if (count > 0) sound.count(false); else { sound.count(true); latest.current.onGo(go); }
    }
    const id = window.setTimeout(() => {
      const l = latest.current;
      if (count > 1) { l.setCount(count - 1); sound.count(false); }
      else if (count === 1) { l.setCount(0); sound.count(true); l.onGo(go); }
      else l.onDone();
    }, count === 0 ? GO_MS : COUNT_MS);
    return () => window.clearTimeout(id);
  }, [active, count, sound, go]);
}

/**
 * Leaving the window or the tab pauses. So does turning the phone: the board is laid out anew and the keys go to other
 * places while the hands change their hold, and the run went on meanwhile. `turn` is false for a game where nothing moves
 * until the player does. `pause` is read fresh, so it may close over the latest state.
 */
export function usePauseOnLeave(pause: () => void, turn = true) {
  const latest = useRef({ pause, turn });
  latest.current = { pause, turn };
  const duel = useDuel();
  useEffect(() => { (duel?.half ?? duel)?.hold?.(() => latest.current.pause()); }, [duel]);
  useEffect(() => {
    const away = () => latest.current.pause();
    const vis = () => { if (document.visibilityState === 'hidden') away(); };
    const turned = () => { if (latest.current.turn) away(); };
    const held = window.matchMedia?.('(orientation: landscape)');
    window.addEventListener('blur', away);
    document.addEventListener('visibilitychange', vis);
    held?.addEventListener?.('change', turned);
    return () => { window.removeEventListener('blur', away); document.removeEventListener('visibilitychange', vis); held?.removeEventListener?.('change', turned); };
  }, []);
}

/** A key press that belongs to a field being typed in, not to the game. */
export const isTyping = (e: KeyboardEvent): boolean => {
  const target = e.target as HTMLElement | null;
  return !!target && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName));
};
/** Escape and P pause and resume from anywhere; Space too, except on a focused key (where Space presses the key). A held key is one press. */
export const isPauseKey = (e: KeyboardEvent): boolean =>
  !e.repeat && (e.key === 'Escape' || e.key === 'p' || e.key === 'P' || (e.key === ' ' && (e.target as HTMLElement | null)?.tagName !== 'BUTTON'));

/**
 * Gives the keyboard's focus to the board's box when a panel closes, in a game whose own key is Space (D-210): on a
 * focused pause key the first Space of a new try stopped the game instead of playing. The box and not the picture: a
 * screen reader would read the picture's words again each time they change.
 */
export const focusBoard = (box: HTMLElement | null): void => {
  if (!box) return;
  box.tabIndex = -1;
  box.style.outline = 'none';
  box.focus({ preventScroll: true });
};

/** What a mounted board answers to: its box changed size, the theme changed, it is going away. */
/**
 * How far the screen goes past the board's box on each side, in CSS pixels (D-177): a game drawn full screen lays its
 * play out in the box as before (the same size, the same ratio, the same touches) and draws its world on into this
 * margin, under the bar and the keys, where nothing can be played.
 */
export interface Bleed { top: number; right: number; bottom: number; left: number }

export const NO_BLEED: Bleed = { top: 0, right: 0, bottom: 0, left: 0 };

export interface Board {
  /** `bleed`: given when the canvas covers the whole screen (`GameStage`'s `bleed`); a board that ignores it is drawn in its box. */
  resize(width: number, height: number, dpr: number, bleed?: Bleed): void;
  /** Read the colours (and the font) again. */
  retheme(): void;
  dispose?(): void;
}

/** After the app is seen again, when a board paints its pictures anew. */
export const BACK_MS = 300;
/**
 * An iPhone may take the memory of the pictures while the app is away: Safari then gives every canvas back empty and says
 * nothing, and what is painted once and kept (a scenery, a small picture on a card) stayed blank from then on. Seen again,
 * it is painted anew, once the browser has had a moment to find that it is gone. Returns what stops listening.
 */
export function onBack(again: () => void): () => void {
  let back = 0;
  const seen = () => { window.clearTimeout(back); if (!document.hidden) back = window.setTimeout(again, BACK_MS); };
  document.addEventListener('visibilitychange', seen);
  return () => { window.clearTimeout(back); document.removeEventListener('visibilitychange', seen); };
}
/** The same for a component that paints a canvas in an effect: it is drawn again, and the count is one for the effect to go by. */
export function useBack(): number {
  const [times, setTimes] = useState(0);
  useEffect(() => onBack(() => setTimes((n) => n + 1)), []);
  return times;
}

/**
 * The board's canvas kept to its box and to the theme. `mount` builds the game's renderer on the canvas once (null when
 * it cannot, as where there is no 2D canvas: the board stays blank and the rest of the game still works); from then on
 * the board is resized with its container, and re-themed when the brand or light and dark change while playing.
 */
export function useBoard(wrap: RefObject<HTMLElement | null>, canvas: RefObject<HTMLCanvasElement | null>, mount: (canvas: HTMLCanvasElement, el: HTMLElement) => Board | null) {
  const make = useRef(mount);
  make.current = mount;
  useEffect(() => {
    const el = wrap.current;
    const cv = canvas.current;
    if (!el || !cv) return;
    const board = make.current(cv, el);
    if (!board) return;
    // the share of the screen's pixel ratio the board is drawn at: 1, less where frames have been coming late (D-156)
    const game = el.closest<HTMLElement>('[data-game]')?.dataset.game ?? '';
    let share = pixelShare(game);
    // the canvas may cover more than the box (a game drawn full screen, D-177): how far past it on each side
    const bleed = (): Bleed => {
      const b = el.getBoundingClientRect();
      const c = cv.getBoundingClientRect();
      const edge = (n: number) => Math.max(0, Math.round(n));
      return { top: edge(b.top - c.top), right: edge(c.right - b.right), bottom: edge(c.bottom - b.bottom), left: edge(b.left - c.left) };
    };
    const size = () => board.resize(el.clientWidth, el.clientHeight, (window.devicePixelRatio || 1) * share, bleed());
    const heard = (next: number) => { share = next; size(); };
    boards.set(heard, game);
    size();
    const ro = new ResizeObserver(size);
    ro.observe(el);
    // the box can move without changing size (the bar grows a line): the canvas's own size is watched too
    if (cv !== el) ro.observe(cv);
    // the theme (brand, light or dark) can change while playing: read the colours again
    const mo = new MutationObserver(() => board.retheme());
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'data-brand', 'data-theme'] });
    mo.observe(document.body, { attributes: true, attributeFilter: ['class', 'data-brand'] });
    const forget = onBack(() => board.retheme());
    return () => { forget(); ro.disconnect(); mo.disconnect(); boards.delete(heard); board.dispose?.(); };
    // once: the refs are stable and `mount` is read through a ref
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}

/**
 * The game's sound, tied to the app's mute and effects volume (read fresh for every blip), and the bar's sound key:
 * turning the sound on plays a click, so the change is heard.
 */
export function useGameSound<S extends GameSound>(create: (level: () => number) => S): { sound: S; muted: boolean; toggleSound(): void } {
  const muted = useSettings((s) => s.muted);
  const sfxVolume = useSettings((s) => s.sfxVolume);
  const setSetting = useSettings((s) => s.set);
  const volume = useRef(0);
  volume.current = muted ? 0 : sfxVolume;
  const half = useHalf();
  const [sound] = useState(() => { const made = create(() => volume.current); return half ? half.seat(made) : made; });
  useEffect(() => () => sound.dispose(), [sound]);
  const toggleSound = () => {
    setSetting('muted', !muted);
    sound.unlock();
    if (muted) window.setTimeout(() => sound.click(), 30);
  };
  return { sound, muted, toggleSound };
}

/** The line read out by screen readers (a polite live region): at most one every 3.5 s, unless `force`d. */
export function useAnnouncer(): { said: string; say(text: string, force?: boolean): void } {
  const [said, setSaid] = useState('');
  const last = useRef(0);
  const say = (text: string, force = false) => {
    const now = performance.now();
    if (!force && now - last.current < 3500) return;
    last.current = now;
    // (the same words again are news too: a region that does not change is not read)
    setSaid((was) => (was === text ? `${text}\u00a0` : text));
  };
  return { said, say };
}

export interface CalloutState { text: string; tone: CalloutTone; id: number }

const CALLOUT_MS = 1300;

/**
 * A short message over the board that goes away by itself after 1.3 s (see `Callout`). The newest replaces the one
 * before, but a message told to `hold` (a record) keeps its time: only a warning may take its place.
 */
export function useCallout(): { callout: CalloutState | null; shout(text: string, tone: CalloutTone, hold?: boolean): void; calm(): void; clear(): void } {
  const [callout, setCallout] = useState<CalloutState | null>(null);
  const id = useRef(0);
  const held = useRef(0);
  useEffect(() => {
    if (!callout) return;
    const timer = window.setTimeout(() => setCallout(null), CALLOUT_MS);
    return () => window.clearTimeout(timer);
  }, [callout]);
  return {
    callout,
    shout: (text, tone, hold = false) => {
      const now = performance.now();
      if (now < held.current && tone !== 'danger' && !hold) return;
      held.current = hold ? now + CALLOUT_MS : 0;
      setCallout({ text, tone, id: ++id.current });
    },
    /** The run is won: a warning still up has nothing left to warn of („Coboară!” stood in red over the feast). */
    calm: () => { setCallout((c) => (c?.tone === 'danger' ? null : c)); },
    clear: () => { held.current = 0; setCallout(null); },
  };
}
