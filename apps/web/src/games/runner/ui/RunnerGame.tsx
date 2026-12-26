import { useEffect, useLayoutEffect, useRef, useState, type PointerEvent } from 'react';
import { useSettings } from '@/platform/settings/settingsStore';
import { useReducedMotionSetting } from '@/platform/settings/useReducedMotionSetting';
import { GameStage } from '../../kit/GameStage';
import { headingFont } from '../../kit/palette';
import { hashString } from '../../kit/rng';
import {
  COUNT_FROM, focusBoard, isTyping, newClock, resultAfter, tellRecord, useAnnouncer, useBoard, useCallout, hudEvery, useCountdown, useGameLoop, useGameSound,
  keepPose, usePauseOnLeave, type LoopClock, type Pose,
} from '../../kit/run';
import { pickBoosts, type GameOutcome, type GameProps, type Phase } from '../../kit/types';
import { boostOffers } from '../../kit/BoostShop';
import { chances } from '../../kit/help';
import { usePad, type PadButton } from '../../kit/gamepad';
import { useHalf } from '../../kit/duel';
import { useCoarsePointer } from '../../kit/useCoarsePointer';
import { useFirstKeys } from '../../kit/firstKeys';
import { useKeyRoom, type KeyZones } from '../../kit/overKeys';
import { botActs } from '../engine/bot';
import { UNIT_FRUIT, configForEndless, configFromLevel } from '../engine/config';
import { ENDLESS } from '../engine/config';
import { BOOSTS, STEP_MS, act, applyBoosts, createGame, powerLeft, safe, tick } from '../engine/game';
import { levelById } from '../engine/levels';
import { goalProgress, outcomeOf } from '../engine/scoring';
import { ALL_POWERS, type Action, type GameState, type ObstacleKind, type RunnerEvent } from '../engine/types';
import { readPalette } from '../render/palette';
import { RunnerRenderer, pathTakesKeys } from '../render/renderer';
import { STRINGS } from '../strings';
import { RUNNERS, readRunner, saveRunner, type RunnerId } from '../who';
import { EMPTY_HUD, Hud, sameHud, type HudState } from './Hud';
import { Keys } from './Keys';
import { Callout, Countdown, Intro, PauseMenu, Result } from './Overlays';
import { RunnerSound } from './sound';
import '@/design/ui.css';

/** What the play screen hands the Dash: the shared props (kit/types.ts; `levelId` is one of RUNNER_LEVELS). */
export type RunnerGameProps = GameProps;

/** A run: the game's state and the loop's clock. */
interface Run extends LoopClock {
  s: GameState;
  done: boolean;
  /** Where the runner was a step ago (across, up, and along the path as `a`) and how low, for the picture between two steps. */
  prev: Pose;
  prevDuck: number;
}

/** The keys that steer: the arrows and WASD; Space jumps too. (Escape or P pause: Space is the game's own key here.) */
const KEY_ACT: Record<string, Action> = {
  ArrowLeft: 'left', a: 'left', A: 'left',
  ArrowRight: 'right', d: 'right', D: 'right',
  ArrowUp: 'jump', w: 'jump', W: 'jump', ' ': 'jump', Spacebar: 'jump',
  ArrowDown: 'slide', s: 'slide', S: 'slide',
};
const PAD_ACT: Partial<Record<PadButton, Action>> = { left: 'left', right: 'right', up: 'jump', a: 'jump', down: 'slide', b: 'slide' };

/** A press shorter than this that moved less than this is a tap, not a swipe that did not come off. */
const TAP_MS = 260;
const TAP_PX = 9;

/**
 * The Dash („Goana”, D-165): one game, two modes on one engine. The adventure runs a path towards its goal; endless
 * runs until the last stumble and reports the score. The simulation steps 60 times a second (engine/game.ts); the
 * path is drawn flat on a 2D canvas at the display's rate between steps (render/renderer.ts, D-167). Left and right change lane, up jumps,
 * down slides: the arrows or WASD, a swipe anywhere on the path, or the on-screen keys. Escape or P pause; leaving the
 * window pauses; every start and resume counts down 3-2-1. Before the start the child picks who runs.
 */
export function RunnerGame({ mode, levelId, difficulty = 'classic', bestScore = 0, boosts, hearts, onOutOfHearts, locale, onExit, onFinish, onNext, seed, autopilot = false, help = 0, className }: RunnerGameProps) {
  const t = STRINGS[locale];
  const level = mode === 'adventure' ? levelById(levelId ?? '') : undefined;
  if (mode === 'adventure' && !level) throw new Error(`The Dash: unknown level "${levelId}"`);
  const title = level ? level.title[locale] : `${t.modes.endless} · ${t.difficulty[difficulty].name}`;
  const fruit = level ? UNIT_FRUIT[level.unit] : ENDLESS[difficulty].fruit;

  const pref = useSettings((s) => s.reducedMotion);
  const still = useReducedMotionSetting(pref);
  const coarse = useCoarsePointer();
  const first = useFirstKeys('goana', levelId, coarse, autopilot);
  const half = useHalf();
  const [phase, setPhase] = useState<Phase>('intro');
  const [count, setCount] = useState(3);
  const [hud, setHud] = useState<HudState>(EMPTY_HUD);
  const [outcome, setOutcome] = useState<GameOutcome | null>(null);
  const { callout, shout, clear: clearCallout } = useCallout();
  const { said, say } = useAnnouncer();
  const [boardLabel, setBoardLabel] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [who, setWho] = useState<RunnerId>(() => RUNNERS.find((r) => r === half?.friend) ?? readRunner());
  // the runner in the bar: a hop for each good moment, a celebration for a win
  const [cheers, setCheers] = useState(0);
  const [won, setWon] = useState(false);

  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  // The four keys lie over the board's lower corners where the path, at this size, fits between them and gains by it
  // (D-195; a tablet held upright): the board is then the whole stage, and the renderer keeps the path out of the
  // corners. Elsewhere the keys stand outside the board as before.
  const room = useKeyRoom(wrap, 2, 2, coarse);
  const over = !!room && pathTakesKeys(room);
  const clear = useRef<KeyZones | null>(null);
  clear.current = over ? room.zones : null;
  const pauseKey = useRef<HTMLButtonElement>(null);
  const renderer = useRef<RunnerRenderer | null>(null);
  const run = useRef<Run | null>(null);
  const phaseRef = useRef<Phase>('intro');
  phaseRef.current = phase;
  const whoRef = useRef(who);
  whoRef.current = who;
  const auto = useRef(autopilot);
  auto.current = autopilot;
  // what the bot asks for in a step (one list, emptied each step)
  const asked = useRef<Action[]>([]);
  const { sound, muted, toggleSound } = useGameSound((volume) => new RunnerSound(volume));
  // when the bar and the path's description were last refreshed (the loop refreshes them now and then, not every frame)
  const lastHud = useRef(0);
  const lastLabel = useRef(0);

  const goalLabel = level ? t.goalShort(level.goal, fruit) : '';

  /* ---------- a run: build it, read it back for the bar ---------- */

  const readHud = (s: GameState): HudState => {
    const g = goalProgress(s);
    return {
      score: s.score,
      fruits: s.fruits,
      lives: s.lives,
      // (where two play at once the chances have no end, and none are shown)
      maxLives: half ? 0 : s.cfg.lives + s.bonusLives,
      goal: g ? { ...g, label: goalLabel } : null,
      combo: s.combo > 1 ? s.combo : 0,
      powers: ALL_POWERS.filter((p) => s.power[p] > 0).map((p) => ({ kind: p, left: powerLeft(s, p) })),
      timeLeft: s.cfg.timeLimitMs ? Math.max(0, Math.ceil((s.cfg.timeLimitMs - s.timeMs) / 1000)) : null,
    };
  };

  const goalLine = (s: GameState) => {
    const g = goalProgress(s);
    return g ? `${goalLabel} ${g.value} / ${g.max}.` : null;
  };
  /** The path in words: who runs and where, and the next row with what lies in each of its lanes. */
  const describe = (s: GameState, paused = false) => {
    let row = 0;
    for (const o of s.obstacles) if (!o.passed && o.z > s.dist && (row === 0 || o.row < row)) row = o.row;
    let next: { metres: number; things: Array<{ kind: ObstacleKind; lane: number }> } | null = null;
    if (row) {
      const things = s.obstacles.filter((o) => o.row === row).map((o) => ({ kind: o.kind, lane: o.span === 3 || o.kind === 'hog' ? -1 : o.lane, z: o.z }));
      things.sort((a, b) => a.lane - b.lane);
      next = { metres: Math.max(1, Math.round(Math.min(...things.map((th) => th.z)) - s.dist)), things };
    }
    return t.boardLabel({ who: whoRef.current, lane: s.lane, next, score: s.score, goal: goalLine(s), paused });
  };

  const newRun = (n: number) => {
    // a level is the same path on every try (its rows come from its id); an endless run differs each time
    const runSeed = seed ?? (level ? hashString(level.id) : (Date.now() ^ (n * 0x9e3779b9)) >>> 0);
    const cfg = level ? configFromLevel(level, runSeed) : configForEndless(difficulty, runSeed);
    const s = createGame(cfg);
    if (level && help) applyBoosts(s, chances(help));
    run.current = { s, ...newClock(), done: false, prev: { x: s.x, y: s.y, a: s.dist }, prevDuck: 0 };
    renderer.current?.setConfig(cfg);
    first.start();
    setHud(readHud(s));
    setBoardLabel(describe(s));
    setOutcome(null);
    setWon(false);
    clearCallout();
    boostCall.current = level && help ? t.easier.given(help) : '';
  };

  /* ---------- events: sound, callouts, announcements ---------- */

  const handle = (events: RunnerEvent[], s: GameState) => {
    let gathered = false;
    for (const e of events) {
      switch (e.type) {
        case 'item':
          if (e.golden) sound.golden(); else sound.item(s.streak);
          gathered = true;
          break;
        case 'power': sound.power(e.power); shout(t.power[e.power].name, 'info'); say(t.announce.power(t.power[e.power].name), true); setCheers((n) => n + 1); break;
        case 'powerEnd': sound.fade(); break;
        case 'shieldBreak': sound.shield(); shout(t.shieldBroke, 'info'); say(t.shieldBroke, true); break;
        case 'stumble':
          if (s.status === 'playing') { const words = half ? t.shop.chanceUsed : t.stumbled(s.lives); sound.stumble(); shout(words, half ? 'info' : 'danger'); say(words, true); } else sound.crash();
          break;
        case 'feast': sound.feast(); shout(t.feast, 'super'); say(t.feast, true); setCheers((n) => n + 1); break;
        case 'jump': sound.jump(); break;
        case 'land': sound.land(); break;
        case 'slide': sound.slide(); break;
        case 'lane': sound.lane(); break;
        case 'edge': sound.knock(); break;
        case 'splash': sound.splash(); break;
        case 'win': sound.win(); setWon(true); break;
        case 'lose': if (e.cause === 'time') sound.lose(); break;
        default: break;
      }
    }
    if (gathered) {
      // the friend in the bar hops for what was gathered (once a step, however many it was)
      setCheers((n) => n + 1);
      say(t.announce.progress(s.score, goalLine(s)));
    }
  };

  const finish = (r: Run) => {
    if (r.done) return;
    r.done = true;
    const o = outcomeOf(r.s, bestScore);
    setHud({ ...readHud(r.s), combo: 0, powers: [] });
    onFinish(o);
    resultAfter(r.s.status === 'won', () => {
      if (run.current !== r) return;
      setOutcome(o);
      setPhase('over');
    });
  };

  /* ---------- phases and input ---------- */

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
    setPhase('paused');
    if (run.current) setBoardLabel(describe(run.current.s, true));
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
  /** What a key, a swipe or an on-screen key asks of the runner: while the path is live, and the very next step does it. In the 3-2-1 a lane is kept for the first step; a jump or a slide only once it says „Hai!”, or it would be long over by then. */
  const press = (a: Action) => {
    const kept = phaseRef.current === 'countdown' && (count === 0 || a === 'left' || a === 'right');
    if ((phaseRef.current !== 'playing' && !kept) || !run.current) return;
    sound.unlock();
    // (nothing moves yet, so a child asks for the same lane again: the last one asked for is the one meant)
    if (phaseRef.current === 'countdown' && (a === 'left' || a === 'right')) run.current.s.queue = run.current.s.queue.filter((q) => q !== 'left' && q !== 'right');
    act(run.current.s, a);
    if (a === 'left' || a === 'right') first.keys.did(a);
  };
  const pick = (r: RunnerId) => {
    setWho(r);
    saveRunner(r);
    renderer.current?.setRunner(r);
  };

  // the key listener and the effect below live longer than a render and call the latest of these
  const api = useRef({ newRun, pause, resume, press });
  api.current = { newRun, pause, resume, press };

  // a new run per attempt (and per level or difficulty); the first shows behind the start panel
  useEffect(() => { api.current.newRun(attempt); }, [attempt, mode, levelId, difficulty, seed]);

  /* ---------- the board: canvas, palette, size ---------- */

  useBoard(wrap, canvas, (cv, el) => {
    let r: RunnerRenderer;
    // (no 2D canvas, as in a test's make-believe browser: the board stays blank and the rest of the game still works)
    try { r = new RunnerRenderer(cv, readPalette(el)); } catch { return null; }
    const retheme = () => r.setPalette(readPalette(el), headingFont(el));
    retheme();
    renderer.current = r;
    r.onNear = () => sound.near();
    r.onClock = (i) => sound.clock(i);
    r.setRunner(whoRef.current);
    r.greeting = phaseRef.current === 'intro';
    if (run.current) r.setConfig(run.current.s.cfg);
    return { resize: (w, h, dpr, bleed) => { r.setClear(clear.current); r.resize(w, h, dpr, bleed); }, retheme, dispose: () => { renderer.current = null; r.dispose(); } };
  });
  useLayoutEffect(() => { renderer.current?.setClear(clear.current); }, [over, room]);

  useEffect(() => { if (renderer.current) renderer.current.reducedMotion = still; }, [still]);
  // before the start the friend looks at the child; with the start it turns to the path
  useEffect(() => { if (renderer.current) renderer.current.greeting = phase === 'intro'; }, [phase]);

  /* ---------- the loop: fixed steps, drawn at the display's rate ---------- */

  useGameLoop({
    clock: () => run.current,
    running: () => phaseRef.current === 'playing' && run.current?.s.status === 'playing',
    covered: () => phaseRef.current === 'intro' || phaseRef.current === 'paused' || phaseRef.current === 'over',
    stepMs: () => STEP_MS,
    step: (now) => {
      const r = run.current!;
      keepPose(r.prev, r.s.x, r.s.y, r.s.dist);
      r.prevDuck = r.s.duck;
      if (auto.current) {
        asked.current.length = 0;
        for (const a of botActs(r.s, asked.current)) act(r.s, a);
      }
      const ev = tick(r.s);
      if (ev.length) { renderer.current?.onEvents(ev, r.s); handle(ev, r.s); }
      if (renderer.current?.marks.pass(run.current!.s.dist, now)) sound.mark();
      if (half) { r.s.lives = 2; half.tell((n) => n.push(r.s.x, r.s.y, r.s.dist, r.s.duck, RUNNERS.indexOf(whoRef.current)), safe(r.s)); }
      tellRecord(run.current!, mode, bestScore, t, { shout, say, cheer: () => setCheers((n) => n + 1), falls: () => { renderer.current?.record(now); sound.record(); } });
    },
    ended: () => finish(run.current!),
    after: (now, steps) => {
      const r = run.current!;
      if (steps && now - lastHud.current > hudEvery()) {
        lastHud.current = now;
        const next = readHud(r.s);
        setHud((h) => (sameHud(h, next) ? h : next));
      }
      if (now - lastLabel.current > 1500) { lastLabel.current = now; setBoardLabel(describe(r.s)); }
    },
    draw: (alpha, now) => { const r = run.current!; renderer.current?.draw(r.s, alpha, now, r.prev, r.prevDuck, half?.ghost()); if (phaseRef.current === 'playing') renderer.current?.first(first.keys, r.s, now); },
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

  // keys: the arrows and WASD steer, Space jumps; Escape or P pause and resume. A press acts on the way down, once.
  useEffect(() => {
    const onDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (isTyping(e) || half?.mine(e) === false) return;
      const ph = phaseRef.current;
      const a = KEY_ACT[e.key];
      if (a && (ph === 'playing' || ph === 'countdown')) {
        // (Space or Enter on a focused button keep their own meaning there: they press that button)
        if (e.key === ' ' && e.target instanceof HTMLElement && e.target.closest('button')) return;
        e.preventDefault();
        if (e.repeat) return; // a held key is one press
        api.current.press(a);
        return;
      }
      if (e.repeat || (e.key !== 'Escape' && e.key !== 'p' && e.key !== 'P')) return;
      if (ph === 'playing' || ph === 'countdown') { e.preventDefault(); api.current.pause(); }
      else if (ph === 'paused') { e.preventDefault(); api.current.resume(); }
    };
    window.addEventListener('keydown', onDown);
    return () => window.removeEventListener('keydown', onDown);
  }, [half]);

  // a gamepad: the stick or the cross steers, jumps and slides as the arrows do; A jumps, B slides
  usePad({ phase: () => phaseRef.current, pause, resume, press: (b) => { const a = PAD_ACT[b]; if (a) { first.keys.pad(); press(a); } } });

  // leaving the window or the tab pauses
  usePauseOnLeave(() => pause());

  /*
   * A finger (or the mouse) on the path: a swipe is known while the finger still moves, as soon as it has gone a
   * short way (about a twentieth of the board, 14 to 26 px), not when it lifts. Then the swipe starts again from where
   * the finger is, so one stroke can go on to a second thing (right, then up); the same way again needs a longer
   * stroke, so a quick flick is one lane, never two. Any other way counts from the farthest the finger went that way.
   */
  // (each finger is followed on its own, so a palm that lands does not take the swipe from the one that steers)
  const swipes = useRef(new Map<number, { x: number; y: number; fx: number; fy: number; last: Action | null; at: number }>());
  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    // a press on a panel's key is that key's: only the picture's own (full screen it lets touches through to the box
    // itself, D-177)
    if (e.target !== e.currentTarget && e.target !== canvas.current) return;
    swipes.current.set(e.pointerId, { x: e.clientX, y: e.clientY, fx: e.clientX, fy: e.clientY, last: null, at: e.timeStamp });
    try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* a pointer that is already gone */ }
  };
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const sw = swipes.current.get(e.pointerId);
    if (!sw) return;
    const { clientX: x, clientY: y } = e;
    const box = e.currentTarget;
    const least = Math.min(26, Math.max(14, Math.min(box.clientWidth, box.clientHeight) * 0.05));
    /** How far on the same way as last time, from a place. */
    const on = (x0: number, y0: number) => (sw.last === 'right' ? x - x0 : sw.last === 'left' ? x0 - x : sw.last === 'slide' ? y - y0 : sw.last ? y0 - y : 0);
    if (on(sw.fx, sw.fy) > 0) { sw.fx = x; sw.fy = y; }
    const dx = x - sw.fx;
    const dy = y - sw.fy;
    const again = on(sw.x, sw.y) >= least * 2.6;
    if (!again && Math.max(Math.abs(dx), Math.abs(dy)) < least) return;
    const a: Action = again ? sw.last! : Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'slide' : 'jump';
    press(a);
    sw.x = sw.fx = x;
    sw.y = sw.fy = y;
    sw.last = a;
  };
  const onPointerEnd = (e: PointerEvent<HTMLDivElement>) => { swipes.current.delete(e.pointerId); };
  /** A quick tap, no swipe: a lane towards where it landed, as on the Highway; on the runner's own lane, a jump. */
  const onPointerUp = (e: PointerEvent<HTMLDivElement>) => {
    const sw = swipes.current.get(e.pointerId);
    onPointerEnd(e);
    const r = renderer.current;
    if (!sw || sw.last || !r || !run.current || e.timeStamp - sw.at > TAP_MS || Math.hypot(e.clientX - sw.x, e.clientY - sw.y) > TAP_PX) return;
    const off = e.clientX - e.currentTarget.getBoundingClientRect().left - r.laneX(run.current.s.lane);
    press(Math.abs(off) < (r.laneX(1) - r.laneX(0)) / 2 ? 'jump' : off < 0 ? 'left' : 'right');
  };

  const exit = () => { setPhase((p) => (p === 'playing' || p === 'countdown' ? 'paused' : p)); onExit(); };
  const next = () => (onNext ? onNext() : onExit());
  const canPause = phase === 'playing' || phase === 'countdown';

  return (
    <GameStage gameId="goana" bleed className={className} wrapRef={wrap} canvasRef={canvas} boardLabel={boardLabel} said={said}
      boardProps={{ onPointerDown, onPointerMove, onPointerUp, onPointerCancel: onPointerEnd }}
      hud={(
        <Hud t={t} hud={hud} fruit={fruit} title={title} hearts={hearts} best={bestScore} muted={muted} still={still} canPause={canPause}
          onPause={pause} onExit={exit} onToggleSound={toggleSound} pauseRef={pauseKey} buddy={{ cheers, won, who }}
          callout={callout && phase === 'playing' ? <Callout {...callout} /> : null} />
      )}
      controlsAt={over ? 'over' : 'split'} controls={coarse && phase !== 'intro' && phase !== 'over' && <Keys t={t} onAct={press} over={over} />}>
      {phase === 'countdown' && <Countdown n={count} t={t} still={still} />}
      {phase === 'intro' && (
        <Intro t={t} locale={locale} level={level} fruit={fruit} difficulty={level ? undefined : difficulty} best={bestScore} coarse={coarse}
          who={who} onPick={pick} title={title} boosts={offers} onStart={startFromIntro} onExit={onExit} />
      )}
      {phase === 'paused' && <PauseMenu t={t} onResume={resume} onRestart={restart} onExit={onExit} />}
      {phase === 'over' && outcome && (
        <Result t={t} outcome={outcome} level={level} fruit={fruit} title={title} best={bestScore} who={who} still={still} goal={hud.goal}
          hasNext={!!onNext} onNext={next} onRetry={restart} onExit={onExit} />
      )}
    </GameStage>
  );
}
