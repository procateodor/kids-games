import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { useSettings } from '@/platform/settings/settingsStore';
import { useReducedMotionSetting } from '@/platform/settings/useReducedMotionSetting';
import { GameStage } from '../../kit/GameStage';
import { Fingers, wobbled } from '../../kit/fingers';
import { usePad, type PadButton } from '../../kit/gamepad';
import { headingFont } from '../../kit/palette';
import {
  COUNT_FROM, focusBoard, isTyping, newClock, resultAfter, tellRecord, useAnnouncer, useBoard, useCallout, hudEvery, useCountdown, useGameLoop, useGameSound,
  usePauseOnLeave, type LoopClock,
} from '../../kit/run';
import { stage } from '../../kit/stage';
import { pickBoosts, type GameOutcome, type GameProps, type Phase } from '../../kit/types';
import { boostOffers } from '../../kit/BoostShop';
import { useCoarsePointer } from '../../kit/useCoarsePointer';
import { botMove, type Move } from '../engine/bot';
import { configForEndless, configFromLevel } from '../engine/config';
import { BOOSTS, STEP_MS, advance, applyBoosts, applyHelp, canPlace, createGame, patchesLeft, place, reachOf } from '../engine/game';
import { levelById } from '../engine/levels';
import { N, bits, fits, taken } from '../engine/plot';
import { goalProgress, outcomeOf } from '../engine/scoring';
import { shapeAt } from '../engine/shapes';
import { SUN, WEED, type BlocksEvent, type GameState, type Shape } from '../engine/types';
import { heldOrigin, onPlot, slotAt, snap } from '../render/layout';
import { readPalette } from '../render/palette';
import { BlocksRenderer, NEXT_MS, SUN_WAIT_MS, TURN_MS, newView, type View } from '../render/renderer';
import { STRINGS } from '../strings';
import { EMPTY_HUD, Hud, sameHud, type HudState } from './Hud';
import { Callout, Countdown, Intro, PauseMenu, Result, showsSun } from './Overlays';
import { SunCard } from './SunCard';
import { BlocksSound } from './sound';
import '@/design/ui.css';

/** What the play screen hands Patches: the shared props (kit/types.ts; `levelId` is one of BLOCKS_LEVELS). */
export type BlocksGameProps = GameProps;

/**
 * A run: the game's state, the loop's clock, and what the screen holds beside the state: the patch in hand and where
 * it would go (`view`, which the picture draws every frame), a planting asked for and not yet made (the next step makes
 * it), and the bot's pace.
 */
interface Run extends LoopClock {
  s: GameState;
  done: boolean;
  view: View;
  /** How long the sunflowers of the last pick go on sowing (ms). */
  sowing: number;
  pending: Move | null;
  botWait: number;
  /** Where the keys last left a patch, so the next one taken by the keys starts there. */
  keyAt: { x: number; y: number } | null;
  /** The bar needs reading again (a patch was planted). */
  hudDirty: boolean;
  /** Steps since the child last did anything (`rev` is the view's as it was then). */
  quiet: number;
  rev: number;
}

/** A drag under way: its pointer, the place of the tray it took its patch from, and whether it has moved beyond a tap. */
interface Drag { id: number; slot: number; x0: number; y0: number; moved: boolean; /** The patch was already in hand from a tap. */ wasHeld: boolean }

/** A pointer that moves less than this (CSS pixels) between down and up has tapped. */
const TAP_SLOP = 10;
/** The bot's pace, in steps: before it takes a patch, and while its patch shows where it will go. */
const BOT_THINK = 20;
const BOT_SHOW = 24;
/** Nobody playing, in steps: so long before the garden stirs, and between one stir and the next. In the first unit, until this many patches are planted, it shows how a patch is planted. */
const QUIET = 5 * 60;
const QUIET_AGAIN = 8 * 60;
const SHOW_UNTIL = 3;

const ARROWS: Record<string, readonly [number, number]> = {
  ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0],
  w: [0, -1], s: [0, 1], a: [-1, 0], d: [1, 0], W: [0, -1], S: [0, 1], A: [-1, 0], D: [1, 0],
};

const PAD_STEP: Partial<Record<PadButton, readonly [number, number]>> = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };

/** How many more patches each step of help gives, on a level that counts them. */
const HELP_PATCHES = 2;

/**
 * Patches („Peticele”, D-164): one game, two modes on one engine. The adventure plants a plot towards its goal; endless
 * plants until nothing fits and reports the score. The engine has one move (`place`); the loop steps 60 times a second
 * only to keep the run's clock, to make the planting the screen asked for and to pace the bot, and the garden is drawn
 * at the display's rate (render/renderer.ts), from `view`, never through React state.
 *
 * The drag is the whole input: a press on a patch of the tray lifts it at once (pointer capture; under a finger it is
 * drawn above the finger), the plot shows where it would land and the beds it would complete, and letting go plants it
 * there or glides it back. A tap on a patch takes it in hand and a tap on the plot plants it. The keys: 1, 2, 3 (Tab
 * from one to the next) take a patch, the arrows move it, Enter or Space plant it, Escape puts it back; Escape or P with
 * nothing in hand pause. Leaving the window pauses; every start and resume counts down 3-2-1.
 */
export function BlocksGame({ mode, levelId, difficulty = 'classic', bestScore = 0, boosts, hearts, onOutOfHearts, locale, onExit, onFinish, onNext, seed, autopilot = false, help = 0, className }: BlocksGameProps) {
  const t = STRINGS[locale];
  const level = mode === 'adventure' ? levelById(levelId ?? '') : undefined;
  if (mode === 'adventure' && !level) throw new Error(`Patches: unknown level "${levelId}"`);
  const title = level ? level.title[locale] : `${t.modes.endless} · ${t.difficulty[difficulty].name}`;

  const pref = useSettings((s) => s.reducedMotion);
  const still = useReducedMotionSetting(pref);
  const coarse = useCoarsePointer();
  const [phase, setPhase] = useState<Phase>('intro');
  const [count, setCount] = useState(3);
  const [hud, setHud] = useState<HudState>(EMPTY_HUD);
  const [outcome, setOutcome] = useState<GameOutcome | null>(null);
  const { callout, shout, clear: clearCallout } = useCallout();
  const { said, say } = useAnnouncer();
  const [boardLabel, setBoardLabel] = useState('');
  const [attempt, setAttempt] = useState(0);
  // Ilinca in the bar: a hop for every pick, a celebration for a win
  const [cheers, setCheers] = useState(0);
  const [won, setWon] = useState(false);

  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const pauseKey = useRef<HTMLButtonElement>(null);
  const renderer = useRef<BlocksRenderer | null>(null);
  const run = useRef<Run | null>(null);
  const drag = useRef<Drag | null>(null);
  // the board's corner on the page, read once per press (never in a frame)
  const corner = useRef({ left: 0, top: 0 });
  const phaseRef = useRef<Phase>('intro');
  phaseRef.current = phase;
  const auto = useRef(autopilot);
  auto.current = autopilot;
  const coarseRef = useRef(coarse);
  coarseRef.current = coarse;
  const { sound, muted, toggleSound } = useGameSound((volume) => new BlocksSound(volume));
  const lastHud = useRef(0);

  const goalLabel = level ? t.goalShort(level.goal) : '';

  /* ---------- a run: build it, read it back for the bar and in words ---------- */

  const readHud = (s: GameState): HudState => {
    const g = goalProgress(s);
    return {
      score: s.score,
      beds: s.beds,
      goal: g ? { ...g, label: goalLabel } : null,
      chain: s.chain,
      left: patchesLeft(s),
      rescues: { ...s.rescues },
    };
  };
  const at = (gx: number, gy: number) => ({ row: gy + 1, col: gx + 1 });
  const goalLine = (s: GameState) => {
    const g = goalProgress(s);
    return g ? `${goalLabel} ${g.value} / ${g.max}.` : null;
  };
  const trayNames = (s: GameState) => s.tray.flatMap((p) => (p ? [t.patch(shapeAt(p.shape))] : []));
  const describe = (s: GameState, paused = false) => {
    let weeds = 0;
    for (const c of s.cells) if (c === WEED) weeds++;
    const suns = s.cells.flatMap((c, i) => (c === SUN ? [at(i % N, (i / N) | 0)] : []));
    return t.boardLabel({ planted: taken(s.rows), weeds, suns, tray: trayNames(s), score: s.score, goal: goalLine(s), paused });
  };

  const newRun = (n: number) => {
    // a level deals the same patches on every try (its own seed); an endless run differs each time
    const cfg = level ? configFromLevel(level, seed) : configForEndless(difficulty, seed ?? (Date.now() ^ (n * 0x9e3779b9)) >>> 0);
    // a level lost before begins with a rescue, then two, then three, and with more patches where they are counted (kit/help.ts, D-206)
    const helps = level ? help : 0;
    if (cfg.budget) cfg.budget += helps * HELP_PATCHES;
    const s = createGame(cfg);
    if (helps) applyHelp(s, helps);
    const view = newView();
    view.keys = !coarseRef.current;
    run.current = { s, ...newClock(), done: false, view, pending: null, botWait: 0, keyAt: null, hudDirty: false, quiet: 0, rev: view.rev, sowing: 0 };
    drag.current = null;
    renderer.current?.reset();
    setHud(readHud(s));
    setBoardLabel(describe(s));
    setOutcome(null);
    setWon(false);
    clearCallout();
    boostCall.current = helps > 1 ? t.helps(helps) : helps ? t.shop.boostsOn([t.boost.seedling.name]) : '';
  };

  /* ---------- the patch in hand ---------- */

  const shapeIn = (r: Run, slot: number): Shape | null => {
    const p = r.s.tray[slot];
    return p ? shapeAt(p.shape) : null;
  };

  /** Puts the patch in hand back in its place of the tray. */
  const putBack = (r: Run) => {
    const v = r.view;
    v.slot = -1; v.carried = false; v.planting = false; v.gx = -1; v.fits = false; v.lit = v.own = 0; v.bud = -1; v.rev++;
  };

  /** What the patch in hand would bring where it shows, for the picture. */
  const light = (r: Run, shape: Shape) => {
    const v = r.view;
    const to = v.fits ? reachOf(r.s, shape, v.gx, v.gy) : null;
    v.lit = to?.all ?? 0; v.own = to?.by ?? 0; v.bud = to?.sun ?? -1;
  };

  /** The same in words, for the keys. */
  const brings = (v: View) => (v.lit !== v.own ? ` ${t.sun.wouldSow(bits(v.lit & ~v.own))}` : '') + (v.bud >= 0 ? ` ${t.sun.wouldGrow}` : '');

  /** Where the patch in hand would go, by the keys: (`x`, `y`), kept on the plot. */
  const keyGhost = (r: Run, x: number, y: number) => {
    const v = r.view;
    const shape = shapeIn(r, v.slot);
    if (!shape) return;
    v.gx = Math.max(0, Math.min(N - shape.w, x));
    v.gy = Math.max(0, Math.min(N - shape.h, y));
    v.fits = fits(r.s.rows, shape, v.gx, v.gy);
    light(r, shape);
    r.keyAt = { x: v.gx, y: v.gy };
    v.rev++;
  };

  /** Where the patch carried by a pointer would go: the place under it, snapped, or nowhere. */
  const aim = (r: Run) => {
    const v = r.view;
    const shape = shapeIn(r, v.slot);
    const l = renderer.current?.layout;
    if (!shape || !l) return;
    const o = heldOrigin(l, shape, v.px, v.py, v.lifted, { x: 0, y: 0 });
    const g = snap(r.s.rows, shape, o.x, o.y);
    v.gx = g ? g.x : -1;
    v.gy = g ? g.y : 0;
    v.fits = !!g;
    light(r, shape);
    v.rev++;
  };

  /** The patch in `slot` taken in hand by the keys (or by the bot): it shows on the plot where the keys left the last one, or the nearest place it fits. */
  const holdByKeys = (r: Run, slot: number) => {
    const shape = shapeIn(r, slot);
    if (!shape) return;
    const v = r.view;
    v.slot = slot; v.holdId++; v.carried = false; v.planting = false;
    const start = r.keyAt ?? { x: Math.floor((N - shape.w) / 2), y: Math.floor((N - shape.h) / 2) };
    let best = start;
    if (!fits(r.s.rows, shape, Math.min(N - shape.w, start.x), Math.min(N - shape.h, start.y))) {
      let bestD = Infinity;
      for (let y = 0; y + shape.h <= N; y++) for (let x = 0; x + shape.w <= N; x++) {
        if (!fits(r.s.rows, shape, x, y)) continue;
        const d = (x - start.x) ** 2 + (y - start.y) ** 2;
        if (d < bestD) { bestD = d; best = { x, y }; }
      }
    }
    keyGhost(r, best.x, best.y);
    sound.take();
    const p = at(v.gx, v.gy);
    if (!auto.current) say(t.announce.held(t.patch(shape), p.row, p.col, v.fits) + brings(v), true);
  };

  /** Plants the patch in hand where it shows, at the next step; or says it cannot go there. */
  const plant = (r: Run) => {
    const v = r.view;
    if (v.slot < 0 || v.gx < 0) return;
    if (!v.fits || !canPlace(r.s, v.slot, v.gx, v.gy)) { sound.nope(); say(t.announce.noFit, true); return; }
    r.pending = { slot: v.slot, x: v.gx, y: v.gy };
    v.planting = true;
    v.carried = false;
    v.rev++;
  };

  /* ---------- events: sound, callouts, announcements ---------- */

  const handle = (events: BlocksEvent[], s: GameState, now: number) => {
    run.current!.sowing = 0;
    stage.heard?.(events, s);
    const words: string[] = [];
    for (const e of events) {
      switch (e.type) {
        case 'plant': {
          sound.plant(shapeAt(e.shape).size);
          const p = at(e.x, e.y);
          words.push(t.announce.planted(t.patch(shapeAt(e.shape)), p.row, p.col));
          break;
        }
        case 'pick': {
          // the patch's own beds first; what the sunflowers sow is heard as it comes
          const own = bits(e.waves[0]!);
          const flowers = e.cells.filter((c) => c.cell === SUN).length;
          if (own) sound.pick(own, e.chain);
          run.current!.sowing += still ? 0 : (e.waves.length - 1) * NEXT_MS;
          if (flowers) sound.sow(still ? 1 : e.waves.length - 1 || 1, still ? 0 : SUN_WAIT_MS / 1000, TURN_MS / 1000, NEXT_MS / 1000);
          setCheers((n) => n + 1);
          // (one that came to help by itself has been called out so)
          if (flowers && !events.some((q) => q.type === 'rescue')) shout(t.sun.call(flowers), 'super');
          else if (own > 1) shout(t.many(own), 'gold');
          words.push(t.announce.picked(e.beds, e.points));
          if (e.beds > own) words.push(t.sun.sowed(flowers, e.beds - own));
          break;
        }
        case 'sun': { sound.grow(still ? 0 : 0.3); const p = at(e.x, e.y); words.push(t.sun.grew(p.row, p.col)); break; }
        case 'dew': sound.dew(still ? 0 : 0.4); words.push(t.dew); break;
        case 'dewPicked': sound.can(0.32); shout(t.canCall, 'info'); words.push(t.canSaid); break;
        case 'water': sound.water(); setCheers((n) => n + 1); words.push(t.watered(e.cells.length)); break;
        case 'sweep': sound.sweep(still ? 0 : 0.26); shout(t.sweep, 'super'); words.push(t.sweep); break;
        case 'deal': sound.deal(events.some((q) => q.type === 'pick') ? 0.45 : 0.12); words.push(t.announce.dealt(trayNames(s))); break;
        case 'rescue': {
          // a boost came to help as nothing fitted (D-174)
          const said = t.rescued[e.kind];
          sound.rescue(); shout(said, 'super'); words.push(said);
          break;
        }
        case 'win': sound.win(events.some((q) => q.type === 'pick') ? 0.35 : 0.1); setWon(true); break;
        case 'lose': sound.lose(); break;
        default: break;
      }
    }
    // endless: the record is told as it falls, not only on the result once the run is over
    tellRecord(run.current!, mode, bestScore, t, {
      shout, say: (w) => words.push(w), cheer: () => setCheers((n) => n + 1), falls: () => { renderer.current?.record(now); sound.record(); },
    });
    const g = goalLine(s);
    if (g) words.push(g);
    if (!auto.current || events.some((e) => e.type === 'pick')) say(words.join(' '), true);
    setBoardLabel(describe(s));
  };

  const finish = (r: Run) => {
    if (r.done) return;
    r.done = true;
    const o = outcomeOf(r.s, bestScore);
    setHud({ ...readHud(r.s), chain: 0 });
    onFinish(o);
    const show = () => resultAfter(r.s.status === 'won', () => {
      if (run.current !== r) return;
      setOutcome(o);
      setPhase('over');
    });
    // (the feast begins when the sunflowers have done sowing)
    if (r.sowing) window.setTimeout(show, r.sowing);
    else show();
  };

  /* ---------- phases ---------- */

  const begin = (from: number = COUNT_FROM.start) => {
    sound.unlock();
    setCount(from);
    setPhase('countdown');
  };
  // endless: the run from the start panel takes the boosts bought for it (D-174), called out as it goes
  const offers = mode === 'endless' ? boostOffers(t, BOOSTS) : undefined;
  const boostCall = useRef('');
  const startFromIntro = () => {
    const kinds = mode === 'endless' ? pickBoosts(boosts, BOOSTS) : [];
    if (kinds.length && run.current) {
      applyBoosts(run.current.s, kinds);
      setHud(readHud(run.current.s));
      boostCall.current = t.shop.boostsOn(kinds.map((k) => t.boost[k].name));
    }
    begin();
  };
  /** Space is this game's own key: a panel that closes gives the focus to the board, not to the pause key. */
  const toBoard = () => window.setTimeout(() => focusBoard(wrap.current), 0);
  const pause = () => {
    if (phaseRef.current !== 'playing' && phaseRef.current !== 'countdown') return;
    const r = run.current;
    // a patch in hand goes back to its place: the pause menu covers the plot
    if (r && !r.pending) { drag.current = null; putBack(r); }
    beside.current = null;
    fingers.current.clear();
    setPhase('paused');
    if (r) setBoardLabel(describe(r.s, true));
  };
  const resume = () => {
    if (phaseRef.current !== 'paused') return;
    if (run.current) setBoardLabel(describe(run.current.s));
    begin();
    toBoard();
  };
  const restart = () => {
    if (mode === 'adventure' && hearts === 0 && onOutOfHearts) { onOutOfHearts(); return; }
    setAttempt((a) => a + 1);
    begin(COUNT_FROM.again);
    toBoard();
  };

  /* ---------- the keys and the gamepad ---------- */

  const inHand = (r: Run) => r.view.slot >= 0 && !r.view.planting;
  /** The next patch of the tray that is still there (the one before it with -1), in place of the one in hand. */
  const otherPatch = (r: Run, dir: 1 | -1) => {
    for (let k = 1; k <= 3; k++) {
      const slot = (r.view.slot + dir * k + 6) % 3;
      if (r.s.tray[slot]) { holdByKeys(r, slot); return; }
    }
  };
  const firstPatch = (r: Run) => { const slot = r.s.tray.findIndex((p) => p !== null); if (slot >= 0) holdByKeys(r, slot); };
  /** A step of the patch in hand over the plot; with none in hand, the first is taken. */
  const stepPatch = (r: Run, step: readonly [number, number]) => {
    const v = r.view;
    if (!inHand(r) || v.carried) { firstPatch(r); return; }
    keyGhost(r, v.gx + step[0], v.gy + step[1]);
    const p = at(v.gx, v.gy);
    say(t.announce.at(p.row, p.col, v.fits) + brings(v), true);
  };
  const takeOrPlant = (r: Run) => {
    if (!inHand(r)) firstPatch(r);
    else if (!r.view.carried) plant(r);
  };
  // a gamepad: the stick or the cross moves the patch, A takes the first one and plants it, B takes the next one
  usePad({
    phase: () => phaseRef.current, pause, resume,
    press: (b, ph) => {
      const r = run.current;
      if (ph !== 'playing' || !r || r.pending || auto.current || drag.current) return;
      sound.unlock();
      const step = PAD_STEP[b];
      if (step) stepPatch(r, step);
      else if (b === 'a') takeOrPlant(r);
      else if (b === 'b') otherPatch(r, 1);
    },
  });

  const onKey = (e: KeyboardEvent) => {
    const ph = phaseRef.current;
    const r = run.current;
    const v = r?.view;
    const holding = !!v && v.slot >= 0 && !v.planting;
    const onButton = e.target instanceof HTMLElement && !!e.target.closest('button');
    // (while a pointer carries a patch the keys leave it be, but for Escape, which puts it back)
    if (ph === 'playing' && r && v && !r.pending && !auto.current && (!drag.current || e.key === 'Escape')) {
      if (e.key === '1' || e.key === '2' || e.key === '3') {
        e.preventDefault();
        const slot = Number(e.key) - 1;
        if (!r.s.tray[slot]) return;
        drag.current = null;
        if (holding && v.slot === slot && !v.carried) { putBack(r); sound.back(); say(t.announce.back, true); }
        else holdByKeys(r, slot);
        return;
      }
      if (e.key === 'Tab' && holding) {
        // Tab goes from one patch to the next while one is in hand; with none in hand it moves the focus as ever
        e.preventDefault();
        otherPatch(r, e.shiftKey ? -1 : 1);
        return;
      }
      const step = ARROWS[e.key];
      if (step) {
        e.preventDefault();
        stepPatch(r, step);
        return;
      }
      if ((e.key === 'Enter' || e.key === ' ') && !onButton) {
        e.preventDefault();
        if (e.repeat) return;
        takeOrPlant(r);
        return;
      }
      if (e.key === 'Escape' && holding) {
        e.preventDefault();
        drag.current = null;
        putBack(r);
        sound.back();
        say(t.announce.back, true);
        return;
      }
    }
    if (e.repeat || (e.key !== 'Escape' && e.key !== 'p' && e.key !== 'P')) return;
    if (ph === 'playing' || ph === 'countdown') { e.preventDefault(); pause(); }
    else if (ph === 'paused') { e.preventDefault(); resume(); }
  };

  /* ---------- the pointer: a drag, or a tap and a tap ---------- */

  const local = (e: PointerEvent<HTMLDivElement>) => ({ x: e.clientX - corner.current.left, y: e.clientY - corner.current.top });

  const fingers = useRef(new Fingers());
  /** The other hand's finger, come down on the plot while the first still rests on its patch. */
  const beside = useRef<{ id: number; x: number; y: number; at: number } | null>(null);
  /** A patch taken by a tap: a tap on the plot plants it there, its middle on the cell tapped. */
  const plantAt = (r: Run, l: BlocksRenderer['layout'], shape: Shape, x: number, y: number) => {
    const v = r.view;
    const o = heldOrigin(l, shape, x, y, false, { x: 0, y: 0 });
    const g = snap(r.s.rows, shape, o.x, o.y);
    if (!g) { sound.nope(); say(t.announce.noFit, true); return; }
    v.gx = g.x; v.gy = g.y; v.fits = true; v.lit = 0;
    plant(r);
  };
  /** The patch lifts at once and follows the pointer from here on. */
  const carry = (r: Run, e: PointerEvent, slot: number, x: number, y: number) => {
    const v = r.view;
    drag.current = { id: e.pointerId, slot, x0: x, y0: y, moved: false, wasHeld: v.slot === slot && !v.carried };
    v.slot = slot; v.holdId++; v.carried = true; v.planting = false;
    v.px = x; v.py = y; v.lifted = e.pointerType === 'touch';
    aim(r);
    sound.take();
  };

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    // a press on a panel's key is that key's (full screen, D-177: the canvas lies under the box and takes no touches, so
    // a press on the garden is on the box itself)
    if (e.target !== e.currentTarget && e.target !== canvas.current) return;
    const r = run.current;
    const l = renderer.current?.layout;
    // (a finger put on a patch during the 3-2-1 and kept there takes it with the first move after „Hai!”: onPointerMove)
    const early = phaseRef.current === 'countdown';
    if ((phaseRef.current !== 'playing' && !early) || !r || !l || r.pending || auto.current) return;
    const box = e.currentTarget.getBoundingClientRect();
    corner.current = { left: box.left, top: box.top };
    const { x, y } = local(e);
    const v = r.view;
    const slot = slotAt(l, x, y);
    const patch = slot >= 0 && !!r.s.tray[slot];
    if (patch) try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* a pointer that is already gone */ }
    if (!fingers.current.press(e)) {
      // another finger has a patch: this one may only take the game from it with a patch of its own (onPointerMove)
      if (!patch) fingers.current.lift(e);
      if (!patch && !early && onPlot(l, x, y)) beside.current = { id: e.pointerId, x: e.clientX, y: e.clientY, at: e.timeStamp };
      return;
    }
    if (early) { if (!patch) fingers.current.lift(e); return; }
    drag.current = null;
    sound.unlock();
    if (patch) { carry(r, e, slot, x, y); return; }
    fingers.current.lift(e);
    const shape = v.slot >= 0 && !v.carried ? shapeIn(r, v.slot) : null;
    if (shape && onPlot(l, x, y)) {
      plantAt(r, l, shape, x, y);
      return;
    }
    // a tap anywhere else puts a patch in hand back
    if (v.slot >= 0) { putBack(r); sound.back(); }
    // and with nothing in hand what grows there, or Ilinca, is glad to be touched
    else if (renderer.current?.pet(r.s, x, y, performance.now())) sound.chuckle();
  };

  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const f = fingers.current.move(e);
    const r = run.current;
    if (!f || !r) return;
    const { x, y } = local(e);
    if (drag.current?.id !== e.pointerId) {
      // the finger that had the game only rested: this one slides, with the patch it came down on
      const l = renderer.current?.layout;
      const slot = l ? slotAt(l, f.x - corner.current.left, f.y - corner.current.top) : -1;
      if (phaseRef.current !== 'playing' || r.pending || slot < 0 || !r.s.tray[slot]) return;
      carry(r, e, slot, x, y);
    }
    const d = drag.current;
    if (!d) return;
    if (!d.moved && Math.hypot(x - d.x0, y - d.y0) > TAP_SLOP) d.moved = true;
    r.view.px = x;
    r.view.py = y;
    aim(r);
  };

  /** A patch carried and let go where it cannot go glides back to its place. */
  const glideBack = (r: Run) => {
    const v = r.view;
    const shape = shapeIn(r, v.slot);
    const rd = renderer.current;
    if (shape && rd && v.carried) {
      const from = { x: 0, y: 0, scale: 1 };
      const now = performance.now();
      rd.carriedAt(v, shape, now, from);
      rd.glideBack(v.slot, shape.index, from.x, from.y, from.scale, now);
    }
    putBack(r);
    sound.back();
  };

  const onPointerUp = (e: PointerEvent<HTMLDivElement>) => {
    const f = fingers.current.lift(e);
    const d = drag.current;
    const r = run.current;
    const other = beside.current;
    if (other?.id === e.pointerId) {
      // one hand takes the patch, the other taps the plot, whichever of the two lifts first
      beside.current = null;
      const l = renderer.current?.layout;
      const shape = r && r.view.slot >= 0 ? shapeIn(r, r.view.slot) : null;
      if (!r || !l || !shape || d?.moved || r.pending || phaseRef.current !== 'playing' || !wobbled(other, e)) return;
      const { x, y } = local(e);
      drag.current = null;
      fingers.current.clear();
      r.view.carried = false;
      plantAt(r, l, shape, x, y);
      return;
    }
    if (!d || e.pointerId !== d.id || !r) return;
    drag.current = null;
    const v = r.view;
    if (phaseRef.current !== 'playing' || v.slot !== d.slot) return;
    const { x, y } = local(e);
    v.px = x; v.py = y;
    aim(r);
    // (a tap may wander a little: let go over no place for it, it was one)
    const drops = d.moved && v.gx >= 0 && v.fits;
    if (!d.moved || (!drops && f && wobbled(f, e))) {
      // a tap on a patch takes it in hand (marked in its place) for a tap on the plot; a second tap puts it back
      if (d.wasHeld) { putBack(r); sound.back(); say(t.announce.back, true); return; }
      v.carried = false; v.gx = -1; v.fits = false; v.lit = v.own = 0; v.bud = -1; v.rev++;
      say(t.announce.inHand(t.patch(shapeIn(r, d.slot)!)), true);
      return;
    }
    if (drops) plant(r);
    else { glideBack(r); say(t.announce.back, true); }
  };

  const onPointerCancel = (e: PointerEvent<HTMLDivElement>) => {
    fingers.current.lift(e);
    if (beside.current?.id === e.pointerId) beside.current = null;
    const d = drag.current;
    const r = run.current;
    if (!d || e.pointerId !== d.id || !r) return;
    drag.current = null;
    glideBack(r);
  };

  // the key listener and the effects below live longer than a render and call the latest of these
  const api = useRef({ newRun, onKey });
  api.current = { newRun, onKey };

  // a new run per attempt (and per level or difficulty); the first shows behind the start panel
  useEffect(() => { api.current.newRun(attempt); }, [attempt, mode, levelId, difficulty, seed]);

  // the keys' numbers in the tray's corners only where there are keys
  useEffect(() => { if (run.current) { run.current.view.keys = !coarse; run.current.view.rev++; } }, [coarse]);

  /* ---------- the board: canvas, palette, size ---------- */

  useBoard(wrap, canvas, (cv, el) => {
    let r: BlocksRenderer;
    try { r = new BlocksRenderer(cv, readPalette(el)); } catch { return null; }
    const retheme = () => r.setPalette(readPalette(el), headingFont(el));
    retheme();
    renderer.current = r;
    return {
      resize: (w, h, dpr, bleed) => {
        r.resize(w, h, dpr, bleed);
        // (a phone turned with a patch under the finger: the board's corner is read again)
        if (drag.current) { const box = el.getBoundingClientRect(); corner.current = { left: box.left, top: box.top }; }
      },
      retheme,
      dispose: () => { renderer.current = null; },
    };
  });

  useEffect(() => { if (renderer.current) renderer.current.reducedMotion = still; }, [still]);

  /** After some quiet seconds with nothing in hand the garden stirs: a patch hops, or a first garden shows one going to its place. */
  const stir = (r: Run, now: number) => {
    const v = r.view;
    if (v.rev !== r.rev || v.slot >= 0) {
      if (r.quiet >= QUIET) renderer.current?.hush();
      r.rev = v.rev; r.quiet = 0;
      return;
    }
    if (++r.quiet < QUIET || (r.quiet - QUIET) % QUIET_AGAIN) return;
    const m = level?.unit === 1 && r.s.placed < SHOW_UNTIL ? botMove(r.s) : null;
    if (m) { renderer.current?.showMove(m.slot, m.x, m.y, now); return; }
    const there = [0, 1, 2].filter((i) => r.s.tray[i]);
    renderer.current?.hopPatch(there[((r.quiet - QUIET) / QUIET_AGAIN) % there.length] ?? 0, now);
  };

  /* ---------- the loop: fixed steps, drawn at the display's rate ---------- */

  useGameLoop({
    clock: () => run.current,
    running: () => phaseRef.current === 'playing' && run.current?.s.status === 'playing',
    covered: () => phaseRef.current === 'intro' || phaseRef.current === 'paused' || phaseRef.current === 'over',
    stepMs: () => STEP_MS,
    step: (now) => {
      const r = run.current!;
      advance(r.s);
      if (auto.current && !r.pending) {
        // the bot takes a patch, shows where it goes for a moment, then plants it, as a child with the keys would
        r.botWait++;
        if (r.view.slot < 0 && r.botWait >= BOT_THINK) {
          const m = botMove(r.s);
          if (m) { holdByKeys(r, m.slot); keyGhost(r, m.x, m.y); }
          r.botWait = 0;
        } else if (r.view.slot >= 0 && r.botWait >= BOT_SHOW) {
          plant(r);
          r.botWait = 0;
        }
      }
      stir(r, now);
      const m = r.pending;
      if (!m) return;
      r.pending = null;
      const ev = place(r.s, m.slot, m.x, m.y);
      putBack(r);
      r.hudDirty = true;
      if (ev.length) { renderer.current?.onEvents(ev, now); handle(ev, r.s, now); }
    },
    ended: () => finish(run.current!),
    after: (now) => {
      const r = run.current!;
      if (r.hudDirty && now - lastHud.current > hudEvery()) {
        lastHud.current = now;
        r.hudDirty = false;
        const next = readHud(r.s);
        setHud((h) => (sameHud(h, next) ? h : next));
      }
    },
    draw: (_alpha, now) => { const r = run.current!; renderer.current?.draw(r.s, r.view, now); },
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

  useEffect(() => {
    const onDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (isTyping(e)) return;
      api.current.onKey(e);
    };
    window.addEventListener('keydown', onDown);
    return () => window.removeEventListener('keydown', onDown);
  }, []);

  // leaving the window or the tab pauses
  usePauseOnLeave(() => pause());

  const exit = () => { setPhase((p) => (p === 'playing' || p === 'countdown' ? 'paused' : p)); onExit(); };
  const next = () => (onNext ? onNext() : onExit());
  const canPause = phase === 'playing' || phase === 'countdown';

  return (
    <GameStage gameId="peticele" bleed className={className} wrapRef={wrap} canvasRef={canvas} boardLabel={boardLabel} said={said}
      boardProps={{ onPointerDown, onPointerMove, onPointerUp, onPointerCancel }}
      hud={(
        <Hud t={t} hud={hud} title={title} hearts={hearts} best={bestScore} muted={muted} still={still} canPause={canPause}
          onPause={pause} onExit={exit} onToggleSound={toggleSound} pauseRef={pauseKey} buddy={{ cheers, won, who: 'ilinca' }}
          callout={callout && phase === 'playing' ? <Callout {...callout} /> : null} />
      )}
      >
      {phase === 'countdown' && <Countdown n={count} t={t} still={still} />}
      {phase === 'intro' && (
        <Intro t={t} locale={locale} level={level} difficulty={level ? undefined : difficulty} best={bestScore} coarse={coarse}
          title={title} boosts={offers} onStart={startFromIntro} onExit={onExit} />
      )}
      {phase === 'paused' && <PauseMenu t={t} onResume={resume} onRestart={restart} onExit={onExit} how={(level ? showsSun(level) : true) && <SunCard t={t} />} />}
      {phase === 'over' && outcome && (
        <Result t={t} outcome={outcome} level={level} title={title} best={bestScore} beds={hud.beds} still={still} goal={hud.goal}
          hasNext={!!onNext} onNext={next} onRetry={restart} onExit={onExit} />
      )}
    </GameStage>
  );
}
