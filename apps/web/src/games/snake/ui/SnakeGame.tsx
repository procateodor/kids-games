import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { useSettings } from '@/platform/settings/settingsStore';
import { useReducedMotionSetting } from '@/platform/settings/useReducedMotionSetting';
import { GameStage } from '../../kit/GameStage';
import { headingFont } from '../../kit/palette';
import { hashString } from '../../kit/rng';
import {
  COUNT_FROM, isPauseKey, isTyping, newClock, resultAfter, tellRecord, useAnnouncer, useBoard, useCallout, hudEvery, useCountdown, useGameLoop, useGameSound,
  usePauseOnLeave, type LoopClock,
} from '../../kit/run';
import { pickBoosts, type GameProps, type Phase } from '../../kit/types';
import { boostOffers } from '../../kit/BoostShop';
import { chances } from '../../kit/help';
import { usePad, type PadButton } from '../../kit/gamepad';
import { useHalf } from '../../kit/duel';
import { useCoarsePointer } from '../../kit/useCoarsePointer';
import { useFirstKeys } from '../../kit/firstKeys';
import { readKeyRoom, useKeyRoom } from '../../kit/overKeys';
import { configForEndless, configFromLevel, transposeConfig } from '../engine/config';
import { botDirection } from '../engine/bot';
import { BOOSTS, applyBoosts, createGame, powerLeft, queueTurn, tick } from '../engine/game';
import { levelById } from '../engine/levels';
import { goalProgress, outcomeOf } from '../engine/scoring';
import { TIMED_POWERS, type Dir, type GameConfig, type GameState, type SnakeEvent, type SnakeOutcome } from '../engine/types';
import { readPalette } from '../render/palette';
import { SnakeRenderer, fieldTurns } from '../render/renderer';
import { STRINGS } from '../strings';
import { DPad } from './DPad';
import { EMPTY_HUD, Hud, sameHud, type HudState } from './Hud';
import { Callout, Countdown, Intro, PauseMenu, Result } from './Overlays';
import { SnakeSound } from './sound';
import '@/design/ui.css';

/** What the play screen hands Snake: the shared props (kit/types.ts; `levelId` is one of SNAKE_LEVELS), with Snake's own outcome. */
export type SnakeGameProps = GameProps<SnakeOutcome>;

/** A run: the game's state, the snake as it was before the last step (to draw between steps), and the loop's clock. */
interface Run extends LoopClock { s: GameState; prev: number[]; done: boolean }

const KEY_DIR: Record<string, Dir> = {
  ArrowUp: 0, ArrowRight: 1, ArrowDown: 2, ArrowLeft: 3, w: 0, d: 1, s: 2, a: 3, W: 0, D: 1, S: 2, A: 3,
};
const WAYS = ['up', 'right', 'down', 'left'] as const;
const PAD_DIR: Partial<Record<PadButton, Dir>> = { up: 0, right: 1, down: 2, left: 3 };

/**
 * What the four on-screen keys were once taken to need beside the board, in CSS pixels. They need less (the kit says how
 * much, kit/overKeys.ts); this older measure is kept only so that a field it turned on a screen held sideways stays
 * turned where that still shows it larger (render/renderer.ts `fieldTurns`, D-195).
 */
const OLD_ROOM_BESIDE = 232;

/** How many bumps a level forgives from the start (D-207): measured with a simulated small child. The third star still asks for none. */
const CHANCES = 1;

/**
 * Snake („Șarpele”): one game, two modes on one engine. The adventure plays a handcrafted level towards its goal; endless
 * runs until a crash and reports the score. The simulation steps on a fixed clock (engine/game.ts); the board draws at
 * the display's rate between steps (render/renderer.ts). Arrows/WASD, swipes or the on-screen arrows steer; Space or
 * Escape pause; leaving the window pauses; every start and resume counts down 3-2-1.
 */
export function SnakeGame({ mode, levelId, difficulty = 'classic', bestScore = 0, boosts, hearts, onOutOfHearts, locale, onExit, onFinish, onNext, seed, autopilot = false, help = 0, className }: SnakeGameProps) {
  const t = STRINGS[locale];
  const level = mode === 'adventure' ? levelById(levelId ?? '') : undefined;
  if (mode === 'adventure' && !level) throw new Error(`Snake: unknown level "${levelId}"`);
  const title = level ? level.title[locale] : `${t.modes.endless} · ${t.difficulty[difficulty].name}`;

  const pref = useSettings((s) => s.reducedMotion);
  const still = useReducedMotionSetting(pref);
  const coarse = useCoarsePointer();
  const first = useFirstKeys('sarpele', levelId, coarse, autopilot);
  const slid = useRef(0);
  const half = useHalf();
  const coarseRef = useRef(coarse);
  coarseRef.current = coarse;

  const [phase, setPhase] = useState<Phase>('intro');
  const [count, setCount] = useState(3);
  const [hud, setHud] = useState<HudState>(EMPTY_HUD);
  const [outcome, setOutcome] = useState<SnakeOutcome | null>(null);
  const { callout, shout, clear: clearCallout } = useCallout();
  const { said, say } = useAnnouncer();
  const [boardLabel, setBoardLabel] = useState('');
  const [attempt, setAttempt] = useState(0);
  // Țup in the bar: a hop for each good moment, a celebration for a win
  const [cheers, setCheers] = useState(0);
  const [won, setWon] = useState(false);

  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const pauseKey = useRef<HTMLButtonElement>(null);
  const renderer = useRef<SnakeRenderer | null>(null);
  const run = useRef<Run | null>(null);
  // the field of this run as its level draws it, and whether it was turned on its side for the screen
  const field = useRef<{ drawn: GameConfig; turned: boolean } | null>(null);
  const phaseRef = useRef<Phase>('intro');
  phaseRef.current = phase;
  const auto = useRef(autopilot);
  auto.current = autopilot;
  const { sound, muted, toggleSound } = useGameSound((level) => new SnakeSound(level));
  // when the bar and the board's description were last refreshed (the loop refreshes them now and then, not every frame)
  const lastHud = useRef(0);
  const lastLabel = useRef(0);

  const gems = level ? (level.map.join('').match(/[K1-9]/g)?.length ?? 0) : 0;
  const goalLabel = level ? t.goalShort(level.goal) : '';

  /* ---------- a run: build it, read it back for the HUD ---------- */

  const readHud = (s: GameState): HudState => {
    const g = goalProgress(s);
    return {
      score: s.score,
      length: s.snake.length,
      goal: g ? { ...g, label: goalLabel } : null,
      combo: s.combo > 1 ? Math.min(5, s.combo) : 0,
      powers: TIMED_POWERS.filter((p) => s.power[p] > 0).map((p) => ({ kind: p, left: powerLeft(s, p) })),
      // (where two play at once it has no end, and is not shown)
      spare: half ? 0 : s.spare,
      timeLeft: s.cfg.timeLimitMs ? Math.max(0, Math.ceil((s.cfg.timeLimitMs - s.timeMs) / 1000)) : null,
    };
  };

  const goalLine = (s: GameState) => {
    const g = goalProgress(s);
    return g ? `${goalLabel} ${g.value} / ${g.max}.` : null;
  };
  const describe = (s: GameState, paused = false) => t.boardLabel({ length: s.snake.length, score: s.score, goal: goalLine(s), paused });

  /**
   * The box the board has while the snake moves: the stage under the bar, less what the on-screen keys take where they
   * show (the kit's measure of their row under the board or their column at each side; they are not up yet when a run
   * is made). `was`: on a screen held sideways, the box an older measure of the keys gave (`fieldTurns`).
   */
  const boardRoom = (): { box: [number, number]; was?: [number, number] } => {
    const stage = wrap.current?.parentElement;
    if (!stage) return { box: [0, 0] };
    if (!coarseRef.current) return { box: [stage.clientWidth, stage.clientHeight] };
    const { w, h, split } = readKeyRoom(stage, 2, 2);
    return { box: [split.w, split.h], was: split.w < w ? [w - OLD_ROOM_BESIDE, h] : undefined };
  };
  // on a screen held upright the field is turned on its side, so its cells are as large as the screen allows (D-153)
  const turns = (drawn: GameConfig) => {
    const { box, was } = boardRoom();
    return fieldTurns(drawn.w, drawn.h, box, was);
  };

  const build = (drawn: GameConfig) => {
    const turned = turns(drawn);
    field.current = { drawn, turned };
    const cfg = turned ? transposeConfig(drawn) : drawn;
    const s = createGame(cfg);
    if (level) applyBoosts(s, chances(CHANCES + help));
    run.current = { s, prev: s.snake.slice(), ...newClock(), done: false };
    renderer.current?.setConfig(cfg);
    first.start();
    setHud(readHud(s));
    setBoardLabel(describe(s));
    setOutcome(null);
    setWon(false);
    clearCallout();
    boostCall.current = level && help ? t.easier.given(help) : '';
  };

  const newRun = (n: number) => {
    const runSeed = seed ?? (level ? hashString(level.id) + n * 7919 : (Date.now() ^ (n * 0x9e3779b9)) >>> 0);
    build(level ? configFromLevel(level, runSeed) : { ...configForEndless(difficulty, runSeed), ...(half ? { shared: true } : {}) });
  };

  /**
   * The stage changed size behind the start panel (the bar's progress took a line of its own once the goal was known,
   * D-178; the screen was turned): the same field is laid the way that suits the new size. Once the snake has set off
   * the field stays as it is.
   */
  const refit = () => {
    const f = field.current;
    if (f && phaseRef.current === 'intro' && turns(f.drawn) !== f.turned) build(f.drawn);
  };

  /* ---------- events: sound, callouts, announcements ---------- */

  const handle = (events: SnakeEvent[], s: GameState) => {
    for (const e of events) {
      switch (e.type) {
        case 'eat':
          if (e.item === 'golden') sound.golden(); else if (e.item === 'gem') sound.gem(); else sound.eat(s.combo);
          // every bite is a right answer: Țup hops
          setCheers((n) => n + 1);
          // the combo's own chip in the band under the bar says the step (x3, x4, x5): no callout beside it
          break;
        case 'poison': sound.poison(); shout(t.poisoned, 'super'); say(t.poisoned, true); break;
        case 'power': sound.power(e.power); shout(t.power[e.power].name, 'info'); say(t.announce.power(t.power[e.power].name), true); setCheers((n) => n + 1); break;
        case 'powerEnd': sound.fade(); break;
        case 'shieldBreak': {
          const words = e.spare ? t.shop.chanceUsed : t.shieldBroke;
          sound.shield(); shout(words, e.spare ? 'super' : 'info'); say(words, true); break;
        }
        case 'ring': sound.ring(); shout(t.ringed, 'super'); say(t.ringed, true); setCheers((n) => n + 1); break;
        case 'dance': sound.dance(); shout(t.dance, 'super'); say(t.dancing, true); break;
        case 'grace': sound.bump(); break;
        case 'portal': sound.portal(); break;
        case 'crash': sound.crash(); break;
        case 'win': sound.win(); setWon(true); break;
        case 'lose': if (e.cause === 'time') sound.lose(); break;
        default: break;
      }
    }
    if (events.some((e) => e.type === 'eat' || e.type === 'poison')) say(t.announce.progress(s.score, goalLine(s)));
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
  const turn = (d: Dir) => {
    const ph = phaseRef.current;
    if ((ph === 'playing' || ph === 'countdown') && run.current) {
      // (straight back is no way to go: it was heard, and the head shakes)
      if (!queueTurn(run.current.s, d) && d === ((run.current.s.dir + 2) & 3)) { sound.knock(); renderer.current?.shakeHead(performance.now()); }
      first.keys.did(WAYS[d]);
    }
  };

  // the key listener and the effect below live longer than a render and call the latest of these
  const api = useRef({ newRun, refit, pause, resume, turn });
  api.current = { newRun, refit, pause, resume, turn };

  // a new run per attempt (and per level or difficulty); the first shows behind the start panel
  useEffect(() => { api.current.newRun(attempt); }, [attempt, mode, levelId, difficulty, seed]);
  // the keys' room as the kit measures it now, on a touch screen: a change of it before the start lays the field again
  const room = useKeyRoom(wrap, 2, 2, coarse);
  useEffect(() => { api.current.refit(); }, [room]);

  /* ---------- the board: canvas, palette, size ---------- */

  useBoard(wrap, canvas, (cv, el) => {
    let r: SnakeRenderer;
    try { r = new SnakeRenderer(cv, readPalette(el)); } catch { return null; }
    const retheme = () => r.setPalette(readPalette(el), headingFont(el));
    retheme();
    r.scarf = half?.ink ?? null;
    renderer.current = r;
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
    stepMs: () => run.current!.s.stepMs,
    step: (now) => {
      const r = run.current!;
      r.prev.length = 0;
      for (const c of r.s.snake) r.prev.push(c);
      if (auto.current) { r.s.queue.length = 0; queueTurn(r.s, botDirection(r.s)); }
      const ev = tick(r.s);
      if (ev.length) { renderer.current?.onEvents(ev, r.s, now); handle(ev, r.s); }
      if (renderer.current?.marks.pass(run.current!.s.snake.length, now)) sound.mark();
      if (half) { r.s.spare = 1; half.tell((n) => { for (const c of r.s.snake) n.push(c); }, r.s.timeMs < r.s.restUntilMs); }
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
    draw: (alpha, now) => {
      const r = run.current!;
      const playing = phaseRef.current === 'playing';
      // (while the hint holds the play, the snake still slides onto the square it stands on; a turn then starts from there)
      if (playing && first.keys.waits) {
        r.acc = Math.min(r.s.stepMs, r.acc + (slid.current ? Math.min(50, now - slid.current) : 0));
        alpha = r.alpha = r.acc / r.s.stepMs;
        slid.current = now;
      } else slid.current = 0;
      renderer.current?.draw(r.s, r.prev, alpha, now, half?.ghost());
      if (playing) renderer.current?.first(first.keys, r.s, now);
    },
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

  // keys: arrows/WASD steer, Space/Escape/P pause and resume
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (isTyping(e) || half?.mine(e) === false) return;
      const ph = phaseRef.current;
      const d = KEY_DIR[e.key];
      if (d !== undefined && (ph === 'playing' || ph === 'countdown')) {
        e.preventDefault();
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
  }, [sound, half]);

  // a gamepad: the stick or the cross steers
  usePad({
    phase: () => phaseRef.current, pause, resume,
    press: (b) => {
      const d = PAD_DIR[b];
      if (d === undefined) return;
      first.keys.pad();
      sound.unlock();
      turn(d);
    },
  });

  // leaving the window or the tab pauses
  usePauseOnLeave(() => pause());

  // swipes on the board: a turn each time the finger has travelled far enough, without lifting it
  // (each finger is followed on its own, so a palm that lands does not take the swipe from the one that steers)
  const swipes = useRef(new Map<number, { x: number; y: number }>());
  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    swipes.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    // The finger keeps steering when it slides off the board's edge. Only for a press on the board itself: capturing
    // a press on a key of a panel over the board would send its click to the board instead, and the key would do nothing.
    // (full screen, D-177: the canvas lies under the box and takes no touches, so a press on the board is on the box)
    if (e.target === e.currentTarget || e.target === canvas.current) {
      try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* a pointer that is already gone */ }
    }
  };
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const sw = swipes.current.get(e.pointerId);
    if (!sw) return;
    const dx = e.clientX - sw.x;
    const dy = e.clientY - sw.y;
    // a short flick is enough (about a third of a cell, between 10 and 22 px): a turn should not wait for a long drag
    const min = Math.min(22, Math.max(10, (renderer.current?.cell ?? 30) * 0.34));
    if (Math.max(Math.abs(dx), Math.abs(dy)) < min) return;
    sound.unlock();
    turn(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 1 : 3) : dy > 0 ? 2 : 0);
    sw.x = e.clientX;
    sw.y = e.clientY;
  };
  const onPointerEnd = (e: PointerEvent<HTMLDivElement>) => { swipes.current.delete(e.pointerId); };

  const exit = () => { setPhase((p) => (p === 'playing' || p === 'countdown' ? 'paused' : p)); onExit(); };
  const next = () => (onNext ? onNext() : onExit());
  const canPause = phase === 'playing' || phase === 'countdown';

  return (
    <GameStage gameId="sarpele" bleed className={className} wrapRef={wrap} canvasRef={canvas} boardLabel={boardLabel} said={said}
      boardProps={{ onPointerDown, onPointerMove, onPointerUp: onPointerEnd, onPointerCancel: onPointerEnd }}
      hud={(
        <Hud t={t} hud={hud} title={title} hearts={hearts} best={bestScore} muted={muted} still={still} canPause={canPause}
          onPause={pause} onExit={exit} onToggleSound={toggleSound} pauseRef={pauseKey} buddy={{ cheers, won }}
          callout={callout && phase === 'playing' ? <Callout {...callout} /> : null} />
      )}
      controlsAt="split" controls={coarse && phase !== 'intro' && phase !== 'over' && <DPad t={t} onTurn={turn} />}>
      {phase === 'countdown' && <Countdown n={count} t={t} still={still} />}
      {phase === 'intro' && (
        <Intro t={t} locale={locale} level={level} chances={CHANCES + help} gems={gems} difficulty={level ? undefined : difficulty} best={bestScore} coarse={coarse}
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
