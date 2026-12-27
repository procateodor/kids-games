import { useEffect, useRef, useState, type PointerEvent, type RefObject } from 'react';
import { useSettings } from '@/platform/settings/settingsStore';
import { useReducedMotionSetting } from '@/platform/settings/useReducedMotionSetting';
import { boostOffers, type BoostOffer } from './BoostShop';
import { readPad, usePad, type Pad, type PadButton } from './gamepad';
import type { CalloutTone } from './Overlays';
import { useHalf } from './duel';
import { chances } from './help';
import { headingFont } from './palette';
import { hashString } from './rng';
import {
  COUNT_FROM, focusBoard, isTyping, newClock, resultAfter, tellRecord, useAnnouncer, useBoard, useCallout, hudEvery, useCountdown, useGameLoop, usePauseOnLeave,
  type Bleed, type CalloutState, type LoopClock,
} from './run';
import type { GameSound } from './sound';
import { stage } from './stage';
import type { ShellStrings } from './strings';
import { DEFAULT_DIFFICULTY, pickBoosts, type BoostKind, type GameOutcome, type GameProps, type Phase } from './types';
import { useCoarsePointer } from './useCoarsePointer';

/*
 * A game's session (D-183): everything between the start panel and the result that the first ten games each wrote out
 * in their own play component, and wrote the same way. The phases (the start panel, 3-2-1, playing, paused, over), a
 * new run per attempt, the loop's fixed steps, the bar refreshed a few times a second, the board's description, the
 * result reported once, the pause on leaving the window, the keys that pause, the boosts an endless run starts with,
 * the hearts an adventure retry needs, and a gamepad where one is plugged in. A game hands over its engine (`create`,
 * `tick`, `outcome`), how its state reads (`readHud`, `describe`) and how it is drawn, and keeps what is its own: its
 * input, its picture, its words and its sounds. The games before D-183 keep their own code, which does the same.
 */

export type RunStatus = 'playing' | 'won' | 'lost';
/** What a session needs of a game's state: whether the run is still going, and its points where it has an endless mode. */
export interface Runnable { status: RunStatus; score?: number }

/** What a game may say or do from inside a session's callbacks. */
export interface SessionIO {
  /** A short message in the band under the bar (`Callout`). */
  shout(text: string, tone: CalloutTone): void;
  /** A line for screen readers; at most one every 3.5 s unless `force`d. */
  say(text: string, force?: boolean): void;
  /** The friend in the bar hops. */
  cheer(): void;
}

export interface SessionSpec<S extends Runnable, E, H> {
  /** What the play screen handed the game, as it came. */
  props: GameProps;
  t: ShellStrings;
  sound: GameSound;
  /** A run's state from its seed. A level's seed is its id's hash, the same on every try; an endless run's differs each time. */
  create(seed: number): S;
  /** The simulation's fixed step in ms (a number, or read from the state where the game changes pace). */
  stepMs: number | ((s: S) => number);
  /** One step; returns what happened. */
  tick(s: S): readonly E[];
  /** Before each step: the held keys and the gamepad put into the state, a pose kept for the picture. */
  before?(s: S, pad: Pad | null): void;
  /** The bot's move, before a step, when the dev tools ask for the autopilot. */
  bot?(s: S): void;
  /** The finished run's report. */
  outcome(s: S, bestScore: number): GameOutcome;
  /** The bar's readings, and whether two of them are the same (so the bar renders only when one changed). */
  emptyHud: H;
  readHud(s: S): H;
  sameHud(a: H, b: H): boolean;
  /** The bar once the run is over (a combo and the powers in use cleared). */
  settleHud?(h: H): H;
  /** The board in words, for a screen reader. */
  describe(s: S, paused: boolean): string;
  /** What there is to do now, for a game that speaks: told again after a pause, which stopped the voice in the middle (D-260). */
  ask?(s: S): string;
  /** Endless: the boosts the game offers and how a run takes them (D-174). */
  boosts?: { kinds: readonly BoostKind[]; apply(s: S, kinds: readonly BoostKind[]): void };
  /** A new run was made (the renderer takes its configuration). */
  onRun?(s: S): void;
  /** What the last step reported: the game's sounds, callouts and sparks. */
  onEvents?(events: readonly E[], s: S, now: number, io: SessionIO): void;
  /** Endless: the record has just been passed. The session tells it (its tune, the pill, the friend's cheer); the picture adds its sparks. */
  onRecord?(now: number): void;
  draw(s: S, alpha: number, now: number): void;
  /**
   * A key went down while the board is live (playing, or the countdown before it). Return true when the key was the
   * game's: the page then does not scroll and the key does not pause. A held key repeats: check `e.repeat`.
   */
  onKeyDown?(e: KeyboardEvent, s: S, phase: Phase): boolean;
  onKeyUp?(e: KeyboardEvent, s: S): void;
  /** A gamepad's key went down while the board is live (the directions too, once each time they are pushed). */
  onPad?(button: PadButton, s: S, phase: Phase): void;
  /** Nothing moves until the player does (a turn, a question, a thing to put away): no 3-2-1 before it, only the word. */
  unhurried?: boolean;
  /** The game shows its feast before it says `won` (the drops fly in, the friend dances): the result waits less after it. */
  feasted?: boolean;
  /** Space is the game's own key (a jump, a shot): only Escape and P pause. */
  spaceActs?: boolean;
  /** An adventure level differs on every try (a puzzle dealt anew) rather than being the same from its id. */
  freshLevels?: boolean;
}

/** A run: the game's state and the loop's clock. */
interface Run<S> extends LoopClock { s: S; done: boolean }

export interface Session<S, H> extends SessionIO {
  phase: Phase;
  /** The countdown's number (3, 2, 1, then 0 for „Hai!”). */
  count: number;
  hud: H;
  outcome: GameOutcome | null;
  boardLabel: string;
  said: string;
  callout: CalloutState | null;
  /** The friend in the bar: `cheers` rises with every `cheer()`, `won` once the level is won. */
  cheers: number;
  won: boolean;
  /** Reduced motion, from the app's setting and the system's. */
  still: boolean;
  /** A finger's screen (or a phone's or tablet's size): the game shows its on-screen keys. */
  coarse: boolean;
  canPause: boolean;
  /** Endless: the boosts on sale for the run from the start panel. */
  offers: BoostOffer[] | undefined;
  pauseKey: RefObject<HTMLButtonElement | null>;
  /** The run's state (null before the first run exists). */
  state(): S | null;
  /** Steps are being taken. */
  live(): boolean;
  /** The board takes input: playing, or the countdown before it (a player may line up before „Hai!”). */
  armed(): boolean;
  /** Whether a key is down now (`ArrowLeft`, `a`: letters in lower case). Cleared on pause and on leaving the window. */
  held(key: string): boolean;
  /** Reads the bar again now (after an input changed the state while no step is running). */
  refresh(): void;
  /** START on the start panel. */
  start(): void;
  pause(): void;
  resume(): void;
  /** A new attempt (from the pause menu or the result); in the adventure with no hearts left it asks for hearts instead. */
  restart(): void;
  /** The bar's key that leaves. */
  exit(): void;
  /** The result's CONTINUE. */
  next(): void;
}

/** The key as the held set knows it: letters in lower case, the rest as the browser names them. */
const keyName = (e: KeyboardEvent): string => (e.key.length === 1 ? e.key.toLowerCase() : e.key);
/** A key pressed on a focused button keeps its own meaning there (Enter and Space press the button). */
export const onButton = (e: KeyboardEvent): boolean => e.target instanceof HTMLElement && !!e.target.closest('button');

/** Reduced motion, from the app's setting and the system's: for a game's renderer, which is made before its session. */
export function useStill(): boolean {
  const pref = useSettings((s) => s.reducedMotion);
  return useReducedMotionSetting(pref);
}

export function useGameSession<S extends Runnable, E, H>(spec: SessionSpec<S, E, H>): Session<S, H> {
  const latest = useRef(spec);
  latest.current = spec;
  const { props, t, sound } = spec;
  const { mode, levelId, difficulty = DEFAULT_DIFFICULTY, seed } = props;

  const still = useStill();
  const coarse = useCoarsePointer();
  const half = useHalf();

  const [phase, setPhase] = useState<Phase>('intro');
  const [count, setCount] = useState(3);
  const [hud, setHud] = useState<H>(spec.emptyHud);
  const [outcome, setOutcome] = useState<GameOutcome | null>(null);
  const { callout, shout, calm, clear: clearCallout } = useCallout();
  const { said, say } = useAnnouncer();
  const [boardLabel, setBoardLabel] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [cheers, setCheers] = useState(0);
  const [won, setWon] = useState(false);

  const pauseKey = useRef<HTMLButtonElement>(null);
  const run = useRef<Run<S> | null>(null);
  const phaseRef = useRef<Phase>('intro');
  /** The countdown now is one after a pause. */
  const back = useRef(false);
  phaseRef.current = phase;
  // when the bar and the board's description were last refreshed (now and then, not every frame)
  const lastHud = useRef(0);
  const lastLabel = useRef(0);
  const boostCall = useRef('');
  const keysDown = useRef(new Set<string>());
  /** The result that is on its way, shown at once. */
  const result = useRef({ now: () => {}, drop: () => {} });

  /**
   * Whether a cheer only repeats the count the combo's pill has just gone to („21 la rând!” beside „Din prima x21”): the
   * pill stays, and jumps as it counts. A warning is never held back („3 moves left” beside „Chain ×3” is another thing).
   */
  const twice = (text: string, tone: CalloutTone): boolean => {
    const n = tone === 'super' && run.current ? (latest.current.readHud(run.current.s) as { combo?: number }).combo ?? 0 : 0;
    return n > 1 && text.startsWith(`${n} `);
  };
  const io: SessionIO = { shout: (text, tone) => { if (!twice(text, tone)) shout(text, tone); }, say, cheer: () => setCheers((n) => n + 1) };
  const ioRef = useRef(io);
  ioRef.current = io;

  /* ---------- a run ---------- */

  const newRun = (n: number) => {
    const l = latest.current;
    const p = l.props;
    const fixed = p.mode === 'adventure' && !l.freshLevels;
    const runSeed = p.seed ?? (fixed ? hashString(p.levelId ?? '') : (Date.now() ^ (n * 0x9e3779b9)) >>> 0);
    const s = l.create(runSeed);
    const help = p.mode === 'adventure' && l.boosts?.kinds.includes('chance') ? p.help ?? 0 : 0;
    if (help) l.boosts!.apply(s, chances(help));
    run.current = { s, ...newClock(), done: false };
    l.onRun?.(s);
    setHud(l.readHud(s));
    setBoardLabel(l.describe(s, false));
    setOutcome(null);
    setWon(false);
    clearCallout();
    boostCall.current = help ? l.t.easier.given(help) : '';
    keysDown.current.clear();
  };

  const finish = (r: Run<S>) => {
    if (r.done) return;
    r.done = true;
    const l = latest.current;
    const o = l.outcome(r.s, l.props.bestScore ?? 0);
    const h = l.readHud(r.s);
    setHud(l.settleHud ? l.settleHud(h) : h);
    if (r.s.status === 'won') { setWon(true); calm(); }
    l.props.onFinish(o);
    result.current.drop();
    result.current = resultAfter(r.s.status === 'won', () => {
      if (run.current !== r) return;
      setOutcome(o);
      setPhase('over');
    }, l.feasted);
  };
  useEffect(() => () => result.current.drop(), []);

  /* ---------- phases ---------- */

  const begin = (from: number = COUNT_FROM.start) => {
    sound.unlock();
    setCount(latest.current.unhurried ? 0 : from);
    setPhase('countdown');
  };
  const refresh = () => {
    const r = run.current;
    if (!r) return;
    const next = latest.current.readHud(r.s);
    setHud((h) => (latest.current.sameHud(h, next) ? h : next));
  };
  // endless: the run from the start panel takes the boosts bought for it (D-174), called out as it goes
  const kinds = spec.boosts?.kinds;
  const offers = mode === 'endless' && kinds?.length ? boostOffers(t, kinds) : undefined;
  const start = () => {
    const l = latest.current;
    const taken = l.props.mode === 'endless' && l.boosts ? pickBoosts(l.props.boosts, l.boosts.kinds) : [];
    if (taken.length && run.current && l.boosts) {
      l.boosts.apply(run.current.s, taken);
      setHud(l.readHud(run.current.s));
      boostCall.current = l.t.shop.boostsOn(taken.map((k) => l.t.boost[k].name));
    }
    begin();
  };
  /** Where the keyboard's focus goes when a panel closes: the pause key, or the board where Space is the game's own key. */
  const refocus = () => window.setTimeout(() => {
    if (latest.current.spaceActs) focusBoard(pauseKey.current?.closest('[data-game]')?.querySelector<HTMLElement>('[data-board-box]') ?? null);
    else pauseKey.current?.focus({ preventScroll: true });
  }, 0);
  const pause = () => {
    if (phaseRef.current !== 'playing' && phaseRef.current !== 'countdown') return;
    // (over, and its result a moment away: a pause panel came up only to be replaced; whoever will not wait has it now)
    if (run.current?.done) { result.current.now(); return; }
    setPhase('paused');
    keysDown.current.clear();
    if (run.current) setBoardLabel(latest.current.describe(run.current.s, true));
  };
  const resume = () => {
    if (phaseRef.current !== 'paused') return;
    back.current = true;
    begin();
    refocus();
  };
  const restart = () => {
    const p = latest.current.props;
    if (p.mode === 'adventure' && p.hearts === 0 && p.onOutOfHearts) { p.onOutOfHearts(); return; }
    setAttempt((a) => a + 1);
    back.current = false;
    begin(COUNT_FROM.again);
    refocus();
  };
  const exit = () => {
    setPhase((p) => (p === 'playing' || p === 'countdown' ? 'paused' : p));
    latest.current.props.onExit();
  };
  const next = () => {
    const p = latest.current.props;
    if (p.onNext) p.onNext(); else p.onExit();
  };

  // the listeners and effects below live longer than a render and call the latest of these
  const api = useRef({ newRun, pause, resume, finish, refresh });
  api.current = { newRun, pause, resume, finish, refresh };

  // a new run per attempt (and per level or difficulty); the first shows behind the start panel
  useEffect(() => { api.current.newRun(attempt); }, [attempt, mode, levelId, difficulty, seed]);

  /* ---------- the loop: fixed steps, drawn at the display's rate ---------- */

  useGameLoop({
    clock: () => run.current,
    running: () => phaseRef.current === 'playing' && run.current?.s.status === 'playing',
    covered: () => phaseRef.current === 'intro' || phaseRef.current === 'paused' || phaseRef.current === 'over',
    stepMs: () => {
      const l = latest.current;
      return typeof l.stepMs === 'function' ? l.stepMs(run.current!.s) : l.stepMs;
    },
    step: (now) => {
      const r = run.current!;
      const l = latest.current;
      l.before?.(r.s, readPad(half));
      if (l.props.autopilot) l.bot?.(r.s);
      const ev = l.tick(r.s);
      // (a game that counts its powers down in steps: the end of one is heard)
      const { power } = r.s as { power?: Record<string, number> };
      if (power) l.sound.powers(power);
      if (ev.length) { l.onEvents?.(ev, r.s, now, ioRef.current); stage.heard?.(ev, r.s); }
      tellRecord(r, l.props.mode, l.props.bestScore, l.t, { shout, say, cheer: ioRef.current.cheer, falls: () => { l.sound.record(); l.onRecord?.(now); } });
    },
    ended: () => api.current.finish(run.current!),
    outcome: () => latest.current.outcome(run.current!.s, latest.current.props.bestScore ?? 0),
    after: (now, steps) => {
      const r = run.current!;
      const l = latest.current;
      if (steps && now - lastHud.current > hudEvery()) {
        lastHud.current = now;
        api.current.refresh();
      }
      if (now - lastLabel.current > 1500) { lastLabel.current = now; setBoardLabel(l.describe(r.s, false)); }
    },
    draw: (alpha, now) => { latest.current.draw(run.current!.s, alpha, now); },
  });

  // 3, 2, 1, go
  useCountdown({
    active: phase === 'countdown', count, setCount, sound, go: t.go,
    onGo: (word) => { const ask = back.current && run.current && latest.current.ask?.(run.current.s); back.current = false; say(ask ? `${word} ${ask}` : word, true); },
    onDone: () => {
      if (run.current) run.current.last = 0;
      setPhase('playing');
      if (boostCall.current) { shout(boostCall.current, 'super'); say(boostCall.current, true); boostCall.current = ''; }
    },
  });

  /* ---------- keys: the game's own first, then the ones that pause ---------- */

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (isTyping(e) || half?.mine(e) === false) return;
      const ph = phaseRef.current;
      const l = latest.current;
      const armed = ph === 'playing' || ph === 'countdown';
      if (armed) {
        keysDown.current.add(keyName(e));
        if (run.current && l.onKeyDown?.(e, run.current.s, ph)) {
          e.preventDefault();
          l.sound.unlock();
          if (ph === 'countdown') api.current.refresh();
          return;
        }
      }
      const onKey = (e.target as HTMLElement | null)?.tagName === 'BUTTON';
      const pauses = e.key === 'Escape' || e.key === 'p' || e.key === 'P' || (e.key === ' ' && !onKey && !l.spaceActs);
      if (!pauses || e.repeat) return; // a held key is one press: it flickered between pause and play
      if (armed) { e.preventDefault(); api.current.pause(); }
      else if (ph === 'paused') { e.preventDefault(); api.current.resume(); }
    };
    const up = (e: KeyboardEvent) => {
      keysDown.current.delete(keyName(e));
      if (run.current) latest.current.onKeyUp?.(e, run.current.s);
    };
    const blur = () => keysDown.current.clear();
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    window.addEventListener('blur', blur);
    return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); window.removeEventListener('blur', blur); };
  }, [half]);

  // a gamepad, where one is plugged in (kit/gamepad.ts): start pauses and resumes, A presses a panel's key, the rest is the game's
  usePad({
    phase: () => phaseRef.current, pause, resume,
    press: (b, ph) => { if (run.current) latest.current.onPad?.(b, run.current.s, ph); },
  });

  // leaving the window or the tab pauses, and turning the phone while things move
  usePauseOnLeave(() => pause(), !spec.unhurried);

  return {
    phase, count, hud, outcome, boardLabel, said, callout, cheers, won, still, coarse,
    canPause: phase === 'playing' || phase === 'countdown',
    offers, pauseKey,
    shout: io.shout, say: io.say, cheer: io.cheer,
    state: () => run.current?.s ?? null,
    live: () => phaseRef.current === 'playing' && run.current?.s.status === 'playing',
    armed: () => (phaseRef.current === 'playing' || phaseRef.current === 'countdown') && run.current?.s.status === 'playing',
    held: (key) => keysDown.current.has(key),
    refresh, start, pause, resume, restart, exit, next,
  };
}

/* ---------------- the board's renderer, kept to its box and to the theme ---------------- */

/** What a session asks of a game's renderer. `P` is the game's palette. */
export interface StageRenderer<P> {
  reducedMotion: boolean;
  setPalette(palette: P, font: string): void;
  resize(width: number, height: number, dpr: number, bleed?: Bleed): void;
}

/**
 * The game's renderer on the board's canvas (kit/run.ts `useBoard`): made once, resized with its box, re-themed when
 * the brand or light and dark change, told of reduced motion. Null where there is no 2D canvas: the board stays blank
 * and the rest of the game works. `onMount` hands it the run that already exists.
 */
export function useRenderer<P, R extends StageRenderer<P>>(
  wrap: RefObject<HTMLElement | null>, canvas: RefObject<HTMLCanvasElement | null>, still: boolean,
  create: (canvas: HTMLCanvasElement, palette: P) => R, readPalette: (el: Element) => P, onMount?: (r: R) => void,
): RefObject<R | null> {
  const renderer = useRef<R | null>(null);
  const stillRef = useRef(still);
  stillRef.current = still;
  useBoard(wrap, canvas, (cv, el) => {
    let r: R;
    try { r = create(cv, readPalette(el)); } catch { return null; }
    const retheme = () => r.setPalette(readPalette(el), headingFont(el));
    retheme();
    r.reducedMotion = stillRef.current;
    renderer.current = r;
    stage.layout = r;
    onMount?.(r);
    return { resize: (w, h, dpr, bleed) => r.resize(w, h, dpr, bleed), retheme, dispose: () => { renderer.current = null; if (stage.layout === r) stage.layout = undefined; } };
  });
  useEffect(() => { if (renderer.current) renderer.current.reducedMotion = still; }, [still]);
  return renderer;
}

/* ---------------- fingers on the board ---------------- */

/**
 * Whether a press landed on the board itself: on its box or its canvas, not on a key or a panel that lies over it (a
 * game drawn full screen lets touches through its canvas to the box, D-177).
 */
export const onBoard = (e: PointerEvent<HTMLElement>, canvas: RefObject<HTMLCanvasElement | null>): boolean =>
  (e.pointerType !== 'mouse' || e.button === 0) && (e.target === e.currentTarget || e.target === canvas.current);

/** A pointer's place in the board's box, in CSS pixels from its top left corner (the frame a renderer lays its play out in). */
export function boardPoint(e: PointerEvent<HTMLElement>): { x: number; y: number } {
  const box = e.currentTarget.getBoundingClientRect();
  return { x: e.clientX - box.left, y: e.clientY - box.top };
}

/** Takes the pointer for the board, so a drag that leaves it still ends on it. */
export function capture(e: PointerEvent<HTMLElement>): void {
  try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* a pointer that is already gone */ }
}
