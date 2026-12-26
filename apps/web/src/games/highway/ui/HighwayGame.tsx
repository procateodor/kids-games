import { useEffect, useLayoutEffect, useRef, useState, type PointerEvent } from 'react';
import { useSettings } from '@/platform/settings/settingsStore';
import { useReducedMotionSetting } from '@/platform/settings/useReducedMotionSetting';
import { GameStage } from '../../kit/GameStage';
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
import { useCoarsePointer } from '../../kit/useCoarsePointer';
import { useFirstKeys } from '../../kit/firstKeys';
import { useKeyRoom, type KeyZones } from '../../kit/overKeys';
import { botSteer } from '../engine/bot';
import { ENDLESS, configForEndless, configFromLevel } from '../engine/config';
import { BOOSTS, STEP_MS, applyBoosts, createGame, powerLeft, steer, tick } from '../engine/game';
import { levelById } from '../engine/levels';
import { goalProgress, outcomeOf } from '../engine/scoring';
import { ALL_POWERS, type GameState, type HighwayEvent } from '../engine/types';
import { readPalette } from '../render/palette';
import { HighwayRenderer, roadTakesKeys } from '../render/renderer';
import { STRINGS } from '../strings';
import { EMPTY_HUD, Hud, sameHud, type HudState } from './Hud';
import { LaneKeys } from './LaneKeys';
import { Callout, Countdown, Intro, PauseMenu, Result } from './Overlays';
import { HighwaySound } from './sound';
import '@/design/ui.css';

/** What the play screen hands the Highway: the shared props (kit/types.ts; `levelId` is one of HIGHWAY_LEVELS). */
export type HighwayGameProps = GameProps;

/** A run: the game's state and the loop's clock. */
interface Run extends LoopClock { s: GameState; done: boolean; /** Where the car was a step ago, for the picture between two steps. */ prev: Pose }

/** A lane up (-1) or down (1). */
/** The keys that change lane: left and right, as the lanes lie (the road is upright at every size, D-156). */
const KEY_DIR: Record<string, -1 | 1> = { ArrowLeft: -1, ArrowRight: 1, a: -1, d: 1, A: -1, D: 1 };

/**
 * The Highway („Autostrada”): one game, two modes on one engine. The adventure drives a road towards its goal;
 * endless runs until a bump and reports the score. The simulation steps 60 times a second (engine/game.ts); the road
 * draws at the display's rate between steps (render/renderer.ts). Left and right (arrows, A and D, a swipe, a tap
 * beside the car, or the on-screen keys) change lane; Space or Escape pause; leaving the window pauses; every start
 * and resume counts down 3-2-1.
 */
export function HighwayGame({ mode, levelId, difficulty = 'classic', bestScore = 0, boosts, hearts, onOutOfHearts, locale, onExit, onFinish, onNext, seed, autopilot = false, help = 0, className }: HighwayGameProps) {
  const t = STRINGS[locale];
  const level = mode === 'adventure' ? levelById(levelId ?? '') : undefined;
  if (mode === 'adventure' && !level) throw new Error(`Highway: unknown level "${levelId}"`);
  const title = level ? level.title[locale] : `${t.modes.endless} · ${t.difficulty[difficulty].name}`;

  const pref = useSettings((s) => s.reducedMotion);
  const still = useReducedMotionSetting(pref);
  const coarse = useCoarsePointer();
  const first = useFirstKeys('autostrada', levelId, coarse, autopilot);

  const [phase, setPhase] = useState<Phase>('intro');
  const [count, setCount] = useState(3);
  const [hud, setHud] = useState<HudState>(EMPTY_HUD);
  const [outcome, setOutcome] = useState<GameOutcome | null>(null);
  const { callout, shout, clear: clearCallout } = useCallout();
  const { said, say } = useAnnouncer();
  const [boardLabel, setBoardLabel] = useState('');
  const [attempt, setAttempt] = useState(0);
  // Țup in the bar: a hop for each good moment, a celebration for a win
  const [cheers, setCheers] = useState(0);
  const [won, setWon] = useState(false);

  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  // The two keys lie over the board's lower corners where this road, at this size, fits between them and gains by it
  // (D-195): the board is then the whole stage, and the renderer keeps the road out of the corners. Elsewhere the keys
  // stand outside the board as before.
  const room = useKeyRoom(wrap, 1, 1, coarse);
  const over = !!room && roadTakesKeys(level ? level.lanes : ENDLESS[difficulty].lanes, room);
  const clear = useRef<KeyZones | null>(null);
  clear.current = over ? room.zones : null;
  const pauseKey = useRef<HTMLButtonElement>(null);
  const renderer = useRef<HighwayRenderer | null>(null);
  const run = useRef<Run | null>(null);
  const phaseRef = useRef<Phase>('intro');
  phaseRef.current = phase;
  const auto = useRef(autopilot);
  auto.current = autopilot;
  const { sound, muted, toggleSound } = useGameSound((volume) => new HighwaySound(volume));
  // when the bar and the road's description were last refreshed (the loop refreshes them now and then, not every frame)
  const lastHud = useRef(0);
  const lastLabel = useRef(0);

  const goalLabel = level ? t.goalShort(level.goal) : '';

  /* ---------- a run: build it, read it back for the bar ---------- */

  const readHud = (s: GameState): HudState => {
    const g = goalProgress(s);
    return {
      score: s.score,
      carrots: s.carrots,
      goal: g ? { ...g, label: goalLabel } : null,
      combo: s.combo > 1 ? Math.min(5, s.combo) : 0,
      powers: ALL_POWERS.filter((p) => s.power[p] > 0).map((p) => ({ kind: p, left: powerLeft(s, p) })),
      spare: s.spare,
      timeLeft: s.cfg.timeLimitMs ? Math.max(0, Math.ceil((s.cfg.timeLimitMs - s.timeMs) / 1000)) : null,
    };
  };

  const goalLine = (s: GameState) => {
    const g = goalProgress(s);
    return g ? `${goalLabel} ${g.value} / ${g.max}.` : null;
  };
  const describe = (s: GameState, paused = false) => t.boardLabel({ lane: s.lane + 1, lanes: s.cfg.lanes, score: s.score, goal: goalLine(s), paused });

  const newRun = (n: number) => {
    // a level is the same road on every try (its waves come from its id); an endless run differs each time
    const runSeed = seed ?? (level ? hashString(level.id) : (Date.now() ^ (n * 0x9e3779b9)) >>> 0);
    const cfg = level ? configFromLevel(level, runSeed) : configForEndless(difficulty, runSeed);
    const s = createGame(cfg);
    if (level && help) applyBoosts(s, chances(help));
    run.current = { s, ...newClock(), done: false, prev: { x: s.dist, y: s.y, a: 0 } };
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

  const handle = (events: HighwayEvent[], s: GameState) => {
    for (const e of events) {
      switch (e.type) {
        case 'carrot':
          if (e.golden) sound.golden(); else sound.carrot(e.multiplier);
          // every carrot is a right answer: Țup hops
          setCheers((n) => n + 1);
          // the combo's own chip in the band under the bar says the step (x3, x4, x5): no callout beside it
          break;
        case 'power': sound.power(); if (e.power === 'siren') sound.siren(); shout(t.power[e.power].name, 'info'); say(t.announce.power(t.power[e.power].name), true); setCheers((n) => n + 1); break;
        case 'powerEnd': sound.fade(); break;
        case 'shieldBreak': {
          const words = e.spare ? t.shop.chanceUsed : t.shieldBroke;
          sound.shield(); shout(words, e.spare ? 'super' : 'info'); say(words, true); break;
        }
        case 'pass': sound.pass(); break;
        case 'way': sound.way(); break;
        case 'visit': sound.visit(); shout(t.visit, 'super'); say(t.visit, true); setCheers((n) => n + 1); break;
        case 'crash': sound.crash(); break;
        case 'win': sound.win(); setWon(true); break;
        case 'lose': if (e.cause === 'time') sound.lose(); break;
        default: break;
      }
    }
    if (events.some((e) => e.type === 'carrot')) say(t.announce.progress(s.score, goalLine(s)));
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
  /** A lane to the left (-1) or to the right (1), while the road is live (the countdown too: the car may line up before "go"). */
  const turn = (d: -1 | 1) => {
    const ph = phaseRef.current;
    if ((ph !== 'playing' && ph !== 'countdown') || !run.current) return;
    if (steer(run.current.s, d)) sound.lane(d);
    else { sound.knock(); renderer.current?.nudge(d, performance.now()); }
    first.keys.did(d < 0 ? 'left' : 'right');
  };

  // the key listener and the effect below live longer than a render and call the latest of these
  const api = useRef({ newRun, pause, resume, turn });
  api.current = { newRun, pause, resume, turn };

  // a new run per attempt (and per level or difficulty); the first shows behind the start panel
  useEffect(() => { api.current.newRun(attempt); }, [attempt, mode, levelId, difficulty, seed]);

  /* ---------- the board: canvas, palette, size ---------- */

  useBoard(wrap, canvas, (cv, el) => {
    let r: HighwayRenderer;
    try { r = new HighwayRenderer(cv, readPalette(el)); } catch { return null; }
    const retheme = () => r.setPalette(readPalette(el), headingFont(el));
    retheme();
    renderer.current = r;
    r.onNear = () => sound.near();
    r.onDaisy = (i) => sound.daisy(i);
    if (run.current) r.setConfig(run.current.s.cfg);
    return { resize: (w, h, dpr, bleed) => { r.setClear(clear.current); r.resize(w, h, dpr, bleed); }, retheme, dispose: () => { renderer.current = null; } };
  });
  useLayoutEffect(() => { renderer.current?.setClear(clear.current); }, [over, room]);

  useEffect(() => { if (renderer.current) renderer.current.reducedMotion = still; }, [still]);

  /* ---------- the loop: fixed steps, drawn at the display's rate ---------- */

  useGameLoop({
    clock: () => run.current,
    running: () => phaseRef.current === 'playing' && run.current?.s.status === 'playing',
    covered: () => phaseRef.current === 'intro' || phaseRef.current === 'paused' || phaseRef.current === 'over',
    stepMs: () => STEP_MS,
    step: (now) => {
      const r = run.current!;
      keepPose(r.prev, r.s.dist, r.s.y);
      if (auto.current) { const d = botSteer(r.s); if (d) steer(r.s, d); }
      const ev = tick(r.s);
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
    draw: (alpha, now) => { renderer.current?.draw(run.current!.s, alpha, now, run.current!.prev); if (phaseRef.current === 'playing') renderer.current?.first(first.keys, run.current!.s, now); },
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

  // keys: left and right (arrows, A and D) change lane, Space/Escape/P pause and resume
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (isTyping(e)) return;
      const ph = phaseRef.current;
      const d = KEY_DIR[e.key];
      if (d !== undefined && (ph === 'playing' || ph === 'countdown')) {
        e.preventDefault();
        if (e.repeat) return; // a held key is one lane, not a slide across the road
        sound.unlock();
        api.current.turn(d);
        return;
      }
      if (!isPauseKey(e)) return;
      if (ph === 'playing' || ph === 'countdown') { e.preventDefault(); api.current.pause(); }
      else if (ph === 'paused') { e.preventDefault(); api.current.resume(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [sound]);

  // a gamepad: the stick or the cross changes lane, one lane a push
  usePad({
    phase: () => phaseRef.current, pause, resume,
    press: (b) => {
      if (b !== 'left' && b !== 'right') return;
      first.keys.pad();
      sound.unlock();
      turn(b === 'left' ? -1 : 1);
    },
  });

  // leaving the window or the tab pauses
  usePauseOnLeave(() => pause());

  // The board under a finger: a swipe across the road (left or right) is a lane each time the finger has travelled
  // far enough, and the same way again needs a longer stroke, so a quick flick is one lane, never two (as in Goana); a tap (no travel) is a lane towards where it landed, on one side of the car or the other. The
  // youngest tap where they want to go. `y` is the finger's place across the road.
  const across = (e: PointerEvent<HTMLDivElement>) => e.clientX;
  // (each finger is followed on its own, so two thumbs that tap in turn, one down before the other is up, both count)
  const touches = useRef(new Map<number, { y: number; far: number; swiped: boolean; last: number }>());
  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    // a press on a panel's key is that key's: only the picture's own (full screen it lets touches through to the box
    // itself, D-177)
    if (e.target !== e.currentTarget && e.target !== canvas.current) return;
    touches.current.set(e.pointerId, { y: across(e), far: across(e), swiped: false, last: 0 });
    try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* a pointer that is already gone */ }
  };
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const tc = touches.current.get(e.pointerId);
    if (!tc) return;
    const at = across(e);
    // about a third of a lane, between 12 and 28 px: a flick is enough, a wobble is not
    const min = Math.min(28, Math.max(12, (renderer.current?.cell ?? 40) * 0.34));
    // (the way back counts from the farthest the finger went, not from where its last lane was asked for)
    if ((at - tc.far) * tc.last > 0) tc.far = at;
    const on = at - tc.y;
    const back = at - tc.far;
    if (Math.abs(tc.last ? back : on) < min && !(on * tc.last >= Math.max(56, min * 2.6))) return;
    const way = Math.abs(back) >= min && tc.last ? (tc.last > 0 ? -1 : 1) : on > 0 ? 1 : -1;
    sound.unlock();
    turn(way);
    tc.y = at;
    tc.far = at;
    tc.last = way;
    // (this finger drives: any other that is down only rests there, and is no tap when it lifts)
    for (const other of touches.current.values()) other.swiped = true;
  };
  const onPointerUp = (e: PointerEvent<HTMLDivElement>) => {
    const tc = touches.current.get(e.pointerId);
    touches.current.delete(e.pointerId);
    if (!tc || tc.swiped || !run.current) return;
    const r = renderer.current;
    if (!r) return;
    // where the tap landed against the car's lane (the lanes are laid out from the box's left, not the canvas's: full
    // screen, the canvas begins at the screen's edge, D-177)
    const box = e.currentTarget.getBoundingClientRect();
    const carY = box.left + r.laneAt(run.current.s.y);
    const dy = across(e) - carY;
    sound.unlock();
    // on the car's own lane: it says hello
    if (Math.abs(dy) < r.cell * 0.5) { if (phaseRef.current === 'playing') { sound.honk(); r.nudge(0, performance.now()); } return; }
    turn(dy > 0 ? 1 : -1);
  };
  const onPointerCancel = (e: PointerEvent<HTMLDivElement>) => { touches.current.delete(e.pointerId); };

  const exit = () => { setPhase((p) => (p === 'playing' || p === 'countdown' ? 'paused' : p)); onExit(); };
  const next = () => (onNext ? onNext() : onExit());
  const canPause = phase === 'playing' || phase === 'countdown';

  return (
    <GameStage gameId="autostrada" bleed className={className} wrapRef={wrap} canvasRef={canvas} boardLabel={boardLabel} said={said}
      boardProps={{ onPointerDown, onPointerMove, onPointerUp, onPointerCancel }}
      hud={(
        <Hud t={t} hud={hud} title={title} hearts={hearts} best={bestScore} muted={muted} still={still} canPause={canPause}
          onPause={pause} onExit={exit} onToggleSound={toggleSound} pauseRef={pauseKey} buddy={{ cheers, won }}
          callout={callout && phase === 'playing' ? <Callout {...callout} /> : null} />
      )}
      controlsAt={over ? 'over' : 'split'} controls={coarse && phase !== 'intro' && phase !== 'over' && <LaneKeys t={t} onSteer={turn} over={over} />}>
      {phase === 'countdown' && <Countdown n={count} t={t} still={still} />}
      {phase === 'intro' && (
        <Intro t={t} locale={locale} level={level} difficulty={level ? undefined : difficulty} best={bestScore} coarse={coarse}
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
