import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { useSettings } from '@/platform/settings/settingsStore';
import { useReducedMotionSetting } from '@/platform/settings/useReducedMotionSetting';
import { GameStage } from '../../kit/GameStage';
import { isThere, useHalf } from '../../kit/duel';
import { headingFont } from '../../kit/palette';
import { hashString } from '../../kit/rng';
import {
  COUNT_FROM, isPauseKey, isTyping, newClock, resultAfter, tellRecord, useAnnouncer, useBoard, useCallout, hudEvery, useCountdown, useGameLoop, useGameSound,
  keepPose, usePauseOnLeave, type LoopClock, type Pose,
} from '../../kit/run';
import { pickBoosts, type GameOutcome, type GameProps, type Phase } from '../../kit/types';
import { boostOffers } from '../../kit/BoostShop';
import { chances } from '../../kit/help';
import { usePad } from '../../kit/gamepad';
import { ShortPress } from '../../kit/shortPress';
import { useCoarsePointer } from '../../kit/useCoarsePointer';
import { useFirstKeys } from '../../kit/firstKeys';
import { botThrust } from '../engine/bot';
import { configForEndless, configFromLevel, forTwo } from '../engine/config';
import { BOOSTS, STEP_MS, applyBoosts, createGame, ease, powerLeft, setThrust, tick } from '../engine/game';
import { levelById } from '../engine/levels';
import { goalProgress, outcomeOf } from '../engine/scoring';
import { ALL_POWERS, type GameState, type JetEvent } from '../engine/types';
import { readPalette } from '../render/palette';
import { JetRenderer } from '../render/renderer';
import { STRINGS } from '../strings';
import { EMPTY_HUD, Hud, sameHud, type HudState } from './Hud';
import { Thrusters, type Side } from './Thrusters';
import { Callout, Countdown, Intro, PauseMenu, Result } from './Overlays';
import { JetSound } from './sound';
import '@/design/ui.css';

/** What the play screen hands the Jet Car: the shared props (kit/types.ts; `levelId` is one of JET_LEVELS). */
export type JetGameProps = GameProps;

/** A run: the game's state and the loop's clock. */
interface Run extends LoopClock { s: GameState; done: boolean; /** Where the car was a step ago, for the picture between two steps. */ prev: Pose }

/** What a key or a finger fires: one thruster, or both. */
type Fire = 'left' | 'right' | 'both';
const KEY_FIRE: Record<string, Fire> = {
  ArrowLeft: 'left', a: 'left', A: 'left',
  ArrowRight: 'right', d: 'right', D: 'right',
  ArrowUp: 'both', w: 'both', W: 'both',
};
/** A finger on the board fires the thruster of the side it is on; in the middle fifth, both. */
const zone = (share: number): Fire => (share < 0.4 ? 'left' : share > 0.6 ? 'right' : 'both');

/** How many bumps a level, and the calm endless pace, forgives from the start (D-207, D-208): measured with a simulated small child. The third star still asks for none. */
const CHANCES = 2;

/**
 * The Jet Car („Bolidul”, D-153): one game, two modes on one engine. The adventure drives a road towards its goal;
 * endless runs until a bump and reports the score. The simulation steps 60 times a second (engine/game.ts); the road
 * draws at the display's rate between steps (render/renderer.ts). The two thrusters are held: left and right (arrows,
 * A and D, a finger on that side of the board, or the on-screen keys), and up (or W, or a finger in the middle) for
 * both; Space or Escape pause; leaving the window pauses; every start and resume counts down 3-2-1.
 */
export function JetGame({ mode, levelId, difficulty = 'classic', bestScore = 0, boosts, hearts, onOutOfHearts, locale, onExit, onFinish, onNext, seed, autopilot = false, help = 0, className }: JetGameProps) {
  const t = STRINGS[locale];
  const level = mode === 'adventure' ? levelById(levelId ?? '') : undefined;
  if (mode === 'adventure' && !level) throw new Error(`Jet Car: unknown level "${levelId}"`);
  const title = level ? level.title[locale] : `${t.modes.endless} · ${t.difficulty[difficulty].name}`;

  /** This half of the screen, where two play at once (kit/duel.ts); null in every other run. */
  const half = useHalf();
  const pref = useSettings((s) => s.reducedMotion);
  const still = useReducedMotionSetting(pref);
  const coarse = useCoarsePointer();
  const first = useFirstKeys('bolidul', levelId, coarse, autopilot, true);
  const [firing, setFiring] = useState({ left: false, right: false });
  const [phase, setPhase] = useState<Phase>('intro');
  const [count, setCount] = useState(3);
  const [hud, setHud] = useState<HudState>(EMPTY_HUD);
  const [outcome, setOutcome] = useState<GameOutcome | null>(null);
  const { callout, shout, clear: clearCallout } = useCallout();
  const { said, say } = useAnnouncer();
  const [boardLabel, setBoardLabel] = useState('');
  const [attempt, setAttempt] = useState(0);
  // Martinel in the bar: a hop for each good moment, a celebration for a win
  const [cheers, setCheers] = useState(0);
  const [won, setWon] = useState(false);

  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const pauseKey = useRef<HTMLButtonElement>(null);
  const renderer = useRef<JetRenderer | null>(null);
  const run = useRef<Run | null>(null);
  const phaseRef = useRef<Phase>('intro');
  phaseRef.current = phase;
  const auto = useRef(autopilot);
  auto.current = autopilot;
  const { sound, muted, toggleSound } = useGameSound((volume) => new JetSound(volume));
  // when the bar and the road's description were last refreshed (the loop refreshes them now and then, not every frame)
  const lastHud = useRef(0);
  const lastLabel = useRef(0);
  // everything that is held down now: keys by name, fingers on the board by pointer, the on-screen keys by side, the gamepad
  const held = useRef({ keys: new Map<string, Fire>(), fingers: new Map<number, Fire>(), left: false, right: false, pad: null as Fire | null });

  const goalLabel = level ? t.goalShort(level.goal) : '';

  /* ---------- a run: build it, read it back for the bar ---------- */

  const readHud = (s: GameState): HudState => {
    const g = goalProgress(s);
    return {
      score: s.score,
      berries: s.berries,
      goal: g ? { ...g, label: goalLabel } : null,
      combo: s.combo > 1 ? Math.min(5, s.combo) : 0,
      powers: ALL_POWERS.filter((p) => s.power[p] > 0).map((p) => ({ kind: p, left: powerLeft(s, p) })),
      spare: half ? 0 : s.spare,
      timeLeft: s.cfg.timeLimitMs ? Math.max(0, Math.ceil((s.cfg.timeLimitMs + s.lentMs - s.timeMs) / 1000)) : null,
    };
  };

  const goalLine = (s: GameState) => {
    const g = goalProgress(s);
    return g ? `${goalLabel} ${g.value} / ${g.max}.` : null;
  };
  const describe = (s: GameState, paused = false) => {
    const share = s.y / s.cfg.width;
    return t.boardLabel({ side: share < 0.38 ? 'left' : share > 0.62 ? 'right' : 'middle', score: s.score, goal: goalLine(s), paused });
  };

  /** The bumps this run forgives: on a level, and in endless at the calm pace, where a small child's run ended at once (D-208). */
  const forgiven = level ? CHANCES + help : difficulty === 'calm' ? CHANCES : 0;

  const newRun = (n: number) => {
    // a level is the same road on every try (its gates come from its id); an endless run differs each time
    const runSeed = seed ?? (level ? hashString(level.id) : (Date.now() ^ (n * 0x9e3779b9)) >>> 0);
    const endless = () => { const cfg = configForEndless(difficulty, runSeed); return half ? forTwo(cfg) : cfg; };
    const cfg = level ? configFromLevel(level, runSeed) : endless();
    const s = createGame(cfg);
    applyBoosts(s, chances(forgiven));
    ease(s, help);
    run.current = { s, ...newClock(), done: false, prev: { x: s.dist, y: s.y, a: s.a } };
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

  const handle = (events: JetEvent[], s: GameState) => {
    for (const e of events) {
      switch (e.type) {
        case 'berry':
          if (e.golden) sound.golden(); else sound.berry(e.multiplier);
          // every berry is a right answer: Țup hops
          setCheers((n) => n + 1);
          // the combo's own chip in the band under the bar says the step (x3, x4, x5): no callout beside it
          break;
        case 'power': sound.power(e.power); shout(t.power[e.power].name, 'info'); say(t.announce.power(t.power[e.power].name), true); setCheers((n) => n + 1); break;
        case 'powerEnd': sound.fade(); break;
        case 'splash': sound.splash(e.multiplier); setCheers((n) => n + 1); break;
        case 'star': sound.star(e.multiplier); break;
        case 'starRoad': sound.starRoad(); shout(t.starRoad, 'super'); say(t.starRoad, true); setCheers((n) => n + 1); break;
        case 'shieldBreak': {
          const words = half && e.spare ? t.shop.chanceUsed : e.calmer ? t.calmer : e.first ? t.firstFree : e.spare ? t.shop.chanceUsed : t.shieldBroke;
          sound.shield(); shout(words, e.spare ? 'super' : 'info'); say(words, true); break;
        }
        case 'gate': sound.gate(); break;
        case 'kerb': sound.kerb(); break;
        case 'crash': sound.crash(); break;
        case 'win': sound.win(); setWon(true); break;
        case 'lose': if (e.cause === 'time') sound.lose(); break;
        default: break;
      }
    }
    if (events.some((e) => e.type === 'berry')) say(t.announce.progress(s.score, goalLine(s)));
  };

  const finish = (r: Run) => {
    if (r.done) return;
    r.done = true;
    renderer.current?.ended(r.s.dist);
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
    // nothing stays held across a pause: a key let go while the menu is up would never be seen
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
  const live = () => phaseRef.current === 'playing' || phaseRef.current === 'countdown';
  // a tap too short for any step of the loop to see
  const brief = useRef(new ShortPress());
  /** Which thrusters everything that is held adds up to. */
  const wanted = () => {
    const h = held.current;
    let left = h.left;
    let right = h.right;
    for (const f of [...h.keys.values(), ...h.fingers.values(), ...(h.pad ? [h.pad] : [])]) {
      if (f !== 'right') left = true;
      if (f !== 'left') right = true;
    }
    return { left, right };
  };
  /** After anything is pressed or let go: the on-screen keys show it (the loop hands it to the car each step). */
  const pressed = () => {
    const w = wanted();
    brief.current.change((w.left ? 1 : 0) | (w.right ? 2 : 0));
    if (phaseRef.current !== 'playing') brief.current.clear();
    if (w.left || w.right) first.keys.did(w.left === w.right ? 'both' : w.left ? 'left' : 'right');
    setFiring((f) => {
      if (f.left === w.left && f.right === w.right) return f;
      if ((w.left && !f.left) || (w.right && !f.right)) sound.thrust(w.left && w.right ? 'both' : w.left && !f.left ? 'left' : 'right');
      return w;
    });
  };
  const letGo = () => {
    const h = held.current;
    h.keys.clear(); h.fingers.clear(); h.left = false; h.right = false; h.pad = null;
    pressed();
    brief.current.clear();
  };
  /** An on-screen key held or let go. */
  const hold = (side: Side, on: boolean) => {
    if (on && !live()) return;
    if (on) sound.unlock();
    held.current[side] = on;
    pressed();
  };

  // the key listener and the effect below live longer than a render and call the latest of these
  const api = useRef({ newRun, pause, resume, pressed });
  api.current = { newRun, pause, resume, pressed };

  // a new run per attempt (and per level or difficulty); the first shows behind the start panel
  useEffect(() => { api.current.newRun(attempt); }, [attempt, mode, levelId, difficulty, seed]);

  /* ---------- the board: canvas, palette, size ---------- */

  useBoard(wrap, canvas, (cv, el) => {
    let r: JetRenderer;
    try { r = new JetRenderer(cv, readPalette(el)); } catch { return null; }
    const retheme = () => r.setPalette(readPalette(el), headingFont(el));
    retheme();
    r.ink = half?.ink ?? null;
    renderer.current = r;
    r.onNear = () => sound.near();
    if (run.current) r.setConfig(run.current.s.cfg);
    return { resize: (w, h, dpr, bleed) => r.resize(w, h, dpr, bleed), retheme, dispose: () => { renderer.current = null; } };
  });

  useEffect(() => { if (renderer.current) renderer.current.reducedMotion = still; }, [still]);

  /* ---------- the loop: fixed steps, drawn at the display's rate ---------- */

  useGameLoop({
    clock: () => run.current,
    // (on the first level the game waits, the hint up, for a child who only looks)
    running: () => phaseRef.current === 'playing' && run.current?.s.status === 'playing' && !first.keys.waits,
    covered: () => phaseRef.current === 'intro' || phaseRef.current === 'paused' || phaseRef.current === 'over',
    stepMs: () => STEP_MS,
    step: (now) => {
      const r = run.current!;
      keepPose(r.prev, r.s.dist, r.s.y, r.s.a);
      const fire = brief.current.step();
      const bot = auto.current ? botThrust(r.s) : null;
      setThrust(r.s, bot ? bot.left : (fire & 1) > 0, bot ? bot.right : fire > 1);
      const ev = tick(r.s);
      // (whoever runs into a barrier drives on in the same place)
      if (half) { r.s.spare = 1; half.tell((n) => n.push(r.s.dist, r.s.y, r.s.a), r.s.timeMs < r.s.safeUntilMs); }
      if (ev.length) { renderer.current?.onEvents(ev, r.s, now); handle(ev, r.s); }
      if (renderer.current?.marks.pass(run.current!.s.dist, now)) sound.mark();
      if (renderer.current?.meets(r.s.dist, now)) { sound.mark(); shout(t.further, 'info'); say(t.further, true); setCheers((n) => n + 1); }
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
    draw: (alpha, now) => { renderer.current?.draw(run.current!.s, alpha, now, run.current!.prev, half?.ghost()); if (phaseRef.current === 'playing') renderer.current?.first(first.keys, run.current!.s, now); },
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

  // keys: left and right (arrows, A and D) hold a thruster each, up (or W) both; Space/Escape/P pause and resume
  useEffect(() => {
    const onDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (isTyping(e) || half?.mine(e) === false) return;
      const ph = phaseRef.current;
      const fire = KEY_FIRE[e.key];
      if (fire !== undefined && (ph === 'playing' || ph === 'countdown')) {
        e.preventDefault();
        // (a repeat says nothing new, except of a key kept down through a pause: that key is held again)
        if (held.current.keys.has(e.key.toLowerCase())) return;
        sound.unlock();
        held.current.keys.set(e.key.toLowerCase(), fire);
        api.current.pressed();
        return;
      }
      if (!isPauseKey(e)) return;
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

  // a gamepad: the stick or the cross fires as the arrows do (a side one thruster, up both) and A fires both, for as
  // long as they are held
  usePad({
    phase: () => phaseRef.current, pause, resume,
    hold: (pad) => {
      const fire = !pad ? null : pad.a || pad.y < -0.5 ? 'both' : pad.x < -0.5 ? 'left' : pad.x > 0.5 ? 'right' : null;
      if (held.current.pad === fire) return;
      if (fire) { first.keys.pad(); sound.unlock(); }
      held.current.pad = fire;
      pressed();
    },
  });

  // leaving the window or the tab pauses
  usePauseOnLeave(() => pause());

  // The board under a finger: each finger fires the thruster of the side it is on (both in the middle) for as long as
  // it stays down, and may slide from one side to the other. Two thumbs, one on each side, push the car on.
  const fingerFire = (e: PointerEvent<HTMLDivElement>): Fire => {
    const box = e.currentTarget.getBoundingClientRect();
    return zone((e.clientX - box.left) / Math.max(1, box.width));
  };
  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    // a press on a panel's key is that key's: only the picture's own (full screen it lets touches through to the box
    // itself, D-177)
    if (e.target !== e.currentTarget && e.target !== canvas.current) return;
    if (!live()) return;
    try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* a pointer that is already gone */ }
    sound.unlock();
    // (a finger whose lift was never heard fires no longer than to the next touch)
    for (const id of held.current.fingers.keys()) if (!isThere(id, e.currentTarget)) held.current.fingers.delete(id);
    held.current.fingers.set(e.pointerId, fingerFire(e));
    pressed();
  };
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const was = held.current.fingers.get(e.pointerId);
    if (was === undefined) return;
    const now = fingerFire(e);
    if (now === was) return;
    held.current.fingers.set(e.pointerId, now);
    pressed();
  };
  const onPointerUp = (e: PointerEvent<HTMLDivElement>) => {
    if (held.current.fingers.delete(e.pointerId)) pressed();
  };
  const onPointerCancel = onPointerUp;

  const exit = () => { setPhase((p) => (p === 'playing' || p === 'countdown' ? 'paused' : p)); onExit(); };
  const next = () => (onNext ? onNext() : onExit());
  const canPause = phase === 'playing' || phase === 'countdown';

  return (
    <GameStage gameId="bolidul" bleed className={className} wrapRef={wrap} canvasRef={canvas} boardLabel={boardLabel} said={said}
      boardProps={{ onPointerDown, onPointerMove, onPointerUp, onPointerCancel }}
      hud={(
        <Hud t={t} hud={hud} title={title} hearts={hearts} best={bestScore} muted={muted} still={still} canPause={canPause}
          onPause={pause} onExit={exit} onToggleSound={toggleSound} pauseRef={pauseKey} buddy={{ cheers, won, who: 'martinel' }}
          callout={callout && phase === 'playing' ? <Callout {...callout} /> : null} />
      )}
      >
      {coarse && canPause && <Thrusters t={t} firing={firing} onHold={hold} />}
      {phase === 'countdown' && <Countdown n={count} t={t} still={still} />}
      {phase === 'intro' && (
        <Intro t={t} locale={locale} level={level} chances={forgiven} difficulty={level ? undefined : difficulty} best={bestScore} coarse={coarse}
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
