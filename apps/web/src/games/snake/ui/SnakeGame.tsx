import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { cn } from '@poiana/ui';
import { useSettings } from '@/platform/settings/settingsStore';
import { useReducedMotionSetting } from '@/platform/settings/useReducedMotionSetting';
import { configForEndless, configFromLevel } from '../engine/config';
import { botDirection } from '../engine/bot';
import { createGame, powerLeft, queueTurn, tick } from '../engine/game';
import { levelById } from '../engine/levels';
import { hashString } from '../engine/rng';
import { goalProgress, outcomeOf } from '../engine/scoring';
import { TIMED_POWERS, type Difficulty, type Dir, type GameState, type Locale, type SnakeEvent, type SnakeOutcome } from '../engine/types';
import { readPalette } from '../render/palette';
import { SnakeRenderer } from '../render/renderer';
import { STRINGS } from '../strings';
import { DPad } from './DPad';
import { EMPTY_HUD, Hud, sameHud, type HudState } from './Hud';
import { Callout, Countdown, Intro, PauseMenu, Result } from './Overlays';
import { useCoarsePointer } from './meta';
import { SnakeSound } from './sound';
import '@/design/ui.css';

export interface SnakeGameProps {
  mode: 'adventure' | 'endless';
  /** Adventure: which level (see SNAKE_LEVELS). */
  levelId?: string;
  /** Endless: calm, classic (default) or turbo. */
  difficulty?: Difficulty;
  /** Endless: the best score so far, to beat; the game never stores it. */
  bestScore?: number;
  /** Shown in the bar when given. */
  hearts?: number;
  /** Adventure with no hearts left: RETRY and RESTART call this instead of playing again (D-128). */
  onOutOfHearts?(): void;
  locale: Locale;
  onExit(): void;
  /** Called once per finished run, as the result shows. */
  onFinish(outcome: SnakeOutcome): void;
  /** Adventure: the result's CONTINUE opens the next level (otherwise it calls `onExit`). */
  onNext?(): void;
  /** A fixed seed (tests, replays); otherwise each attempt differs. */
  seed?: number;
  /** The built-in bot steers (dev page, demos). */
  autopilot?: boolean;
  className?: string;
}

type Phase = 'intro' | 'countdown' | 'playing' | 'paused' | 'over';

interface Run { s: GameState; prev: number[]; acc: number; last: number; alpha: number; done: boolean }

const KEY_DIR: Record<string, Dir> = {
  ArrowUp: 0, ArrowRight: 1, ArrowDown: 2, ArrowLeft: 3, w: 0, d: 1, s: 2, a: 3, W: 0, D: 1, S: 2, A: 3,
};
const COUNT_MS = 600;

/**
 * Snake („Șarpele”): one game, two modes on one engine. The adventure plays a handcrafted level towards its goal; endless
 * runs until a crash and reports the score. The simulation steps on a fixed clock (engine/game.ts); the board draws at
 * the display's rate between steps (render/renderer.ts). Arrows/WASD, swipes or the on-screen arrows steer; Space or
 * Escape pause; leaving the window pauses; every start and resume counts down 3-2-1.
 */
export function SnakeGame({ mode, levelId, difficulty = 'classic', bestScore = 0, hearts, onOutOfHearts, locale, onExit, onFinish, onNext, seed, autopilot = false, className }: SnakeGameProps) {
  const t = STRINGS[locale];
  const level = mode === 'adventure' ? levelById(levelId ?? '') : undefined;
  if (mode === 'adventure' && !level) throw new Error(`Snake: unknown level "${levelId}"`);
  const title = level ? level.title[locale] : `${t.modes.endless} · ${t.difficulty[difficulty].name}`;

  const pref = useSettings((s) => s.reducedMotion);
  const still = useReducedMotionSetting(pref);
  const muted = useSettings((s) => s.muted);
  const sfxVolume = useSettings((s) => s.sfxVolume);
  const setSetting = useSettings((s) => s.set);
  const coarse = useCoarsePointer();

  const [phase, setPhase] = useState<Phase>('intro');
  const [count, setCount] = useState(3);
  const [hud, setHud] = useState<HudState>(EMPTY_HUD);
  const [outcome, setOutcome] = useState<SnakeOutcome | null>(null);
  const [callout, setCallout] = useState<{ text: string; tone: 'gold' | 'danger' | 'info' | 'super'; id: number } | null>(null);
  const [said, setSaid] = useState('');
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
  const phaseRef = useRef<Phase>('intro');
  phaseRef.current = phase;
  const auto = useRef(autopilot);
  auto.current = autopilot;
  const volume = useRef(0);
  volume.current = muted ? 0 : sfxVolume;
  const [sound] = useState(() => new SnakeSound(() => volume.current));
  useEffect(() => () => sound.dispose(), [sound]);
  const lastSaid = useRef(0);
  const calloutId = useRef(0);
  const comboShown = useRef(0);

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
      timeLeft: s.cfg.timeLimitMs ? Math.max(0, Math.ceil((s.cfg.timeLimitMs - s.timeMs) / 1000)) : null,
    };
  };

  const goalLine = (s: GameState) => {
    const g = goalProgress(s);
    return g ? `${goalLabel} ${g.value} / ${g.max}.` : null;
  };
  const describe = (s: GameState, paused = false) => t.boardLabel({ length: s.snake.length, score: s.score, goal: goalLine(s), paused });

  const newRun = (n: number) => {
    const runSeed = seed ?? (level ? hashString(level.id) + n * 7919 : (Date.now() ^ (n * 0x9e3779b9)) >>> 0);
    const cfg = level ? configFromLevel(level, runSeed) : configForEndless(difficulty, runSeed);
    const s = createGame(cfg);
    run.current = { s, prev: s.snake.slice(), acc: 0, last: 0, alpha: 1, done: false };
    renderer.current?.setConfig(cfg);
    comboShown.current = 0;
    setHud(readHud(s));
    setBoardLabel(describe(s));
    setOutcome(null);
    setWon(false);
    setCallout(null);
  };

  /* ---------- events: sound, callouts, announcements ---------- */

  const say = (text: string, force = false) => {
    const now = performance.now();
    if (!force && now - lastSaid.current < 3500) return;
    lastSaid.current = now;
    setSaid(text);
  };
  const shout = (text: string, tone: 'gold' | 'danger' | 'info' | 'super') => setCallout({ text, tone, id: ++calloutId.current });

  const handle = (events: SnakeEvent[], s: GameState) => {
    for (const e of events) {
      switch (e.type) {
        case 'eat':
          if (e.item === 'golden') sound.golden(); else if (e.item === 'gem') sound.gem(); else sound.eat(e.multiplier);
          // every bite is a right answer: Țup hops
          setCheers((n) => n + 1);
          // a callout each time the combo climbs to a new step (x3, x4, x5), not on every bite
          if (e.multiplier >= 3 && e.multiplier > comboShown.current) { comboShown.current = e.multiplier; shout(t.combo(e.multiplier), 'gold'); }
          break;
        case 'poison': comboShown.current = 0; sound.poison(); shout(t.poisoned, 'super'); say(t.poisoned, true); break;
        case 'power': sound.power(e.power); shout(t.power[e.power].name, 'info'); say(t.announce.power(t.power[e.power].name), true); setCheers((n) => n + 1); break;
        case 'shieldBreak': sound.shield(); shout(t.shieldBroke, 'info'); say(t.shieldBroke, true); break;
        case 'comboEnd': comboShown.current = 0; break;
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
    window.setTimeout(() => {
      if (run.current !== r) return;
      setOutcome(o);
      setPhase('over');
    }, r.s.status === 'won' ? 700 : 1100);
  };

  /* ---------- phases and input ---------- */

  const begin = () => {
    sound.unlock();
    setCount(3);
    setPhase('countdown');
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
    begin();
    focusPause();
  };
  const turn = (d: Dir) => {
    const ph = phaseRef.current;
    if ((ph === 'playing' || ph === 'countdown') && run.current) queueTurn(run.current.s, d);
  };

  // the loop and the listeners live for the component's lifetime and call the latest of these
  const api = useRef({ newRun, handle, finish, readHud, describe, pause, resume, turn, say });
  api.current = { newRun, handle, finish, readHud, describe, pause, resume, turn, say };

  // a new run per attempt (and per level or difficulty); the first shows behind the start panel
  useEffect(() => { api.current.newRun(attempt); }, [attempt, mode, levelId, difficulty, seed]);

  /* ---------- the board: canvas, palette, size ---------- */

  useEffect(() => {
    const el = wrap.current;
    const cv = canvas.current;
    if (!el || !cv) return;
    const fontOf = () => getComputedStyle(el).getPropertyValue('--font-heading').trim() || 'system-ui, sans-serif';
    let r: SnakeRenderer;
    try { r = new SnakeRenderer(cv, readPalette(el)); } catch { return; }
    r.setPalette(readPalette(el), fontOf());
    renderer.current = r;
    if (run.current) r.setConfig(run.current.s.cfg);
    const size = () => r.resize(el.clientWidth, el.clientHeight, window.devicePixelRatio || 1);
    size();
    const ro = new ResizeObserver(size);
    ro.observe(el);
    // the theme (brand, light or dark) can change while playing: read the colours again
    const mo = new MutationObserver(() => r.setPalette(readPalette(el), fontOf()));
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'data-brand', 'data-theme'] });
    mo.observe(document.body, { attributes: true, attributeFilter: ['class', 'data-brand'] });
    return () => { ro.disconnect(); mo.disconnect(); renderer.current = null; };
  }, []);

  useEffect(() => { if (renderer.current) renderer.current.reducedMotion = still; }, [still]);

  useEffect(() => {
    if (!callout) return;
    const id = window.setTimeout(() => setCallout(null), 1300);
    return () => window.clearTimeout(id);
  }, [callout]);

  /* ---------- the loop: fixed steps, drawn at the display's rate ---------- */

  useEffect(() => {
    let raf = 0;
    let lastHud = 0;
    let lastLabel = 0;
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const r = run.current;
      const rd = renderer.current;
      if (!r) return;
      const a = api.current;
      if (phaseRef.current === 'playing' && r.s.status === 'playing') {
        const dt = r.last ? Math.min(250, now - r.last) : 0;
        r.last = now;
        r.acc += dt;
        let steps = 0;
        while (r.acc >= r.s.stepMs && r.s.status === 'playing' && steps < 4) {
          r.acc -= r.s.stepMs;
          r.prev.length = 0;
          for (const c of r.s.snake) r.prev.push(c);
          if (auto.current) { r.s.queue.length = 0; queueTurn(r.s, botDirection(r.s)); }
          const ev = tick(r.s);
          if (ev.length) { rd?.onEvents(ev, r.s, now); a.handle(ev, r.s); }
          steps++;
        }
        if (r.s.status !== 'playing') { r.acc = 0; a.finish(r); }
        r.alpha = r.s.status === 'playing' ? r.acc / r.s.stepMs : 1;
        if (steps && now - lastHud > 60) {
          lastHud = now;
          const next = a.readHud(r.s);
          setHud((h) => (sameHud(h, next) ? h : next));
        }
        if (now - lastLabel > 1500) { lastLabel = now; setBoardLabel(a.describe(r.s)); }
      } else {
        r.last = 0;
      }
      rd?.draw(r.s, r.prev, r.alpha, now);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, []);

  // 3, 2, 1, go
  useEffect(() => {
    if (phase !== 'countdown') return;
    if (count === 3) sound.count(false);
    const id = window.setTimeout(() => {
      if (count > 1) { setCount(count - 1); sound.count(false); }
      else if (count === 1) { setCount(0); sound.count(true); api.current.say(STRINGS[locale].go, true); }
      else { if (run.current) run.current.last = 0; setPhase('playing'); }
    }, count === 0 ? 350 : COUNT_MS);
    return () => window.clearTimeout(id);
  }, [phase, count, sound, locale]);

  // keys: arrows/WASD steer, Space/Escape/P pause and resume
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (target && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName))) return;
      const ph = phaseRef.current;
      const d = KEY_DIR[e.key];
      if (d !== undefined && (ph === 'playing' || ph === 'countdown')) {
        e.preventDefault();
        sound.unlock();
        api.current.turn(d);
        return;
      }
      const onButton = target?.tagName === 'BUTTON';
      const toggle = e.key === 'Escape' || ((e.key === ' ' || e.key === 'p' || e.key === 'P') && !onButton);
      if (!toggle) return;
      if (ph === 'playing' || ph === 'countdown') { e.preventDefault(); api.current.pause(); }
      else if (ph === 'paused') { e.preventDefault(); api.current.resume(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [sound]);

  // leaving the window or the tab pauses
  useEffect(() => {
    const away = () => api.current.pause();
    const vis = () => { if (document.visibilityState === 'hidden') api.current.pause(); };
    window.addEventListener('blur', away);
    document.addEventListener('visibilitychange', vis);
    return () => { window.removeEventListener('blur', away); document.removeEventListener('visibilitychange', vis); };
  }, []);

  // swipes on the board: a turn each time the finger has travelled far enough, without lifting it
  const swipe = useRef<{ id: number; x: number; y: number } | null>(null);
  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    swipe.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
    // The finger keeps steering when it slides off the board's edge. Only for a press on the board itself: capturing
    // a press on a key of a panel over the board would send its click to the board instead, and the key would do nothing.
    if (e.target === canvas.current) {
      try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* a pointer that is already gone */ }
    }
  };
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const sw = swipe.current;
    if (!sw || sw.id !== e.pointerId) return;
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
  const onPointerEnd = () => { swipe.current = null; };

  const toggleSound = () => {
    setSetting('muted', !muted);
    sound.unlock();
    if (muted) window.setTimeout(() => sound.click(), 30);
  };

  const exit = () => { setPhase((p) => (p === 'playing' || p === 'countdown' ? 'paused' : p)); onExit(); };
  const next = () => (onNext ? onNext() : onExit());
  const canPause = phase === 'playing' || phase === 'countdown';

  return (
    <div data-ui data-game="sarpele" className={cn('relative flex h-full min-h-[22rem] w-full flex-col overflow-hidden bg-background text-foreground select-none', className)}>
      <Hud t={t} hud={hud} title={title} hearts={hearts} best={bestScore} muted={muted} still={still} canPause={canPause}
        onPause={pause} onExit={exit} onToggleSound={toggleSound} pauseRef={pauseKey} buddy={{ cheers, won }} />
      <div className="flex min-h-0 flex-1 flex-col landscape:flex-row">
        <div ref={wrap} className="relative min-h-0 min-w-0 flex-1 touch-none"
          onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerEnd} onPointerCancel={onPointerEnd}>
          <canvas ref={canvas} role="img" aria-label={boardLabel} className="absolute inset-0 size-full" />
          {callout && phase === 'playing' && <Callout {...callout} />}
          {phase === 'countdown' && <Countdown n={count} t={t} still={still} />}
          {phase === 'intro' && (
            <Intro t={t} locale={locale} level={level} gems={gems} difficulty={level ? undefined : difficulty} best={bestScore} coarse={coarse}
              title={title} onStart={begin} onExit={onExit} />
          )}
          {phase === 'paused' && <PauseMenu t={t} onResume={resume} onRestart={restart} onExit={onExit} />}
          {phase === 'over' && outcome && (
            <Result t={t} outcome={outcome} level={level} title={title} best={bestScore} still={still} goal={hud.goal}
              hasNext={!!onNext} onNext={next} onRetry={restart} onExit={onExit} />
          )}
        </div>
        {coarse && phase !== 'intro' && phase !== 'over' && <DPad t={t} onTurn={turn} className="shrink-0 self-center p-3" />}
      </div>
      <p className="sr-only" aria-live="polite" aria-atomic="true">{said}</p>
    </div>
  );
}
