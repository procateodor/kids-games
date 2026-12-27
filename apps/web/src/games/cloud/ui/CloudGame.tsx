import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { useSettings } from '@/platform/settings/settingsStore';
import { useReducedMotionSetting } from '@/platform/settings/useReducedMotionSetting';
import { useHalf } from '../../kit/duel';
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
import { usePad } from '../../kit/gamepad';
import { useCoarsePointer } from '../../kit/useCoarsePointer';
import { useFirstKeys } from '../../kit/firstKeys';
import { botPuff } from '../engine/bot';
import { configForEndless, configFromLevel, forTwo } from '../engine/config';
import { BOOSTS, SKY, STEP_MS, applyBoosts, createGame, ease, powerLeft, puff, tick } from '../engine/game';
import { levelById } from '../engine/levels';
import { goalProgress, outcomeOf } from '../engine/scoring';
import { ALL_POWERS, type GameState, type CloudEvent } from '../engine/types';
import { readPalette } from '../render/palette';
import { CloudRenderer } from '../render/renderer';
import { STRINGS } from '../strings';
import { EMPTY_HUD, Hud, sameHud, type HudState } from './Hud';
import { PuffKey } from './PuffKey';
import { Callout, Countdown, Intro, PauseMenu, Result } from './Overlays';
import { CloudSound } from './sound';
import '@/design/ui.css';

/** What the play screen hands the Little Cloud: the shared props (kit/types.ts; `levelId` is one of CLOUD_LEVELS). */
export type CloudGameProps = GameProps;

/** A run: the game's state and the loop's clock. */
interface Run extends LoopClock { s: GameState; done: boolean; /** Where Nori was a step ago, for the picture between two steps. */ prev: Pose }

/** The keys that puff. (Space also pauses in the other games; here it is the game's one key, and Escape or P pause.) */
const PUFF_KEYS = new Set([' ', 'Spacebar', 'ArrowUp', 'w', 'W', 'Enter']);

/** How many bumps a level, and the calm endless pace, forgives from the start (D-207, D-208): measured with a simulated small child. The third star still asks for none. */
const CHANCES = 2;

/**
 * The Little Cloud („Norișor”, D-154): one game, two modes on one engine. The adventure flies a sky towards its goal;
 * endless flies until a bump and reports the score. The simulation steps 60 times a second (engine/game.ts); the sky
 * draws at the display's rate between steps (render/renderer.ts). One action: a puff, from Space, the up arrow, a
 * click or a tap anywhere on the sky, or the on-screen key. Escape or P pause; leaving the window pauses; every start
 * and resume counts down 3-2-1.
 */
export function CloudGame({ mode, levelId, difficulty = 'classic', bestScore = 0, boosts, hearts, onOutOfHearts, locale, onExit, onFinish, onNext, seed, autopilot = false, help = 0, className }: CloudGameProps) {
  const t = STRINGS[locale];
  const level = mode === 'adventure' ? levelById(levelId ?? '') : undefined;
  if (mode === 'adventure' && !level) throw new Error(`Little Cloud: unknown level "${levelId}"`);
  const title = level ? level.title[locale] : `${t.modes.endless} · ${t.difficulty[difficulty].name}`;

  const pref = useSettings((s) => s.reducedMotion);
  const still = useReducedMotionSetting(pref);
  const coarse = useCoarsePointer();
  const first = useFirstKeys('norisor', levelId, coarse, autopilot, true);
  /** This half of the screen, where two play at once (kit/duel.ts); null in every other run. */
  const half = useHalf();
  const [phase, setPhase] = useState<Phase>('intro');
  const [count, setCount] = useState(3);
  const [hud, setHud] = useState<HudState>(EMPTY_HUD);
  const [outcome, setOutcome] = useState<GameOutcome | null>(null);
  const { callout, shout, clear: clearCallout } = useCallout();
  const { said, say } = useAnnouncer();
  const [boardLabel, setBoardLabel] = useState('');
  const [attempt, setAttempt] = useState(0);
  // Nori in the bar: a hop for each good moment, a celebration for a win
  const [cheers, setCheers] = useState(0);
  const [won, setWon] = useState(false);

  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const pauseKey = useRef<HTMLButtonElement>(null);
  const renderer = useRef<CloudRenderer | null>(null);
  const run = useRef<Run | null>(null);
  const phaseRef = useRef<Phase>('intro');
  phaseRef.current = phase;
  const auto = useRef(autopilot);
  auto.current = autopilot;
  const { sound, muted, toggleSound } = useGameSound((volume) => new CloudSound(volume));
  // when the bar and the road's description were last refreshed (the loop refreshes them now and then, not every frame)
  const lastHud = useRef(0);
  const lastLabel = useRef(0);

  const goalLabel = level ? t.goalShort(level.goal) : '';

  /* ---------- a run: build it, read it back for the bar ---------- */

  const readHud = (s: GameState): HudState => {
    const g = goalProgress(s);
    return {
      score: s.score,
      drops: s.drops,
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
    const share = s.y / SKY;
    return t.boardLabel({ height: share < 0.36 ? 'high' : share > 0.64 ? 'low' : 'middle', score: s.score, goal: goalLine(s), paused });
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

  const handle = (events: CloudEvent[], s: GameState) => {
    for (const e of events) {
      switch (e.type) {
        case 'drop':
          if (e.golden) sound.golden(); else sound.drop(e.multiplier);
          // every drop is a right answer: Țup hops
          setCheers((n) => n + 1);
          // the combo's own chip in the band under the bar says the step (x3, x4, x5): no callout beside it
          break;
        case 'power': sound.power(e.power); shout(t.power[e.power].name, 'info'); say(t.announce.power(t.power[e.power].name), true); setCheers((n) => n + 1); break;
        case 'powerEnd': sound.fade(); break;
        case 'flower': sound.flower(e.size); break;
        case 'flock': sound.swallows(); shout(t.flock, 'super'); say(t.flock, true); setCheers((n) => n + 1); break;
        case 'shieldBreak': {
          const words = half && e.spare ? t.shop.chanceUsed : e.calmer ? t.calmer : e.first ? t.firstFree : e.spare ? t.shop.chanceUsed : t.shieldBroke;
          sound.shield(); shout(words, e.spare ? 'super' : 'info'); say(words, true); break;
        }
        case 'gate': sound.gate(); break;
        case 'puff': sound.puff(); break;
        case 'grass': sound.grass(); break;
        case 'crash': sound.crash(); break;
        case 'win': sound.win(); setWon(true); break;
        case 'lose': if (e.cause === 'time') sound.lose(); break;
        default: break;
      }
    }
    if (events.some((e) => e.type === 'drop')) say(t.announce.progress(s.score, goalLine(s)));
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
    const kinds = mode === 'endless' ? pickBoosts(boosts, half ? BOOSTS.filter((b) => b !== 'slow') : BOOSTS) : [];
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
  /** A puff, from any of the ways to ask for one: while the sky is live, or as the 3-2-1 says „Hai!” (it is then the first thing the start does). */
  const lift = () => {
    if ((phaseRef.current !== 'playing' && !(phaseRef.current === 'countdown' && count === 0)) || !run.current) return;
    sound.unlock();
    puff(run.current.s);
    first.keys.did('up');
  };

  // the key listener and the effect below live longer than a render and call the latest of these
  const api = useRef({ newRun, pause, resume, lift });
  api.current = { newRun, pause, resume, lift };

  // a new run per attempt (and per level or difficulty); the first shows behind the start panel
  useEffect(() => { api.current.newRun(attempt); }, [attempt, mode, levelId, difficulty, seed]);

  /* ---------- the board: canvas, palette, size ---------- */

  useBoard(wrap, canvas, (cv, el) => {
    let r: CloudRenderer;
    try { r = new CloudRenderer(cv, readPalette(el)); } catch { return null; }
    const retheme = () => r.setPalette(readPalette(el), headingFont(el));
    retheme();
    renderer.current = r;
    r.wear(half?.ink ?? null);
    r.onNear = () => sound.near();
    r.onLand = () => sound.sit();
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
      keepPose(r.prev, r.s.dist, r.s.y);
      if (auto.current && botPuff(r.s)) puff(r.s);
      const ev = tick(r.s);
      // (whoever meets a tree goes on in the same place)
      if (half) { r.s.spare = 1; half.tell((n) => n.push(r.s.dist, r.s.y, r.s.vy), r.s.timeMs < r.s.safeUntilMs); }
      if (ev.length) { renderer.current?.onEvents(ev, r.s, now); handle(ev, r.s); }
      if (renderer.current?.marks.pass(run.current!.s.dist, now)) sound.mark();
      if (renderer.current?.meets(r.s.dist, now)) { sound.mark(); shout(t.further, 'info'); say(t.further, true); setCheers((n) => n + 1); }
      tellRecord(run.current!, mode, bestScore, t, { shout, say, cheer: () => setCheers((n) => n + 1), falls: () => { renderer.current?.record(now); sound.record(); } });
    },
    ended: () => finish(run.current!),
    outcome: () => outcomeOf(run.current!.s, bestScore),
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

  // keys: Space, the up arrow, W or Enter puff; Escape or P pause and resume (Space resumes too, from the pause menu's own key)
  useEffect(() => {
    const onDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (isTyping(e) || half?.mine(e) === false) return;
      const ph = phaseRef.current;
      if (PUFF_KEYS.has(e.key) && (ph === 'playing' || ph === 'countdown')) {
        // (a key on a focused button keeps its own meaning: Enter or Space there presses that button)
        if (e.target instanceof HTMLElement && e.target.closest('button') && e.key !== 'ArrowUp' && e.key.toLowerCase() !== 'w') return;
        e.preventDefault();
        if (e.repeat) return; // a held key is one puff
        api.current.lift();
        return;
      }
      if (e.repeat || (e.key !== 'Escape' && e.key !== 'p' && e.key !== 'P')) return;
      if (ph === 'playing' || ph === 'countdown') { e.preventDefault(); api.current.pause(); }
      else if (ph === 'paused') { e.preventDefault(); api.current.resume(); }
    };
    window.addEventListener('keydown', onDown);
    return () => window.removeEventListener('keydown', onDown);
  }, [half]);

  // a gamepad: A, or the stick or the cross pushed up, puffs
  usePad({ phase: () => phaseRef.current, pause, resume, press: (b) => { if (b === 'a' || b === 'up') { first.keys.pad(); lift(); } } });

  // leaving the window or the tab pauses
  usePauseOnLeave(() => pause());

  // The sky under a finger or the mouse: a press anywhere on it is a puff.
  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    // a press on a panel's key is that key's; on the sky it lands on the box itself when the game is drawn full screen
    // (the canvas then lies under everything and takes no touches, D-177), on the canvas otherwise
    if (e.target !== e.currentTarget && e.target !== canvas.current) return;
    lift();
  };

  const exit = () => { setPhase((p) => (p === 'playing' || p === 'countdown' ? 'paused' : p)); onExit(); };
  const next = () => (onNext ? onNext() : onExit());
  const canPause = phase === 'playing' || phase === 'countdown';

  return (
    <GameStage gameId="norisor" bleed className={className} wrapRef={wrap} canvasRef={canvas} boardLabel={boardLabel} said={said}
      boardProps={{ onPointerDown }}
      hud={(
        <Hud t={t} hud={hud} title={title} hearts={hearts} best={bestScore} muted={muted} still={still} canPause={canPause}
          onPause={pause} onExit={exit} onToggleSound={toggleSound} pauseRef={pauseKey} buddy={{ cheers, won, who: 'nori' }}
          callout={callout && phase === 'playing' ? <Callout {...callout} /> : null} />
      )}
      >
      {coarse && canPause && <PuffKey label={t.puff} onPuff={lift} left={half?.side === 'left' && !!document.querySelector('[data-duo-both=side]')} />}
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
