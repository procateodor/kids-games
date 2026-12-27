import { useEffect, useRef, useState, type FocusEvent, type PointerEvent } from 'react';
import { useSettings } from '@/platform/settings/settingsStore';
import { useReducedMotionSetting } from '@/platform/settings/useReducedMotionSetting';
import { GameStage } from '../../kit/GameStage';
import { usePad } from '../../kit/gamepad';
import { placeOf } from '../../kit/place';
import { hashString } from '../../kit/rng';
import {
  COUNT_FROM, focusBoard, isTyping, newClock, resultAfter, tellRecord, useAnnouncer, useBoard, useCallout, hudEvery, useCountdown, useGameLoop, useGameSound,
  usePauseOnLeave, type LoopClock,
} from '../../kit/run';
import { stage } from '../../kit/stage';
import { pickBoosts, type GameOutcome, type GameProps, type Phase } from '../../kit/types';
import { boostOffers } from '../../kit/BoostShop';
import { useCoarsePointer } from '../../kit/useCoarsePointer';
import { botPress } from '../engine/bot';
import { configForEndless, configFromLevel } from '../engine/config';
import {
  BOOSTS, STEP_MS, applyBoosts, between, canHint, canRescue, canUndo, createGame, ease, isDone, judge, judgeSearch, movesLeft, prepare, press, rescue,
  resetPuzzle, secondsLeft, takeHint, tick, topRun, undo,
} from '../engine/game';
import { levelById } from '../engine/levels';
import { goalProgress, outcomeOf, stillToWin } from '../engine/scoring';
import type { Search } from '../engine/solver';
import type { GameState, Limits, SortEvent } from '../engine/types';
import { Board, type BoardProps, type BoardSnap } from '../render/Board';
import { GroundRenderer, readGroundPalette } from '../render/ground';
import { basketAt, layoutFor, liftedAt, neighbour, slotAt, type Layout } from '../render/layout';
import { BoardView, STAGGER_MS, type Way } from '../render/view';
import { STRINGS } from '../strings';
import { EMPTY_HUD, Hud, sameHud, type HudState } from './Hud';
import { Callout, Countdown, Intro, PauseMenu, Result } from './Overlays';
import { SortSound } from './sound';
import { Tools } from './Tools';
import '@/design/ui.css';

/** What the play screen hands the Baskets: the shared props (kit/types.ts; `levelId` is one of SORT_LEVELS). */
export type SortGameProps = GameProps;

/** A run: the game's state and the loop's clock. */
interface Run extends LoopClock { s: GameState; done: boolean }

/** What the screen shows of the run between two changes: the board, the helpers' counts and the puzzle's size and limits. */
interface Shown {
  snap: BoardSnap;
  undos: number;
  hints: number;
  canUndo: boolean;
  /** The board can no longer be sorted: the way back is offered (D-171). */
  dead: boolean;
  kinds: number;
  limits: Limits;
}

/** The bot presses once every this many steps (about three presses a second: a quick child, never a blur). */
const BOT_EVERY = 20;
/** The search that judges the board (and so finds a hint, D-171) looks at boards for at most this long in a frame (ms), so a frame never waits for it. */
const HINT_SLICE_MS = 4;
/** Endless: the search for the next puzzle waits this long after a puzzle is dealt (ms of play). */
const PREPARE_AFTER_MS = 1000;
/** How long everything takes that goes back to its place at once (seconds, about: render/view.ts). */
const HOME_S = 0.26;
/** A pointer that travels this far (px) after lifting drags the lifted run. */
const DRAG_FROM = 9;

const DIRS: Record<string, 'left' | 'right' | 'up' | 'down'> = {
  ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down', a: 'left', A: 'left', d: 'right', D: 'right', w: 'up', W: 'up', s: 'down', S: 'down',
};

/**
 * The Baskets („Coșurile”, D-166): one game, two modes on one engine. The adventure is one puzzle to sort; endless deals
 * puzzle after puzzle until a puzzle's moves or its clock run out. The board is DOM over the stage (render/Board.tsx):
 * the baskets are buttons, the things are drawings moved by `transform` from the kit's loop (render/view.ts), which
 * also runs the clock (60 steps a second), the bot, a hint's search in slices and, in endless, the search for the next
 * puzzle. A press acts on pointer down or key down and the thing answers in the same frame; a lifted run can be dragged.
 * Arrows (or WASD) move between baskets, Enter or Space lift and put down, Escape puts back or pauses, U takes a move
 * back, H asks for a hint, P pauses; leaving the window pauses; every start and resume counts down 3-2-1.
 */
export function SortGame({ mode, levelId, difficulty = 'classic', bestScore = 0, boosts, hearts, onOutOfHearts, locale, onExit, onFinish, onNext, seed, autopilot = false, help = 0, className }: SortGameProps) {
  const t = STRINGS[locale];
  const level = mode === 'adventure' ? levelById(levelId ?? '') : undefined;
  if (mode === 'adventure' && !level) throw new Error(`The Baskets: unknown level "${levelId}"`);
  const endless = mode === 'endless';
  const title = level ? level.title[locale] : `${t.modes.endless} · ${t.difficulty[difficulty].name}`;

  const pref = useSettings((s) => s.reducedMotion);
  const still = useReducedMotionSetting(pref);
  const coarse = useCoarsePointer();
  const [phase, setPhase] = useState<Phase>('intro');
  const [count, setCount] = useState(3);
  const [hud, setHud] = useState<HudState>(EMPTY_HUD);
  const [outcome, setOutcome] = useState<GameOutcome | null>(null);
  const { callout, shout, calm, clear: clearCallout } = useCallout();
  const { said, say } = useAnnouncer();
  const [boardLabel, setBoardLabel] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [shown, setShown] = useState<Shown | null>(null);
  const [layout, setLayout] = useState<Layout | null>(null);
  // the basket the keyboard is on, and whether the keys have been used (only then is it marked)
  const [cursor, setCursor] = useState(0);
  const [keys, setKeys] = useState(false);
  const [denied, setDenied] = useState<{ basket: number; n: number } | null>(null);
  const [cheer, setCheer] = useState<{ basket: number; n: number } | null>(null);
  const [fresh, setFresh] = useState<BoardProps['fresh']>(null);
  // the basket a dragged run is held over: it leans out to take it
  const [under, setUnder] = useState(-1);
  const [party, setParty] = useState(false);
  const [seeking, setSeeking] = useState(false);
  // the light bulb is free: a child who is stuck is shown the way
  const [gift, setGift] = useState(false);
  const free = useRef(false);
  // Oac in the bar: a hop for each basket done, a celebration for a win
  const [cheers, setCheers] = useState(0);
  const [won, setWon] = useState(false);

  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const pauseKey = useRef<HTMLButtonElement>(null);
  const run = useRef<Run | null>(null);
  const phaseRef = useRef<Phase>('intro');
  phaseRef.current = phase;
  const auto = useRef(autopilot);
  auto.current = autopilot;
  const cursorRef = useRef(0);
  cursorRef.current = cursor;
  const layoutRef = useRef<Layout | null>(null);
  const ground = useRef<GroundRenderer | null>(null);
  const place = placeOf({ levelId, difficulty });
  const placeRef = useRef(place);
  placeRef.current = place;
  useEffect(() => { ground.current?.setPlace(place); }, [place]);
  const size = useRef({ w: 0, h: 0 });
  const keyEls = useRef<Array<HTMLButtonElement | null>>([]);
  const [view] = useState(() => new BoardView());
  // a deal's number of its own (every new run and every next puzzle), so the board's pieces are new ones
  const serial = useRef(0);
  // the search judging the board as it is (D-171), and whether a hint waits for it
  const judgeRef = useRef<{ search: Search; id: number } | null>(null);
  const wantHint = useRef(false);
  const drag = useRef<{ id: number; type: string; basket: number; x0: number; y0: number; left: number; top: number; on: boolean; again: boolean } | null>(null);
  const deniedN = useRef(0);
  // frames counted for the endless search's pace
  const prepared = useRef(0);
  const { sound, muted, toggleSound } = useGameSound((volume) => new SortSound(volume));
  // when the bar was last refreshed (the loop refreshes it now and then, not every frame)
  const lastHud = useRef(0);

  const goalLabel = t.hud.baskets;

  /* ---------- a run: build it, read it back for the screen ---------- */

  const readHud = (s: GameState): HudState => ({
    score: s.score,
    goal: { ...goalProgress(s), label: goalLabel },
    moves: s.moves,
    movesLeft: movesLeft(s),
    timeLeft: secondsLeft(s),
    targets: endless ? null : stillToWin(s),
    puzzle: s.puzzle,
  });

  const describe = (s: GameState, paused = false) =>
    t.boardLabel({ baskets: s.baskets.length, done: s.done, moves: s.moves, left: movesLeft(s), paused });


  /** The board as it is now, handed to the view (with how the things named in `ways` get there) and to React. */
  const show = (s: GameState, ways: Map<number, { way: Way; delay?: number }> | null = null, rest: Way = 'jump') => {
    const baskets = s.baskets.map((b) => b.slice());
    const lifted = s.held === null ? 0 : topRun(s, s.held).length;
    view.sync({ baskets, held: s.held, lifted }, ways, rest);
    setShown({
      snap: { puzzle: serial.current, baskets, kindOf: s.kindOf, hidden: s.hidden.slice(), held: s.held, lifted, done: baskets.map((_, i) => isDone(s, i)), hint: s.hint },
      undos: s.undosLeft, hints: s.hintsLeft, canUndo: canUndo(s), dead: canRescue(s), kinds: s.spec.kinds, limits: s.limits,
    });
    setBoardLabel(describe(s));
    const next = readHud(s);
    setHud((h) => (sameHud(h, next) ? h : next));
  };

  /** The board's places for this many baskets, in the box as it is. */
  const relayout = () => {
    const { w, h } = size.current;
    const s = run.current?.s;
    if (!s || !w || !h) return;
    const l = layoutFor(w, h, s.baskets.length);
    layoutRef.current = l;
    view.setLayout(l);
    ground.current?.setLayout(l);
    setLayout(l);
  };

  /** Where a dragged run is let go (board pixels), while the move is made; null: it hangs over its basket. */
  const letGo = useRef<{ x: number; y: number } | null>(null);
  /** Seconds until the first of a run is down in its slot, to hear it then: the arc's own time (render/view.ts), a tenth of it already behind. */
  const landsIn = (from: number, to: number, slot: number): number => {
    const l = layoutRef.current;
    if (!l || still) return 0;
    const a = letGo.current ?? liftedAt(l, from, 0);
    const b = slotAt(l, to, slot);
    return (0.9 * Math.max(210, Math.min(380, 170 + Math.hypot(b.x - a.x, b.y - a.y) * 0.42))) / 1000;
  };

  const newRun = (n: number) => {
    // a level is the same puzzle on every try (its deal comes from its id); an endless run differs each time
    const runSeed = seed ?? (level ? hashString(level.id) : (Date.now() ^ (n * 0x9e3779b9)) >>> 0);
    const cfg = level ? configFromLevel(level, runSeed) : configForEndless(difficulty, runSeed);
    const s = createGame(cfg);
    const eased = ease(s, help);
    run.current = { s, ...newClock(), done: false };
    serial.current++;
    judgeRef.current = null;
    wantHint.current = false;
    drag.current = null;
    setUnder(-1);
    view.clear();
    relayout();
    show(s);
    setCursor(0);
    setOutcome(null);
    setWon(false);
    setParty(false);
    setFresh(null);
    setSeeking(false);
    clearCallout();
    boostCall.current = eased ? t.eased(eased.moves, eased.time) : '';
  };

  /* ---------- what happened: the things' ways, sound, the bar's messages, the screen reader's line ---------- */

  /** Applies what the engine said: `before` are the things that were lifted before the action. */
  const apply = (s: GameState, events: SortEvent[], before: number[]) => {
    if (!events.length) return;
    stage.heard?.(events, s);
    const ways = new Map<number, { way: Way; delay?: number }>();
    const lines: string[] = [];
    let rest: Way = 'jump';
    const kindName = (thing: number, n: number) => t.kind(s.kindOf[thing]!, n);
    // a run is heard as it comes down, one thing after another, and what follows from it once the last is in (seconds)
    const every = still ? 0 : STAGGER_MS / 1000;
    let lands = 0;
    for (const e of events) {
      switch (e.type) {
        case 'lift':
          for (const id of e.things) ways.set(id, { way: 'rise' });
          sound.lift();
          lines.push(t.announce.lifted(kindName(e.things[0]!, e.things.length), e.basket + 1));
          break;
        case 'putBack':
          for (const id of before) ways.set(id, { way: 'fall' });
          sound.back();
          lines.push(t.announce.putBack);
          break;
        case 'move':
          // the lowest of the run lands first, the others follow it down
          e.things.forEach((id, k) => ways.set(id, { way: 'arc', delay: k * STAGGER_MS }));
          for (const id of e.back) ways.set(id, { way: 'fall' });
          lands = landsIn(e.from, e.to, s.baskets[e.to]!.length - e.things.length);
          sound.drop(s.baskets[e.to]!.length, e.things.length, lands, every);
          lands += (e.things.length - 1) * every;
          lines.push(t.announce.moved(kindName(e.things[0]!, e.things.length), e.from + 1, e.to + 1));
          break;
        case 'wrong':
          sound.wrong();
          setDenied({ basket: e.basket, n: ++deniedN.current });
          lines.push(s.held === null ? t.announce.nothing : t.announce.wrong);
          break;
        case 'cheer': {
          sound.chuckle();
          setCheer({ basket: e.basket, n: ++deniedN.current });
          const b = s.baskets[e.basket]!;
          const kind = s.kindOf[b[0]!]!;
          lines.push(t.basket.done(e.basket + 1, t.kind(kind, b.length), t.friend(kind)));
          break;
        }
        case 'reveal':
          sound.reveal();
          lines.push(t.announce.revealed(kindName(e.thing, 1), e.basket + 1));
          break;
        case 'done':
          // (the last basket is the board's, or the level's: that says it)
          if (!events.some((q) => q.type === 'sorted' || q.type === 'win')) sound.done(lands + 0.06);
          setFresh({ basket: e.basket, after: lands });
          setCheers((n) => n + 1);
          shout(t.callout.done(t.friend(e.kind)), 'gold');
          lines.push(t.announce.done(e.basket + 1, t.kind(e.kind, 4), t.friend(e.kind)));
          break;
        case 'undo':
          e.things.forEach((id, k) => ways.set(id, { way: 'arc', delay: k * STAGGER_MS }));
          sound.undo(e.things.length, landsIn(e.from, e.to, s.baskets[e.to]!.length - e.things.length), every);
          lines.push(t.announce.undone(s.undosLeft));
          break;
        case 'hint': {
          sound.hint();
          const top = topRun(s, e.from);
          lines.push(t.announce.hint(kindName(top[0]!, top.length), e.from + 1, e.to + 1));
          break;
        }
        // a board that cannot be sorted any more is told kindly, and the lit undo key is the way back (D-171)
        case 'noWay':
          sound.stuck();
          shout(t.callout.noWay, 'info');
          lines.push(t.announce.noWay);
          break;
        case 'stuck':
          sound.stuck(lands + 0.15);
          shout(t.callout.stuck, 'info');
          lines.push(t.announce.stuck);
          break;
        case 'dead':
          sound.stuck();
          shout(t.callout.dead, 'info');
          lines.push(t.announce.dead);
          break;
        case 'rescue':
          // every thing goes back to its place on the good board at once, each on its own arc
          rest = 'arc';
          sound.undo(e.steps, still ? 0 : HOME_S, every);
          if (e.fromStart) setFresh(null);
          shout(t.callout.rescued, 'gold');
          lines.push(t.announce.rescued(e.steps, e.fromStart));
          break;
        case 'reset':
          rest = 'arc';
          sound.undo(4, still ? 0 : HOME_S, every);
          setFresh(null);
          lines.push(t.announce.reset);
          break;
        case 'sorted':
          sound.sorted(lands + 0.06);
          setParty(true);
          setCheers((n) => n + 1);
          shout(t.callout.sorted, 'super');
          lines.push(t.announce.sorted);
          break;
        case 'next':
          sound.next();
          serial.current++;
          view.clear();
          relayout();
          setParty(false);
          setFresh(null);
          setCursor((c) => Math.min(c, s.baskets.length - 1));
          shout(t.callout.puzzle(e.puzzle), 'info');
          lines.push(t.announce.next(e.puzzle, s.baskets.length));
          break;
        case 'win':
          sound.win(lands);
          setParty(true);
          setWon(true); calm();
          break;
        case 'lose':
          sound.lose();
          break;
        default: break;
      }
    }
    // the last few moves under a limit are said out loud
    const left = movesLeft(s);
    if (events.some((e) => e.type === 'move') && s.status === 'playing' && (left === 3 || left === 1)) shout(t.callout.lastMoves(left), 'danger');
    show(s, ways, rest);
    if (lines.length) say(lines.join(' '), true);
  };

  const liftedNow = (s: GameState): number[] => (s.held === null ? [] : topRun(s, s.held));

  /** A press on a basket, from a finger, the mouse, a key, a screen reader or the bot. */
  const act = (basket: number) => {
    const r = run.current;
    if (!r || phaseRef.current !== 'playing') return;
    const before = liftedNow(r.s);
    apply(r.s, press(r.s, basket), before);
    // a press comes between two frames, so the loop does not see the run end: the last basket (or the last move of a limit) ends it here
    if (r.s.status !== 'playing') finish(r);
  };

  /** The undo key (and U): on a board that can no longer be sorted it is the way back, free, past the undos' count (D-171). */
  const doUndo = () => {
    const r = run.current;
    if (!r || phaseRef.current !== 'playing') return;
    const before = liftedNow(r.s);
    if (canRescue(r.s)) { apply(r.s, rescue(r.s), before); return; }
    if (!canUndo(r.s)) return;
    apply(r.s, undo(r.s), before);
  };

  /** The hint itself: free once a friend offers it (D-275), and then the friend's hand makes the two presses first. */
  const hint = (s: GameState) => {
    const gift = free.current;
    apply(s, takeHint(s, gift), liftedNow(s));
    if (gift) stage.show?.();
  };
  /** A hint is the first move of the way the judging of the board found: at once when it is known, else when the search ends (D-171). */
  const askHint = () => {
    const r = run.current;
    if (!r || phaseRef.current !== 'playing' || !(free.current || canHint(r.s)) || wantHint.current) return;
    if (r.s.verdict !== null) { hint(r.s); return; }
    wantHint.current = true;
    setSeeking(true);
  };

  const finish = (r: Run) => {
    if (r.done) return;
    r.done = true;
    const o = outcomeOf(r.s, bestScore);
    show(r.s);
    onFinish(o);
    resultAfter(r.s.status === 'won', () => {
      if (run.current !== r) return;
      setOutcome(o);
      setPhase('over');
    });
  };

  /* ---------- phases ---------- */

  const begin = (from: number = COUNT_FROM.start) => {
    sound.unlock();
    setCount(from);
    setPhase('countdown');
  };
  // endless: the run from the start panel takes the boosts bought for it (D-174), called out as it goes
  const offers = mode === 'endless' ? boostOffers(t, BOOSTS[difficulty]) : undefined;
  const boostCall = useRef('');
  const startFromIntro = () => {
    const kinds = mode === 'endless' ? pickBoosts(boosts, BOOSTS[difficulty]) : [];
    if (kinds.length && run.current) {
      applyBoosts(run.current.s, kinds);
      show(run.current.s);
      boostCall.current = t.shop.boostsOn(kinds.map((k) => t.boost[k].name));
    }
    begin();
  };
  /** Space is this game's own key: a panel that closes gives the focus to the board, not to the pause key. */
  const toBoard = () => window.setTimeout(() => focusBoard(wrap.current), 0);
  const pause = () => {
    if (phaseRef.current !== 'playing' && phaseRef.current !== 'countdown') return;
    const r = run.current;
    // a run that was lifted is put back: the pause menu takes the focus, and nothing hangs over the board meanwhile
    if (r && r.s.held !== null) apply(r.s, press(r.s, r.s.held), liftedNow(r.s));
    if (drag.current) { drag.current = null; setUnder(-1); view.drag(null); }
    setPhase('paused');
    if (r) setBoardLabel(describe(r.s, true));
  };
  const resume = () => {
    if (phaseRef.current !== 'paused') return;
    begin();
    toBoard();
  };
  const restart = () => {
    if (mode === 'adventure' && hearts === 0 && onOutOfHearts) { onOutOfHearts(); return; }
    setAttempt((a) => a + 1);
    begin(COUNT_FROM.again);
    toBoard();
  };
  /** The third helper: in the adventure the level again from its start (no countdown: the child is mid-thought); in endless the puzzle as it was dealt. */
  const again = () => {
    const r = run.current;
    if (!r || phaseRef.current !== 'playing' || between(r.s)) return;
    if (endless) { apply(r.s, resetPuzzle(r.s), liftedNow(r.s)); return; }
    if (hearts === 0 && onOutOfHearts) { onOutOfHearts(); return; }
    setAttempt((a) => a + 1);
  };

  const moveCursor = (dir: 'left' | 'right' | 'up' | 'down') => {
    const l = layoutRef.current;
    if (!l) return;
    const next = neighbour(l, Math.min(cursorRef.current, l.baskets.length - 1), dir);
    cursorRef.current = next;
    setCursor(next);
    setKeys(true);
    keyEls.current[next]?.focus({ preventScroll: true });
  };

  // the key listener, the loop and the effects below live longer than a render and call the latest of these
  const api = useRef({ newRun, pause, resume, act, doUndo, askHint, moveCursor });
  api.current = { newRun, pause, resume, act, doUndo, askHint, moveCursor };

  // a new run per attempt (and per level or difficulty); the first shows behind the start panel
  useEffect(() => { api.current.newRun(attempt); }, [attempt, mode, levelId, difficulty, seed]);

  useEffect(() => { view.setStill(still); }, [view, still]);

  /* ---------- the board's box: its size places the baskets; the stage's canvas, full screen, is the ground under them ---------- */

  useBoard(wrap, canvas, (cv, el) => {
    // (a canvas that cannot draw leaves the ground out; the baskets are placed all the same)
    let g: GroundRenderer | null = null;
    try { g = new GroundRenderer(cv, readGroundPalette(el), placeRef.current); } catch { /* no 2D canvas */ }
    ground.current = g;
    g?.setLayout(layoutRef.current);
    return {
      resize: (w, h, dpr, bleed) => {
        // the canvas can move or grow with the box the same size (the bar grows a line): the ground follows it
        g?.resize(w, h, dpr, bleed);
        if (w === size.current.w && h === size.current.h) return;
        // (a phone turned with a run under the finger: the board's corner is read again)
        if (drag.current) { const box = el.getBoundingClientRect(); drag.current.left = box.left; drag.current.top = box.top; }
        size.current = { w, h };
        relayout();
      },
      retheme: () => g?.setPalette(readGroundPalette(el)),
      dispose: () => { ground.current = null; },
    };
  });

  /* ---------- the loop: the clock in fixed steps, the things moved every frame ---------- */

  useGameLoop({
    clock: () => run.current,
    running: () => phaseRef.current === 'playing' && run.current?.s.status === 'playing',
    covered: () => phaseRef.current === 'intro' || phaseRef.current === 'paused' || phaseRef.current === 'over',
    stepMs: () => STEP_MS,
    step: () => {
      const r = run.current!;
      if (auto.current && r.s.tick % BOT_EVERY === 0) {
        const b = botPress(r.s);
        if (b !== null) api.current.act(b);
      }
      const ev = tick(r.s);
      if (ev.length) apply(r.s, ev, liftedNow(r.s));
      tellRecord(r, mode, bestScore, t, { shout, say, cheer: () => setCheers((n) => n + 1), falls: () => { sound.record(); } });
    },
    ended: () => finish(run.current!),
    outcome: () => outcomeOf(run.current!.s, bestScore),
    after: (now, steps) => {
      const r = run.current!;
      const s = r.s;
      // the board is judged after every change (D-171): a slice of the search a frame, once the things have settled
      // (sooner when a hint waits for it); a board changed meanwhile is judged afresh
      if (s.verdict === null && s.status === 'playing') {
        let j = judgeRef.current;
        if (!j || j.id !== s.boardId) { j = { search: judgeSearch(s), id: s.boardId }; judgeRef.current = j; }
        if (wantHint.current || !view.busy()) {
          const t0 = performance.now();
          let state = j.search.run(300);
          while (state === 'more' && performance.now() - t0 < HINT_SLICE_MS) state = j.search.run(300);
          if (state !== 'more') {
            judgeRef.current = null;
            apply(s, judge(s, j.search), liftedNow(s));
          }
        }
      } else if (endless && !view.busy() && s.held === null && s.puzzleMs > PREPARE_AFTER_MS && ++prepared.current % 4 === 0) {
        // endless: the next puzzle is looked for a deal at a time, every fourth frame, once the puzzle on the board has
        // settled and while nothing moves or hangs on it (a deal of seven kinds is a few ms of work: a frame nobody sees)
        prepare(s);
      }
      if (wantHint.current && s.verdict !== null) {
        wantHint.current = false;
        setSeeking(false);
        hint(s);
      }
      if (steps && now - lastHud.current > hudEvery()) {
        lastHud.current = now;
        // (in an endless run every hint is counted: its record is compared)
        const gift = !endless && stage.step >= 3;
        if (gift !== free.current) { free.current = gift; setGift(gift); }
        const next = readHud(s);
        setHud((hs) => (sameHud(hs, next) ? hs : next));
      }
    },
    draw: (_alpha, now) => view.draw(now),
  });

  // 3, 2, 1, go
  useCountdown({
    active: phase === 'countdown', count, setCount, sound, go: t.go,
    onGo: (word) => say(word, true),
    onDone: () => {
      if (run.current) run.current.last = 0;
      setPhase('playing');
      if (boostCall.current) { shout(boostCall.current, 'super'); say(boostCall.current, true); boostCall.current = ''; }
    },
  });

  // keys: arrows or WASD pick a basket, Enter or Space press it, Escape puts back or pauses, U or Backspace undo, H a hint, P pauses
  useEffect(() => {
    const onDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (isTyping(e)) return;
      const ph = phaseRef.current;
      const k = e.key;
      if (ph === 'paused') {
        if (!e.repeat && (k === 'Escape' || k === 'p' || k === 'P')) { e.preventDefault(); api.current.resume(); }
        return;
      }
      if (ph !== 'playing' && ph !== 'countdown') return;
      if (e.repeat && (k === 'Escape' || k === 'p' || k === 'P')) return;
      if (k === 'p' || k === 'P') { e.preventDefault(); api.current.pause(); return; }
      const s = run.current?.s;
      if (k === 'Escape') {
        e.preventDefault();
        if (ph === 'playing' && s && s.held !== null) api.current.act(s.held);
        else api.current.pause();
        return;
      }
      if (ph !== 'playing') return;
      const dir = DIRS[k];
      if (dir) { e.preventDefault(); api.current.moveCursor(dir); return; }
      if (k === 'Enter' || k === ' ' || k === 'Spacebar') {
        // (a key on another focused button, a helper or the bar's, keeps its own meaning)
        const btn = e.target instanceof HTMLElement ? e.target.closest('button') : null;
        if (btn && !btn.hasAttribute('data-basket')) return;
        e.preventDefault();
        if (e.repeat) return;
        setKeys(true);
        api.current.act(cursorRef.current);
        return;
      }
      if (k === 'u' || k === 'U' || k === 'Backspace') { e.preventDefault(); api.current.doUndo(); return; }
      if (k === 'h' || k === 'H') { e.preventDefault(); api.current.askHint(); }
    };
    window.addEventListener('keydown', onDown);
    return () => window.removeEventListener('keydown', onDown);
  }, []);

  // a gamepad: the stick or the cross picks a basket as the arrows do, A lifts and puts down; B puts a lifted run back, or takes back the last move
  usePad({
    phase: () => phaseRef.current, pause, resume,
    press: (b, ph) => {
      if (ph !== 'playing' || b === 'start') return;
      sound.unlock();
      if (b === 'a') { setKeys(true); act(cursorRef.current); return; }
      const held = run.current?.s.held ?? null;
      if (b === 'b') { if (held !== null) act(held); else doUndo(); return; }
      moveCursor(b);
    },
  });

  // leaving the window or the tab pauses
  usePauseOnLeave(() => pause());

  /* ---------- pointers: a press on a basket acts at once; after a lift the run can be dragged ---------- */

  const onDown = (basket: number, e: PointerEvent<HTMLButtonElement>) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    // no focus moves and no click is waited for: the press is the press
    e.preventDefault();
    sound.unlock();
    const r = run.current;
    if (!r || phaseRef.current !== 'playing') return;
    if (drag.current?.on) {
      // a run follows a finger: another one that lands does nothing (unless the first is gone and nobody heard it lift)
      if (!e.isPrimary || drag.current.type !== e.pointerType) return;
      setUnder(-1);
      view.drag(null);
    }
    drag.current = null;
    setCursor(basket);
    // a press on the run already lifted may be the start of a drag: it is put back when the finger lifts without one
    const again = r.s.held === basket;
    if (!again) act(basket);
    if (r.s.held === basket && wrap.current) {
      // one read of the board's box, at the press (never in a frame)
      const box = wrap.current.getBoundingClientRect();
      drag.current = { id: e.pointerId, type: e.pointerType, basket, x0: e.clientX, y0: e.clientY, left: box.left, top: box.top, on: false, again };
      e.currentTarget.setPointerCapture?.(e.pointerId);
    }
  };
  const onMove = (e: PointerEvent<HTMLButtonElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    if (!d.on && Math.hypot(e.clientX - d.x0, e.clientY - d.y0) < DRAG_FROM) return;
    d.on = true;
    const at = { x: e.clientX - d.left, y: e.clientY - d.top };
    view.drag(at);
    const over = layoutRef.current ? basketAt(layoutRef.current, at.x, at.y) : -1;
    setUnder(over === d.basket ? -1 : over);
  };
  const onUp = (e: PointerEvent<HTMLButtonElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    drag.current = null;
    setUnder(-1);
    const s = run.current?.s;
    if (!d.on) { if (d.again && s?.held === d.basket) act(d.basket); return; }
    const l = layoutRef.current;
    const target = l ? basketAt(l, e.clientX - d.left, e.clientY - d.top) : -1;
    // let go over another basket: the drop (or the refusal); over its own or over nothing it stays lifted
    if (s && target >= 0 && target !== d.basket && s.held === d.basket) { letGo.current = { x: e.clientX - d.left, y: e.clientY - d.top }; act(target); letGo.current = null; }
    view.drag(null);
  };
  const onCancel = (e: PointerEvent<HTMLButtonElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    drag.current = null;
    setUnder(-1);
    view.drag(null);
  };
  /** A press on the board between the baskets puts a lifted run back. */
  const onBoardDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    const target = e.target as HTMLElement;
    if (target !== canvas.current && !target.hasAttribute('data-board')) return;
    const s = run.current?.s;
    if (s && s.held !== null) act(s.held);
  };
  /** A basket that took the focus from the Tab key: the keyboard is in use, and it is on that basket. */
  const onFocusBasket = (basket: number, e: FocusEvent<HTMLButtonElement>) => {
    if (!e.currentTarget.matches(':focus-visible')) return;
    setKeys(true);
    setCursor(basket);
  };

  const exit = () => { setPhase((p) => (p === 'playing' || p === 'countdown' ? 'paused' : p)); onExit(); };
  const next = () => (onNext ? onNext() : onExit());
  const canPause = phase === 'playing' || phase === 'countdown';
  const live = phase === 'playing';
  const s = shown;

  return (
    <GameStage gameId="cosurile" bleed className={className} wrapRef={wrap} canvasRef={canvas} boardLabel={boardLabel} said={said}
      boardProps={{ onPointerDown: onBoardDown }}
      hud={(
        <Hud t={t} hud={hud} title={title} endless={endless} hearts={hearts} best={bestScore} muted={muted} still={still} canPause={canPause}
          onPause={pause} onExit={exit} onToggleSound={toggleSound} pauseRef={pauseKey} buddy={{ cheers, won, who: 'oac' }}
          callout={callout && phase === 'playing' ? <Callout {...callout} /> : null} />
      )}
      controls={s ? (
        <Tools t={t} undos={s.undos} hints={s.hints} gift={gift && live} canUndo={live && s.canUndo} canHint={live && (gift || s.hints > 0) && !seeking && !party}
          canRestart={live && !party} endless={endless} rescue={live && s.dead} still={still}
          onUndo={doUndo} onRescue={doUndo} onHint={askHint} onRestart={again} onNope={() => { if (live) sound.knock(); }} />
      ) : null}
      >
      {s && (
        <Board t={t} snap={s.snap} layout={layout} view={view} still={still} cursor={Math.min(cursor, s.snap.baskets.length - 1)} keys={keys}
          denied={denied} cheer={cheer} fresh={fresh} under={under} party={party} live={live}
          keyRef={(i, el) => { keyEls.current[i] = el; }} onDown={onDown} onMove={onMove} onUp={onUp} onCancel={onCancel} onAct={act}
          onFocusBasket={onFocusBasket} />
      )}
      {phase === 'countdown' && <Countdown n={count} t={t} still={still} />}
      {phase === 'intro' && s && (
        <Intro t={t} locale={locale} level={level} difficulty={level ? undefined : difficulty} best={bestScore} coarse={coarse}
          baskets={s.kinds} limits={s.limits} title={title} boosts={offers} onStart={startFromIntro} onExit={onExit} />
      )}
      {phase === 'paused' && <PauseMenu t={t} onResume={resume} onRestart={restart} onExit={onExit} />}
      {phase === 'over' && outcome && s && (
        <Result t={t} outcome={outcome} level={level} limits={s.limits} title={title} best={bestScore} still={still} goal={hud.goal} moves={hud.moves}
          hasNext={!!onNext} onNext={next} onRetry={restart} onExit={onExit} />
      )}
    </GameStage>
  );
}
