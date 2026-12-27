import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { useSettings } from '@/platform/settings/settingsStore';
import { useReducedMotionSetting } from '@/platform/settings/useReducedMotionSetting';
import { GameStage } from '../../kit/GameStage';
import { headingFont } from '../../kit/palette';
import { hashString } from '../../kit/rng';
import {
  COUNT_FROM, isPauseKey, isTyping, newClock, resultAfter, tellRecord, useAnnouncer, useBoard, useCallout, hudEvery, useCountdown, useGameLoop, useGameSound,
  keepPose, usePauseOnLeave, type LoopClock, type Pose,
} from '../../kit/run';
import { useGameSave } from '../../kit/save';
import { pickBoosts, type GameOutcome, type GameProps, type Phase } from '../../kit/types';
import { boostOffers } from '../../kit/BoostShop';
import { chances } from '../../kit/help';
import { usePad } from '../../kit/gamepad';
import { useHalf } from '../../kit/duel';
import { ShortPress } from '../../kit/shortPress';
import { useCoarsePointer } from '../../kit/useCoarsePointer';
import { useFirstKeys } from '../../kit/firstKeys';
import { botDrive } from '../engine/bot';
import { configForEndless, configFromLevel } from '../engine/config';
import { BOOSTS, HELP_TIME_MS, RIDE, START_X, STEP_MS, applyBoosts, createGame, groundAt, lieAt, powerLeft, press, setPedal, steady, tick } from '../engine/game';
import { levelById } from '../engine/levels';
import { goalProgress, outcomeOf } from '../engine/scoring';
import { ALL_POWERS, type GameState, type HillsEvent } from '../engine/types';
import { readPalette } from '../render/palette';
import { HillsRenderer } from '../render/renderer';
import { STRINGS } from '../strings';
import { EMPTY_HUD, Hud, sameHud, type HudState } from './Hud';
import { Callout, Countdown, Intro, PauseMenu, Result } from './Overlays';
import { Pedals, type Pedal } from './Pedals';
import { SpringKey } from './Springs';
import { HillsSound } from './sound';
import '@/design/ui.css';

/** What the play screen hands the Hills: the shared props (kit/types.ts; `levelId` is one of HILLS_LEVELS). */
export type HillsGameProps = GameProps;

/** A run: the game's state and the loop's clock. */
interface Run extends LoopClock { s: GameState; done: boolean; /** Where the car was a step ago, for the picture between two steps. */ prev: Pose }

/** What a key is: the gas or the brake. */
const KEY_PEDAL: Record<string, Pedal> = {
  ArrowRight: 'gas', d: 'gas', D: 'gas', ArrowUp: 'gas', w: 'gas', W: 'gas',
  ArrowLeft: 'brake', a: 'brake', A: 'brake', ArrowDown: 'brake', s: 'brake', S: 'brake',
};
/** How often the engine's hum beats while the gas is held. */
const HUM_MS = 120;

/** What the Hills keep: whether the child has let the springs go before; until then the hand shows their key. */
const readSave = (raw: unknown): { leapt?: true } => ((raw as { leapt?: unknown } | null)?.leapt === true ? { leapt: true } : {});
/** The hand comes with the first turns wound in a drive, this many times at most. */
const HAND_TIMES = 3;

/** How many bumps a level forgives from the start (D-207): measured with a simulated small child. The third star still asks for none. */
const CHANCES = 1;

/**
 * The Hills („Dealuri”): one game, two modes on one engine. The adventure drives a course to its finish or its count;
 * endless drives until the car turns over and reports the score. The simulation steps 60 times a second
 * (engine/game.ts); the land draws at the display's rate between steps (render/renderer.ts). A pedal works while it is
 * held: the right arrow (or D) is the gas and the left arrow (or A) the brake, as are a finger on the right or the
 * left half of the board and the on-screen pedals. Space or Escape pause; leaving the window pauses; every start and
 * resume counts down 3-2-1.
 */
export function HillsGame({ mode, levelId, difficulty = 'classic', bestScore = 0, boosts, hearts, onOutOfHearts, locale, onExit, onFinish, onNext, seed, autopilot = false, help = 0, className }: HillsGameProps) {
  const t = STRINGS[locale];
  const level = mode === 'adventure' ? levelById(levelId ?? '') : undefined;
  if (mode === 'adventure' && !level) throw new Error(`Hills: unknown level "${levelId}"`);
  const title = level ? level.title[locale] : `${t.modes.endless} · ${t.difficulty[difficulty].name}`;

  const pref = useSettings((s) => s.reducedMotion);
  const still = useReducedMotionSetting(pref);
  const coarse = useCoarsePointer();
  /** This half of the screen, where two play at once (kit/duel.ts); null in every other drive. */
  const half = useHalf();
  const first = useFirstKeys('dealuri', levelId, coarse, autopilot, true);

  const [phase, setPhase] = useState<Phase>('intro');
  const [count, setCount] = useState(3);
  const [hud, setHud] = useState<HudState>(EMPTY_HUD);
  const [outcome, setOutcome] = useState<GameOutcome | null>(null);
  const { callout, shout, calm, clear: clearCallout } = useCallout();
  const { said, say } = useAnnouncer();
  const [boardLabel, setBoardLabel] = useState('');
  const [attempt, setAttempt] = useState(0);
  // Țup in the bar: a hop for each good moment, a celebration for a win
  const [cheers, setCheers] = useState(0);
  const [won, setWon] = useState(false);
  // which pedal is down, for the on-screen pedals' look
  const [down, setDown] = useState<-1 | 0 | 1>(0);
  // the pedal that has put the car up on its tail (or its nose), until it is let go; and how often a drive has said so
  const [ease, setEase] = useState<Pedal | null>(null);
  const eased = useRef(0);
  // the springs (D-285): the turns wound, below zero once they are asked to go; and how often a drive has said they are ready
  const [wound, setWound] = useState(0);
  const told = useRef(0);
  const saidReady = useRef(false);
  const [save, setSave] = useGameSave('dealuri', readSave);

  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const pauseKey = useRef<HTMLButtonElement>(null);
  const renderer = useRef<HillsRenderer | null>(null);
  const run = useRef<Run | null>(null);
  const phaseRef = useRef<Phase>('intro');
  phaseRef.current = phase;
  const auto = useRef(autopilot);
  auto.current = autopilot;
  const { sound, muted, toggleSound } = useGameSound((volume) => new HillsSound(volume));
  // when the bar and the land's description were last refreshed (the loop refreshes them now and then, not every frame)
  const lastHud = useRef(0);
  const lastLabel = useRef(0);
  const lastHum = useRef(0);
  // everything that is held down now: keys by name, fingers on the board by pointer, the on-screen pedals, the gamepad
  const held = useRef({ keys: new Map<string, Pedal>(), fingers: new Map<number, Pedal>(), gas: false, brake: false, pad: null as Pedal | null });

  const goalLabel = level ? t.goalShort(level.goal) : '';
  const countsJumps = level?.goal.kind === 'jumps';

  /* ---------- a run: build it, read it back for the bar ---------- */

  const readHud = (s: GameState): HudState => {
    const g = goalProgress(s);
    return {
      score: s.score,
      acorns: s.acorns,
      goal: g ? { ...g, label: goalLabel } : null,
      combo: s.combo > 1 ? Math.min(5, s.combo) : 0,
      powers: ALL_POWERS.filter((p) => s.power[p] > 0).map((p) => ({ kind: p, left: powerLeft(s, p) })),
      spare: half ? 0 : s.spare,
      timeLeft: s.cfg.timeLimitMs ? Math.max(0, Math.ceil((s.cfg.timeLimitMs - s.timeMs) / 1000)) : null,
    };
  };

  const goalLine = (s: GameState) => {
    const g = goalProgress(s);
    return g ? `${goalLabel} ${g.value} / ${g.max}.` : null;
  };
  const describe = (s: GameState, paused = false) => t.boardLabel({ metres: Math.max(0, Math.floor(s.far - START_X)), score: s.score, goal: goalLine(s), paused });

  const newRun = (n: number) => {
    // a level is the same land on every try (its hills come from its id); an endless drive differs each time
    const runSeed = seed ?? (level ? hashString(level.id) : (Date.now() ^ (n * 0x9e3779b9)) >>> 0);
    const cfg = level ? configFromLevel(level, runSeed) : configForEndless(difficulty, runSeed);
    const s = createGame(cfg);
    if (level) { applyBoosts(s, chances(CHANCES + help)); steady(s, help); }
    if (half) s.spare = 1;
    run.current = { s, ...newClock(), done: false, prev: { x: s.x, y: s.y, a: s.a } };
    renderer.current?.setConfig(cfg);
    first.start();
    setHud(readHud(s));
    setBoardLabel(describe(s));
    setOutcome(null);
    setWon(false);
    setEase(null);
    eased.current = 0;
    setWound(0);
    told.current = 0;
    clearCallout();
    boostCall.current = level && help ? t.steadier : '';
  };

  /* ---------- the pedals: what is held, and which pedal that is ---------- */

  // a tap too short for any step of the loop to see
  const brief = useRef(new ShortPress());
  /** The pedal everything that is held adds up to: the brake wins over the gas. */
  const wanted = (): -1 | 0 | 1 => {
    const h = held.current;
    let gas = h.gas;
    let brake = h.brake;
    for (const p of h.keys.values()) { if (p === 'gas') gas = true; else brake = true; }
    for (const p of h.fingers.values()) { if (p === 'gas') gas = true; else brake = true; }
    if (h.pad === 'gas') gas = true; else if (h.pad) brake = true;
    return brake ? -1 : gas ? 1 : 0;
  };
  /** After anything is pressed or let go: the on-screen pedals show it (the loop hands it to the car each step). */
  const pressed = () => {
    const w = wanted();
    brief.current.change(w);
    if (phaseRef.current !== 'playing') brief.current.clear();
    if (w > 0) first.keys.did('right');
    setDown((d) => (d === w ? d : w));
    setEase((p) => (p && w === (p === 'gas' ? 1 : -1) ? p : null));
  };
  const letGo = () => {
    const h = held.current;
    h.keys.clear(); h.fingers.clear(); h.gas = false; h.brake = false; h.pad = null;
    pressed();
    brief.current.clear();
  };

  /* ---------- events: sound, callouts, announcements ---------- */

  const handle = (events: HillsEvent[], s: GameState) => {
    for (const e of events) {
      switch (e.type) {
        case 'acorn':
          sound.acorn(e.multiplier);
          if (e.golden) sound.golden();
          // every acorn is a right answer: Țup hops
          setCheers((n) => n + 1);
          // the combo's own chip in the band under the bar says the step (x3, x4, x5): no callout beside it
          break;
        case 'power': sound.power(e.power); shout(t.power[e.power].name, 'info'); say(t.announce.power(t.power[e.power].name), true); setCheers((n) => n + 1); break;
        case 'powerEnd': if (e.power === 'balloon') sound.pops(); else sound.fade(); break;
        case 'rainbow': sound.rainbow(); shout(t.rainbow, 'super'); say(t.rainbow, true); setCheers((n) => n + 1); break;
        case 'shieldBreak': {
          const words = !e.spare ? t.shieldBroke : half ? t.steadier : t.shop.chanceUsed;
          sound.shield(); shout(words, e.spare ? 'super' : 'info'); say(words, true); break;
        }
        case 'thud': sound.thud(e.speed); break;
        case 'jump':
          sound.jump();
          setCheers((n) => n + 1);
          // where jumps are the goal each one is called out; elsewhere the number that rises says it
          if (countsJumps) { shout(t.jump, 'gold'); say(t.announce.progress(s.score, goalLine(s))); }
          break;
        case 'rear': {
          // the first times it is said which pedal to let go; after that the pedal, the car and its driver show it
          const pedal: Pedal = e.nose ? 'brake' : 'gas';
          sound.rear();
          // (at the hill that ends an endless run it goes over whatever the child does: no advice then)
          if (e.spent) break;
          if (wanted() === (e.nose ? -1 : 1)) setEase(pedal);
          if (eased.current++ < 2) { shout(t.letGo[pedal], 'danger'); say(t.letGo[pedal], true); }
          break;
        }
        case 'wind':
          sound.wind(e.n);
          // (said twice in a drive; after that the coils and the key show it)
          saidReady.current = told.current++ < 2;
          if (saidReady.current) shout(t.spring.ready, 'gold');
          say(t.spring.ready);
          break;
        case 'leap':
          // („ready” has nothing more to say)
          if (saidReady.current) { saidReady.current = false; clearCallout(); }
          sound.leap(e.n); setCheers((n) => n + 1); break;
        case 'summit': sound.summit(); shout(t.summit, 'gold'); say(t.summit, true); setCheers((n) => n + 1); break;
        case 'saved': sound.saved(); setCheers((n) => n + 1); break;
        case 'crash': sound.crash(); break;
        case 'win': sound.win(); setWon(true); calm(); break;
        case 'lose': if (e.cause === 'time') sound.lose(); break;
        default: break;
      }
    }
    if (events.some((e) => e.type === 'acorn')) say(t.announce.progress(s.score, goalLine(s)));
  };

  const finish = (r: Run) => {
    if (r.done) return;
    r.done = true;
    renderer.current?.ended(r.s.far);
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
  const focusPause = () => window.setTimeout(() => pauseKey.current?.focus({ preventScroll: true }), 0);
  const pause = () => {
    if (phaseRef.current !== 'playing' && phaseRef.current !== 'countdown') return;
    // a key let go while the game is paused or the window is away would never be heard: nothing stays held
    letGo();
    setPhase('paused');
    if (run.current) setBoardLabel(describe(run.current.s, true));
  };
  const resume = () => {
    if (phaseRef.current !== 'paused') return;
    begin();
    focusPause();
  };
  const restart = () => {
    if (mode === 'adventure' && hearts === 0 && onOutOfHearts) { onOutOfHearts(); return; }
    setAttempt((a) => a + 1);
    begin(COUNT_FROM.again);
    focusPause();
  };
  /** The springs are let go: now, or as the wheels come down. */
  const leap = () => {
    const s = run.current?.s;
    if (phaseRef.current !== 'playing' || !s || !press(s)) return false;
    sound.unlock();
    setWound(-s.wound);
    if (!save.leapt && !autopilot) setSave({ leapt: true });
    return true;
  };
  const live = () => phaseRef.current === 'playing' || phaseRef.current === 'countdown';
  /** An on-screen pedal held or let go. */
  const hold = (pedal: Pedal, on: boolean) => {
    if (on && !live()) return;
    if (on) sound.unlock();
    held.current[pedal] = on;
    pressed();
  };

  // the key listener and the effect below live longer than a render and call the latest of these
  const api = useRef({ newRun, pause, resume, pressed, leap });
  api.current = { newRun, pause, resume, pressed, leap };

  // a new run per attempt (and per level or difficulty); the first shows behind the start panel
  useEffect(() => { api.current.newRun(attempt); }, [attempt, mode, levelId, difficulty, seed]);

  /* ---------- the board: canvas, palette, size ---------- */

  useBoard(wrap, canvas, (cv, el) => {
    let r: HillsRenderer;
    try { r = new HillsRenderer(cv, readPalette(el)); } catch { return null; }
    const retheme = () => r.setPalette(readPalette(el), headingFont(el));
    retheme();
    r.stripe = half?.ink ?? null;
    renderer.current = r;
    if (run.current) r.setConfig(run.current.s.cfg);
    return { resize: (w, h, dpr, bleed) => r.resize(w, h, dpr, bleed), retheme, dispose: () => { renderer.current = null; } };
  });

  useEffect(() => { if (renderer.current) renderer.current.reducedMotion = still; }, [still]);

  /* ---------- the loop: fixed steps, drawn at the display's rate ---------- */

  useGameLoop({
    clock: () => run.current,
    running: () => phaseRef.current === 'playing' && run.current?.s.status === 'playing',
    covered: () => phaseRef.current === 'intro' || phaseRef.current === 'paused' || phaseRef.current === 'over',
    stepMs: () => STEP_MS,
    step: (now) => {
      const r = run.current!;
      keepPose(r.prev, r.s.x, r.s.y, r.s.a);
      setPedal(r.s, auto.current ? botDrive(r.s) : Math.sign(brief.current.step()) as -1 | 0 | 1);
      const ev = tick(r.s);
      if (half) {
        const c = r.s;
        // whoever turned over goes on in the same place, in a steadier car: one who holds the gas for good was on the roof every three seconds
        if (!c.spare) steady(c, Math.min(3, (c.calm ?? 0) + 1));
        c.spare = 1;
        half.tell((n) => n.push(c.x, groundAt(c.land, c.x) - RIDE - c.y, c.a - lieAt(c.land, c.x), c.lift ? 1 : 0), c.timeMs < c.safeUntilMs);
      }
      if (ev.length) { renderer.current?.onEvents(ev, r.s, now); handle(ev, r.s); }
      if (renderer.current?.marks.pass(run.current!.s.far - START_X, now)) sound.mark();
      if (renderer.current?.meets(r.s.far, now)) { sound.mark(); shout(t.further, 'info'); say(t.further, true); setCheers((n) => n + 1); }
      tellRecord(run.current!, mode, bestScore, t, { shout, say, cheer: () => setCheers((n) => n + 1), falls: () => { renderer.current?.record(now); sound.record(); } });
    },
    ended: () => finish(run.current!),
    outcome: () => outcomeOf(run.current!.s, bestScore),
    after: (now, steps) => {
      const r = run.current!;
      if (r.s.pedal > 0 && now - lastHum.current > HUM_MS) { lastHum.current = now; sound.engine(r.s.vx); }
      if (steps && now - lastHud.current > hudEvery()) {
        lastHud.current = now;
        const next = readHud(r.s);
        setHud((h) => (sameHud(h, next) ? h : next));
      }
      setWound(r.s.wish ? -r.s.wound : r.s.wound);
      if (now - lastLabel.current > 1500) { lastLabel.current = now; setBoardLabel(describe(r.s)); }
    },
    draw: (alpha, now) => { renderer.current?.draw(run.current!.s, alpha, now, run.current!.prev, half?.ghost()); if (phaseRef.current === 'playing') renderer.current?.first(first.keys, run.current!.s, now); },
  });

  // 3, 2, 1, go
  useCountdown({
    active: phase === 'countdown', count, setCount, sound, go: t.go,
    onGo: (word) => say(word, true),
    onDone: () => {
      if (run.current) run.current.last = 0;
      setPhase('playing');
      if (boostCall.current) { shout(boostCall.current, 'super'); say(level && help ? `${boostCall.current} ${t.easier.given(help)}` : boostCall.current, true); boostCall.current = ''; }
    },
  });

  // keys: right (or D, up, W) holds the gas, left (or A, down, S) the brake; Space/Escape/P pause and resume
  useEffect(() => {
    const onDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (isTyping(e) || half?.mine(e) === false) return;
      const ph = phaseRef.current;
      const pedal = KEY_PEDAL[e.key];
      if (pedal !== undefined && (ph === 'playing' || ph === 'countdown')) {
        e.preventDefault();
        // (a repeat says nothing new, except of a key kept down through a pause: that key is held again)
        if (held.current.keys.has(e.key.toLowerCase())) return;
        sound.unlock();
        held.current.keys.set(e.key.toLowerCase(), pedal);
        // up is the gas like the right arrow, and pressed anew with wound springs it lets them go
        if (e.key === 'ArrowUp' || e.key.toLowerCase() === 'w') api.current.leap();
        api.current.pressed();
        return;
      }
      if (half || !isPauseKey(e)) return;
      if (ph === 'playing' || ph === 'countdown') { e.preventDefault(); api.current.pause(); }
      else if (ph === 'paused') { e.preventDefault(); api.current.resume(); }
    };
    const onUp = (e: KeyboardEvent) => {
      // (by its small letter: with Shift or Caps Lock pressed meanwhile, the key that went down as „d” comes up as „D”)
      if (held.current.keys.delete(e.key.toLowerCase())) api.current.pressed();
    };
    window.addEventListener('keydown', onDown);
    window.addEventListener('keyup', onUp);
    return () => { window.removeEventListener('keydown', onDown); window.removeEventListener('keyup', onUp); };
  }, [sound, half]);

  // a gamepad: the stick or the cross holds a pedal as the arrows do (right or up the gas, left or down the brake), and
  // so do A, the gas, and B, the brake
  const padUp = useRef(false);
  usePad({
    phase: () => phaseRef.current, pause, resume,
    hold: (pad) => {
      // (the stick or the cross pushed up lets the wound springs go, once a push)
      const up = !!pad && pad.y < -0.6;
      if (up && !padUp.current) leap();
      if (up || !pad || pad.y > -0.4) padUp.current = up;
      const pedal = !pad ? null : pad.b || pad.x < -0.5 || pad.y > 0.5 ? 'brake' : pad.a || pad.x > 0.5 || pad.y < -0.5 ? 'gas' : null;
      if (held.current.pad === pedal) return;
      if (pedal) { first.keys.pad(); sound.unlock(); }
      held.current.pad = pedal;
      pressed();
    },
  });

  // leaving the window or the tab pauses
  usePauseOnLeave(() => pause());

  // The board under a finger: the right half is the gas and the left half the brake, for as long as the finger stays
  // down; it may slide from one to the other.
  const fingerPedal = (e: PointerEvent<HTMLDivElement>): Pedal => {
    const box = e.currentTarget.getBoundingClientRect();
    return (e.clientX - box.left) / Math.max(1, box.width) < 0.5 ? 'brake' : 'gas';
  };
  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    // a press on a panel's key is that key's; the board's own is on its canvas, or on the box itself where the canvas
    // lies under it, full screen and untouchable (D-177)
    if (e.target !== canvas.current && e.target !== e.currentTarget) return;
    if (!live()) return;
    // with wound springs, a finger on the car itself lets them go
    const car = run.current?.s.wound ? renderer.current?.carAt() : null;
    if (car) {
      const box = e.currentTarget.getBoundingClientRect();
      if (Math.hypot(e.clientX - box.left - car.x, e.clientY - box.top - car.y) < car.r && leap()) return;
    }
    try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* a pointer that is already gone */ }
    sound.unlock();
    held.current.fingers.set(e.pointerId, fingerPedal(e));
    pressed();
  };
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const was = held.current.fingers.get(e.pointerId);
    if (was === undefined) return;
    const now = fingerPedal(e);
    if (now === was) return;
    held.current.fingers.set(e.pointerId, now);
    pressed();
  };
  const onPointerUp = (e: PointerEvent<HTMLDivElement>) => {
    if (held.current.fingers.delete(e.pointerId)) pressed();
  };

  const exit = () => { setPhase((p) => (p === 'playing' || p === 'countdown' ? 'paused' : p)); onExit(); };
  const next = () => (onNext ? onNext() : onExit());
  const canPause = phase === 'playing' || phase === 'countdown';

  return (
    <GameStage gameId="dealuri" bleed className={className} wrapRef={wrap} canvasRef={canvas} boardLabel={boardLabel} said={said}
      boardProps={{ onPointerDown, onPointerMove, onPointerUp, onPointerCancel: onPointerUp }}
      hud={(
        <Hud t={t} hud={hud} title={title} hearts={hearts} best={bestScore} muted={muted} still={still} canPause={canPause}
          onPause={pause} onExit={exit} onToggleSound={toggleSound} pauseRef={pauseKey} buddy={{ cheers, won }}
          callout={callout && phase === 'playing' ? <Callout {...callout} /> : null} />
      )}>
      {wound !== 0 && canPause && <SpringKey t={t} n={Math.abs(wound)} wish={wound < 0} off={hud.powers.some((p) => p.kind === 'balloon')} hand={!won && !save.leapt && told.current <= HAND_TIMES} coarse={coarse} still={still} onLeap={leap} />}
      {coarse && canPause && <Pedals t={t} held={down} ease={ease} onHold={hold} />}
      {phase === 'countdown' && <Countdown n={count} t={t} still={still} />}
      {phase === 'intro' && (
        <Intro t={t} locale={locale} level={level} seconds={level?.timeLimitSec && level.timeLimitSec + (help * HELP_TIME_MS) / 1000} chances={CHANCES + help} difficulty={level ? undefined : difficulty} best={bestScore} coarse={coarse}
          title={title} boosts={offers} onStart={startFromIntro} onExit={onExit} />
      )}
      {phase === 'paused' && <PauseMenu t={t} onResume={resume} onRestart={restart} onExit={onExit} />}
      {phase === 'over' && outcome && (
        <Result t={t} outcome={outcome} level={level} title={title} best={bestScore} still={still} goal={hud.goal}
          hasNext={!!onNext} onNext={next} onRetry={restart} onExit={onExit} />
      )}
    </GameStage>
  );
}
