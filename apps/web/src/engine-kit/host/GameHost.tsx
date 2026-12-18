import { useCallback, useContext, useEffect, useLayoutEffect, useMemo, useReducer, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import { createPortal, flushSync } from 'react-dom';
import { useTranslation } from 'react-i18next';
import { audio } from '@/platform/audio/AudioManager';
import { AudioScope } from '@/platform/audio/useAudio';
import { useFullscreenState } from '@/ui/useFullscreenState';
import { subscribeVoiceScript, voiceScriptVersion, voiceText } from '@/platform/audio/voice';
import { useSettings, selectAutoHints, selectSpeedFactor } from '@/platform/settings/settingsStore';
import { useReducedMotionSetting } from '@/platform/settings/useReducedMotionSetting';
import { useLocale } from '@/platform/i18n/useLocale';
import { Backdrop, type ThemeId } from '../stage/Backdrop';
import { Stage } from '../stage/Stage';
import { useStage } from '../stage/StageContext';
import { AnchorLookup } from '../anchors/AnchorLookup';
import { wait } from '../stage/play';
import type { LoadedLevel } from '../loadLevel';
import type { Emitted, EngineEventBase, HintSpec, SharedEvent } from '../types';
import { Hud } from '../hud/Hud';
import { useChromeMetrics } from '../hud/chrome';
import { InstructionBanner, type BannerMode } from '../hud/InstructionBanner';
import { TeacherBar, type TeacherAction } from '../hud/TeacherBar';
import { GhostHand } from '../feedback/GhostHand';
import { HintBubble } from '../feedback/HintBubble';
import { RetryNudge } from '../feedback/RetryNudge';
import { ConfettiCanvas, fireConfetti } from '../feedback/Confetti';
import { SuccessOverlay } from '../feedback/SuccessOverlay';
import { initialSession, sessionReducer, type Attempt } from './sessionReducer';
import { useEventQueue, type Director } from './useEventQueue';
import { useHints } from './useHints';
import { useIdleTimer } from './useIdleTimer';
import { StartGate } from './StartGate';
import { hintTarget as retargetHint } from './hintTarget';
import { samplePerfOnce } from '@/platform/perf/perf';
import css from './GameHost.module.css';

export type AttemptSummary = Pick<Attempt, 'moves' | 'runs' | 'retries' | 'hintsShown' | 'restarts'> & { durationMs: number; record?: number };

export interface GameHostProps {
  loaded: LoadedLevel;
  /** The child's best on this level (D-119), for engines that keep a record. */
  personalBest?: number;
  /** Levels of the same game, in order, from the level index: HUD dots and the teacher bar's strip. */
  /** The game's levels; `locked` ones (a plan opens them) are skipped by previous and next. */
  siblings: Array<{ id: string; order: number; title: string; completed: boolean; locked?: boolean; sticker?: string; stars?: 0 | 1 | 2 | 3; band?: number; bandEnd?: boolean }>;
  nextLevelId: string | null;
  bandComplete: boolean;
  /** Labels for the band-complete overlay; the kit does not read the catalog. */
  bandLabels?: { current: string; next: string };
  /** The stickers of the band just completed, shown in a row on the band-complete overlay (doc 04 §6). */
  bandStickers?: string[];
  onCompleted(attempt: AttemptSummary): void;
  onAbandoned(attempt: AttemptSummary): void;
  /** `games`: the library (the end of a game's celebration). */
  onNavigate(to: { levelId: string } | 'exit' | 'album' | 'games'): void;
  mode?: 'play' | 'preview';
  renderSticker?(id: string, size: number): ReactNode;
  /** The Play route's fullscreen state (`useFullscreen`, doc 10 §3.3); without it the host reads the document. */
  fullscreen?: { status: 'on' | 'off' | 'unavailable'; toggle(): void };
  /** The game's mascot (the banner's speaker, the head on the HUD's stone, a friend on the celebration). Default Țup. */
  mascot?: string;
  /** Every sticker of the game, strung across the sky when the game is complete. */
  gameStickers?: string[];
  /** `next`: the level was reached with „Mai departe”: the scene cross-fades in, the friend hops a stone. */
  entrance?: 'next';
}

type AnyState = unknown;
type AnyEvent = EngineEventBase;
const isShared = (e: EngineEventBase): e is SharedEvent => e.type === 'feedback/retry' || e.type === 'feedback/notice' || e.type === 'feedback/partial';

/** Struggle that replays the level's demo once per attempt (games design: hints escalate to showing). */
const DEMO_AGAIN = { movesSinceProgress: 8, failedRuns: 3 };

/**
 * Consecutive first-try solves since the app loaded (games design: a streak). Returns the new count; on reaching 3 it
 * resets, so the streak line is spoken once per three. Held in memory, not in storage: doc 11 §A.7 lists every key and
 * sessionStorage stays empty (e2e/privacy.spec.ts), so „in a row” means until the page is reloaded.
 */
let firstTryStreak = 0;
export function countStreak(firstTry: boolean): number {
  const n = firstTry ? firstTryStreak + 1 : 0;
  firstTryStreak = n >= 3 ? 0 : n;
  return n;
}

/** Runs one loaded level: session, event queue, hints, audio, success, teacher controls (doc 05 §6, doc 12 §C.3). */
export function GameHost(props: GameHostProps) {
  const { level } = props.loaded;
  const { p } = useLocale();
  // The chrome (HUD, banner, teacher bar) is drawn in screen pixels over the stage, through a portal (hud/chrome.ts).
  const [chrome, setChrome] = useState<HTMLDivElement | null>(null);
  // While the success overlay is up the stage (and the overlay in it) is drawn over the chrome: on a phone in landscape
  // the overlay's page reaches the compact HUD's row of stones (the chrome is inert meanwhile).
  const [overlayUp, setOverlayUp] = useState(false);
  return (
    <div className={css.host} data-testid="game-host" data-mode={props.mode ?? 'play'} data-enter={props.entrance} data-overlay={overlayUp || undefined} id="game-host">
      <Backdrop theme={((level.config as { theme?: string }).theme ?? 'meadow-morning') as ThemeId} animated={props.mode !== 'preview'} />
      <AudioScope engineId={level.engine}>
        <Stage label={p(level.title)}>
          <HostInner {...props} chrome={chrome} onOverlay={setOverlayUp} />
        </Stage>
      </AudioScope>
      <div ref={setChrome} className={css.chrome} />
    </div>
  );
}

function HostInner({ loaded, personalBest, siblings, nextLevelId, bandComplete, bandLabels, bandStickers, onCompleted, onAbandoned, onNavigate, mode = 'play', renderSticker, fullscreen,
  mascot = 'tup', gameStickers, chrome, onOverlay }: GameHostProps & { chrome: HTMLDivElement | null; onOverlay?(up: boolean): void }) {
  const { level, engine } = loaded;
  // the engine's personal record for this attempt, if it keeps one (D-119)
  const recordOf = (state: unknown) => (state != null && engine.record ? engine.record(state as never, level.config as never) : undefined);
  const preview = mode === 'preview';
  const { t } = useTranslation('game');
  const { locale, p } = useLocale();
  const settings = useSettings();
  const speed = selectSpeedFactor(settings);
  const autoOn = selectAutoHints(settings);
  const reduced = useReducedMotionSetting(settings.reducedMotion);
  const stage = useStage();
  const lookup = useContext(AnchorLookup);

  const [session, sessionDispatch] = useReducer(sessionReducer<AnyState>, level.hints.length, initialSession);
  const sessionRef = useRef(session);
  sessionRef.current = session;
  const queue = useEventQueue<AnyState, AnyEvent>(speed);

  const [banner, setBanner] = useState<{ mode: BannerMode; text: string }>({ mode: 'instruction', text: p(level.instruction.text) });
  /**
   * The hint on show, with its target (retargeted to the check control when every slot is filled). One rule for every
   * game (review round 2): the hint's sentence is in its bubble only, beside what it is about; the banner keeps the
   * instruction, so the same sentence is never shown twice.
   */
  const [bubble, setBubble] = useState<{ index: number; hint: HintSpec } | null>(null);
  const hideBubble = useCallback(() => setBubble(null), []);
  const bannerTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  // Another line in the banner (a retry, a notice) takes the hint bubble away; the banner's return does too.
  const flashBanner = useCallback((mode: BannerMode, text: string) => {
    clearTimeout(bannerTimer.current);
    setBanner({ mode, text });
    setBubble(null);
    bannerTimer.current = setTimeout(() => { setBanner({ mode: 'instruction', text: p(level.instruction.text) }); setBubble(null); }, 4000);
  }, [level, p]);
  useEffect(() => { setBanner({ mode: 'instruction', text: p(level.instruction.text) }); }, [locale]); // eslint-disable-line react-hooks/exhaustive-deps

  const [nudge, setNudge] = useState(false);
  const [teacher, setTeacher] = useState(false);
  const [overlay, setOverlay] = useState(false);
  const overlayUp = overlay && session.phase === 'success';
  useEffect(() => { onOverlay?.(overlayUp); }, [overlayUp, onOverlay]);
  useEffect(() => () => onOverlay?.(false), [onOverlay]);
  const [gate, setGate] = useState(false);
  /** What the intro is waiting for, exposed to the end-to-end tests: the gate, or a skippable intro. */
  const [introStage, setIntroStage] = useState<'none' | 'gate' | 'skippable'>('none');
  const [demoActive, setDemoActive] = useState(false);
  const [live, setLive] = useState('');
  const [accepted, setAccepted] = useState(0);
  const confetti = useRef<HTMLCanvasElement>(null);
  const introMode = useRef<'full' | 'quiet'>('full');
  const gatePassed = useRef(false);
  const completedOnce = useRef(false);
  /** This level was solved in this visit: kept across „Din nou”, so a replay never claims a new sticker again. */
  const solvedHere = useRef(false);
  /** This success is a replay (solved before this visit, or already in it): read by the overlay's variant. */
  const replay = useRef(false);
  /** The success overlay is closing (an action was chosen): the host's own keys wait (R would race its action). */
  const overlayClosing = useRef(false);
  /** The demo was replayed for struggle in this attempt; and what the intro waits for while the demo plays. */
  const demoReplayed = useRef(false);
  const demoResolve = useRef<() => void>(() => {});
  /** This success's lines, chosen once: the level's line (a variant) and the shared one after it. */
  const celebration = useRef<{ line: string; shared: string } | null>(null);
  // A voice script that arrives late (a change of language, a slow load) re-renders the captions drawn from it.
  useSyncExternalStore(subscribeVoiceScript, voiceScriptVersion, voiceScriptVersion);
  const wasCompleted = useMemo(() => siblings.find((s) => s.id === level.id)?.completed ?? false, []); // eslint-disable-line react-hooks/exhaustive-deps
  const { speaking } = useSyncSpeaking();

  // ---------------------------------------------------------------- hints
  const hintsRef = useRef<{ onIdle(ms: number): void } | null>(null);
  const idle = useIdleTimer(!preview && session.phase === 'playing' && !queue.busy && !teacher, (ms) => hintsRef.current?.onIdle(ms));
  /** With every slot filled, any hint points at the engine's check control: nothing is left to place (hintTarget.ts). */
  const hintTarget = useCallback((highlight: string): string => retargetHint(highlight, stage.element(), lookup), [stage, lookup]);
  const showHint = useCallback((index: number, automatic: boolean) => {
    const hint = level.hints[index];
    if (!hint) return;
    setBubble({ index, hint: { ...hint, highlight: hintTarget(hint.highlight) } });
    // The banner goes back to the instruction (a retry's line may be on it); the bubble carries the hint's sentence,
    // and the live region reads it (the bubble is decorative to assistive technology).
    clearTimeout(bannerTimer.current);
    setBanner({ mode: 'instruction', text: p(level.instruction.text) });
    setLive(p(hint.text));
    audio.playSfx('sfx.hint');
    setTimeout(() => void audio.speak(hint.voice), 150);
    sessionDispatch({ type: 'HINT_SHOWN', index, automatic });
    idle.reset();
  }, [level, p, idle, hintTarget]);
  const hints = useHints({
    hints: level.hints, autoOn,
    fired: () => sessionRef.current.hintsFired, cursor: () => sessionRef.current.hintCursor, attempt: () => sessionRef.current.attempt,
    show: showHint,
  });
  hintsRef.current = hints;

  // ---------------------------------------------------------------- shared events and the director
  /** A reveal carries information, so the success line that follows it is captioned in the banner (doc 09 §8). */
  const revealed = useRef(false);
  const sceneDirector = useRef<Director<AnyState, AnyEvent>>(async () => {});
  const playShared = useCallback(async (e: SharedEvent, signal: AbortSignal) => {
    if (e.type === 'feedback/retry') {
      const voice = e.voice ?? audio.nextInGroup('shared.retry', 3);
      audio.playSfx('sfx.retry');
      setTimeout(() => setNudge(true), 100);
      setTimeout(() => setNudge(false), 2500);
      flashBanner('retry', voiceText(voice, locale) ?? '');
      setTimeout(() => { if (!signal.aborted) void audio.speak(voice); }, 250);
      setLive(voiceText(voice, locale) ?? '');
      await wait(900 * speed, signal);
    } else if (e.type === 'feedback/notice') {
      if (e.voice) {
        flashBanner('notice', voiceText(e.voice, locale) ?? '');
        void audio.speak(e.voice, { cooldownMs: 6000 });
        setLive(voiceText(e.voice, locale) ?? '');
      }
    }
  }, [flashBanner, locale, speed]);
  useEffect(() => {
    queue.registerDirector(async (event: Emitted<AnyState, AnyEvent>, signal) => {
      if ((event as { type: string }).type.endsWith('/reveal')) revealed.current = true;
      if (isShared(event) && event.type !== 'feedback/partial') {
        await Promise.all([playShared(event, signal), sceneDirector.current(event, signal)]);
      } else await sceneDirector.current(event, signal);
    });
  }, [queue, playShared]);
  const registerDirector = useCallback((fn: Director<AnyState, AnyEvent>) => { sceneDirector.current = fn; }, []);

  // ---------------------------------------------------------------- dispatch (doc 05 §6.3)
  const dispatch = useCallback((action: unknown) => {
    const s = sessionRef.current;
    if (preview || s.phase !== 'playing' || queue.busyRef.current) return;
    const step = engine.reduce(s.logical, action, level.config);
    if (step.state === s.logical && step.events.length === 0) return;
    idle.reset();
    setNudge(false);
    setBubble(null);
    setAccepted((n) => n + 1);
    sessionDispatch({
      type: 'STEP', state: step.state,
      counts: { moves: step.counts?.moves ?? 0, runs: step.counts?.runs ?? 0 },
      retries: step.events.filter((e: EngineEventBase) => e.type === 'feedback/retry').length,
      partial: step.events.some((e: EngineEventBase) => e.type === 'feedback/partial'),
    });
    void queue.push(
      step.events,
      (shown) => { stage.flip.capture(); flushSync(() => sessionDispatch({ type: 'SHOW', state: shown })); },
      () => {
        sessionDispatch({ type: 'SHOW', state: step.state });
        setLive(engine.describe(step.state, level.config, locale));
        if (engine.evaluate(step.state, level.config).solved) { sessionDispatch({ type: 'SOLVED' }); return; }
        hints.checkStruggle();
        // Still stuck after the hints: the level's demo plays again, once per attempt (silent; automatic hints only).
        const a = sessionRef.current.attempt;
        if (level.demo && autoOn && !demoReplayed.current && (a.movesSinceProgress >= DEMO_AGAIN.movesSinceProgress || a.failedRuns >= DEMO_AGAIN.failedRuns)) {
          demoReplayed.current = true;
          demoResolve.current = () => {};
          setDemoActive(true);
        }
      },
    );
  }, [preview, engine, level, queue, stage, idle, hints, locale, autoOn]);

  const restart = useCallback(() => {
    if (sessionRef.current.phase !== 'playing' && sessionRef.current.phase !== 'success') return;
    queue.reset();
    audio.stopAll();
    setOverlay(false); setBubble(null); setNudge(false); setTeacher(false); setDemoActive(false);
    hints.resetAttempt();
    idle.reset();
    introMode.current = 'quiet';
    completedOnce.current = false;
    revealed.current = false;
    demoReplayed.current = false;
    overlayClosing.current = false;
    celebration.current = null;
    setBanner({ mode: 'instruction', text: p(level.instruction.text) });
    sessionDispatch({ type: 'RESTART', state: engine.init(level.config) });
  }, [queue, hints, idle, engine, level, p]);

  // ---------------------------------------------------------------- loading → intro → playing
  useEffect(() => {
    let cancelled = false;
    const ready = preview ? Promise.resolve() : Promise.race([
      Promise.all([audio.preloadEngine(level.engine, engine.audio(level.config).sfx), audio.preloadLevel(level, engine.audio(level.config))]),
      new Promise((r) => setTimeout(r, 4000)),
    ]);
    void ready.then(() => { if (!cancelled) sessionDispatch({ type: 'LOADED', state: engine.init(level.config) }); });
    return () => { cancelled = true; };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (session.phase !== 'intro') return;
    if (preview) { setDemoActive(true); return; }
    if (introMode.current === 'quiet') {
      const id = setTimeout(() => sessionDispatch({ type: 'INTRO_DONE', now: performance.now() }), 300);
      return () => clearTimeout(id);
    }
    if (audio.locked && !gatePassed.current) { setGate(true); setIntroStage('gate'); return; }
    setIntroStage('skippable');
    let skipped = false;
    const finish = () => { if (skipped) return; skipped = true; audio.stopVoice(); setDemoActive(false); sessionDispatch({ type: 'INTRO_DONE', now: performance.now() }); };
    audio.playSfx('sfx.start');
    const minDwell = wait(600, new AbortController().signal);
    const voice = audio.speak(level.instruction.voice, { enqueue: true });
    let demoDone: () => void = () => {};
    const demo = level.demo ? new Promise<void>((r) => { demoDone = r; setDemoActive(true); }) : Promise.resolve();
    demoResolve.current = demoDone;
    void Promise.all([minDwell, voice, demo]).then(finish);
    const skip = () => finish();
    window.addEventListener('pointerdown', skip, { capture: true, once: true });
    return () => { window.removeEventListener('pointerdown', skip, { capture: true }); setIntroStage('none'); };
  }, [session.phase, session.sceneKey, gate]); // eslint-disable-line react-hooks/exhaustive-deps

  const startFromGate = async () => {
    await audio.unlock();
    gatePassed.current = true;
    setGate(false);
  };

  // ---------------------------------------------------------------- success (doc 05 §6.7, doc 08 §6)
  useEffect(() => {
    if (session.phase !== 'success' || preview) return;
    // A struggle demo still playing stops: the level is solved.
    setDemoActive(false);
    replay.current = wasCompleted || solvedHere.current;
    solvedHere.current = true;
    if (!completedOnce.current) {
      completedOnce.current = true;
      const a = sessionRef.current.attempt;
      onCompleted({ moves: a.moves, runs: a.runs, retries: a.retries, hintsShown: a.hintsShown, restarts: a.restarts, durationMs: Math.round(performance.now() - a.startedAt), record: recordOf(sessionRef.current.logical) });
    }
    if (!celebration.current) {
      const a = sessionRef.current.attempt;
      // Variety (games design): the level's line rotates through its variants; a solve with no retry and no hint gets
      // a „perfect” line, and the third first-try solve in a row gets the streak line instead.
      const flawless = a.retries === 0 && a.hintsShown === 0;
      const streak = countStreak(flawless && a.restarts === 0);
      const has = (id: string) => voiceText(id, locale) !== undefined;
      const perfect = flawless ? audio.nextInGroup('shared.flawless', 3) : '';
      const shared = streak >= 3 && has('shared.streak.1') ? 'shared.streak.1' : perfect && has(perfect) ? perfect : audio.nextInGroup('shared.success', 4);
      celebration.current = { line: audio.nextVariant(level.success.voice), shared };
    }
    const { line, shared } = celebration.current;
    setBubble(null);
    hints.stopPulsing();
    audio.playSfx('sfx.success');
    // Doc 08 §6: V is the success line's length, capped at 3 s; with no file the caption stands for about 1.5 s.
    const V = Math.min(3000, audio.lineDurationMs(line) ?? 1500);
    const timers: ReturnType<typeof setTimeout>[] = [];
    timers.push(setTimeout(() => {
      const caption = revealed.current ? voiceText(line, locale) : undefined;
      if (caption) { clearTimeout(bannerTimer.current); setBanner({ mode: 'notice', text: caption }); }
      void audio.speak(line, { enqueue: true });
    }, 400));
    timers.push(setTimeout(() => void audio.speak(shared, { enqueue: true }), 400 + V + 150));
    timers.push(setTimeout(() => {
      // the big burst for a band's end, the game's last level and the game's completion (the finale)
      const finale = siblings.length > 0 && siblings.every((s) => s.id === level.id || s.completed);
      if (confetti.current && document.documentElement.dataset.theme !== 'contrast') fireConfetti(confetti.current, bandComplete || nextLevelId === null || finale ? 'band' : 'level', { reduced, lowPerf: document.documentElement.dataset.perf === 'low' });
      audio.playSfx('sfx.confetti');
    }, 400 + V + 350));
    timers.push(setTimeout(() => setOverlay(true), Math.min(400 + V + 1250, 3500)));
    const start = performance.now();
    const skip = () => { if (performance.now() - start >= 600) setOverlay(true); };
    window.addEventListener('pointerdown', skip, { capture: true });
    setLive(t('success.announce'));
    return () => { timers.forEach(clearTimeout); window.removeEventListener('pointerdown', skip, { capture: true }); };
  }, [session.phase]); // eslint-disable-line react-hooks/exhaustive-deps

  // ---------------------------------------------------------------- abandon on unmount (doc 05 §6.7)
  useEffect(() => () => {
    const s = sessionRef.current;
    audio.stopAll();
    if (preview || (s.phase !== 'intro' && s.phase !== 'playing') || s.attempt.moves === 0) return;
    const a = s.attempt;
    onAbandoned({ moves: a.moves, runs: a.runs, retries: a.retries, hintsShown: a.hintsShown, restarts: a.restarts, durationMs: Math.max(0, Math.round(performance.now() - a.startedAt)), record: recordOf(s.logical) });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // ---------------------------------------------------------------- shared keys (doc 05 §8.4)
  useEffect(() => {
    if (preview) return;
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || e.ctrlKey || e.metaKey || e.altKey) return;
      const k = e.key.toLowerCase();
      // The teacher bar is in the chrome, inert under the success overlay: Escape does nothing there.
      if (e.key === 'Escape') { if (!overlayUp && (!document.fullscreenElement || teacher)) setTeacher((v) => !v); }
      else if (k === 'r') { if (!overlayClosing.current) restart(); }
      else if (k === 'h' && sessionRef.current.phase === 'playing') hints.showNext();
      else if (k === 'm') settings.set('muted', !settings.muted);
      // N („Mai departe”) is the success overlay's own key: it goes through the overlay's closing.
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [preview, teacher, restart, hints, settings, overlayUp]);

  // ---------------------------------------------------------------- render
  const Scene = engine.Scene;
  const sceneState = session.shown;
  const interactive = !preview && session.phase === 'playing' && !queue.busy && !teacher;
  // The first level after load measures the frame rate once (doc 11 §D.3.8).
  useEffect(() => { if (!preview && session.phase === 'playing') void samplePerfOnce(); }, [preview, session.phase]);
  // A painted glade over the host's backdrop (art/glade) marks the host `data-glade`: the backdrop's ambient loops stop
  // under it in every browser (the CSS used :has(), above the Firefox floor).
  const hasScene = sceneState !== null;
  useLayoutEffect(() => {
    const host = stage.element()?.closest<HTMLElement>('[data-testid="game-host"]');
    if (!host) return;
    host.toggleAttribute('data-glade', !!stage.element()?.querySelector('[data-glade]'));
    return () => host.removeAttribute('data-glade');
  }, [stage, hasScene, session.sceneKey]);
  // Low-performance devices pause ambient loops while the event queue plays (doc 08 §8).
  useEffect(() => {
    const html = document.documentElement;
    if (html.dataset.perf !== 'low' || document.hidden) return;
    if (queue.busy) html.setAttribute('data-ambient', 'paused'); else html.removeAttribute('data-ambient');
  }, [queue.busy]);
  const order = level.order;
  const done = siblings.filter((s) => s.completed).map((s) => s.order);
  const docFs = useFullscreenState();
  const fs = fullscreen ?? { status: !docFs.enabled ? 'unavailable' as const : docFs.on ? 'on' as const : 'off' as const, toggle: docFs.toggle };

  const here = siblings.findIndex((s) => s.id === level.id);
  const previousId = here > 0 ? siblings.slice(0, here).reverse().find((s) => !s.locked)?.id : undefined;
  const nextOpenId = here >= 0 ? siblings.slice(here + 1).find((s) => !s.locked)?.id : undefined;
  const teacherAction = (a: TeacherAction) => {
    switch (a) {
      case 'previous': if (previousId) onNavigate({ levelId: previousId }); break;
      case 'next': if (nextOpenId) onNavigate({ levelId: nextOpenId }); break;
      case 'replay-instruction': setTeacher(false); flashBanner('instruction', p(level.instruction.text)); void audio.speak(level.instruction.voice); break;
      case 'hint': setTeacher(false); hints.showNext(); break;
      case 'restart': restart(); break;
      case 'toggle-sound': settings.set('muted', !settings.muted); break;
      case 'toggle-voice': settings.set('voiceEnabled', !settings.voiceEnabled); break;
      case 'toggle-fullscreen': fs.toggle(); break;
      case 'exit': onNavigate('exit'); break;
    }
  };

  // The game's finale when every level of the game is done, this one included: the first time the game becomes complete,
  // wherever that level is (a level skipped and solved last), and again on the last level. Past the last open level
  // otherwise, „Mai departe” leads to the first level still to do, else to the game's page. A level solved before (or
  // already in this visit, then „Din nou”) is a replay: no new sticker.
  const allDone = siblings.length > 0 && siblings.every((s) => s.id === level.id || s.completed);
  const solvedBefore = replay.current;
  const variant: 'level' | 'level-replay' | 'band' | 'game' = allDone && (nextLevelId === null || !solvedBefore) ? 'game'
    : bandComplete ? 'band' : solvedBefore ? 'level-replay' : 'level';
  const onward = nextLevelId ?? siblings.find((s) => s.id !== level.id && !s.completed && !s.locked)?.id ?? null;
  const primary = variant === 'game'
    ? { label: t('success.album'), icon: 'sticker' as const, onSelect: () => onNavigate('album') }
    : { label: t('success.next'), icon: 'next' as const, onSelect: () => { void audio.speak('shared.next'); onNavigate(onward ? { levelId: onward } : 'exit'); } };
  const secondary = variant === 'game'
    ? { label: t('success.games'), icon: 'home' as const, onSelect: () => onNavigate('games') }
    : { label: t('success.again'), icon: 'restart' as const, onSelect: restart };
  const friends = [mascot, mascot === 'martinel' ? 'tup' : 'martinel'];
  /** The current level's stone in the HUD, in stage units: „Mai departe” shrinks the sticker into it. */
  const stone = () => {
    const el = chrome?.querySelector<HTMLElement>('[data-hud-stones] [data-state="current"]');
    if (!el) return null;
    const r = el.getBoundingClientRect();
    const c = stage.toStage(r.left + r.width / 2, r.top + r.height / 2);
    return { x: c.x, y: c.y, size: Math.max(r.width, r.height) / stage.scale };
  };
  const m = useChromeMetrics(chrome, stage.scale, settings.classroomMode);
  // At least 16 CSS px everywhere (children of 3–6 read along with an adult): the compact banner has two lines and
  // a smaller head and padding (InstructionBanner.module.css) so the words keep their size.
  const bannerPx = m.compact ? Math.min(22, Math.max(18, Math.round(m.B * 0.36))) : Math.max(16, Math.round(44 * stage.scale));

  return (
    <>
      {/* Under the success overlay (a modal dialog) the scene and the chrome are inert: no taps, no Tab stops. */}
      <div className={css.scene} inert={overlayUp}>
        {sceneState !== null && (
          <Scene key={session.sceneKey} level={level} state={sceneState} interactive={interactive} busy={queue.busy}
            dispatch={dispatch} registerDirector={registerDirector} personalBest={personalBest} />
        )}
      </div>
      {!preview && (
        <>
          {chrome && createPortal(
            <div className={css.chromeRoot} style={m.vars} data-compact={m.compact || undefined} data-phase={overlay ? 'success' : session.phase} inert={overlayUp}>
              <Hud order={order} title={p(level.title)} total={siblings.length || 1} done={done} path={siblings} minimal={session.phase === 'loading'} size={m.B} mascot={mascot}
                hintPulse={hints.pulse} hintPulsing={hints.pulsing} muted={settings.muted} soundAvailable={!audio.locked || !gatePassed.current}
                onExit={() => onNavigate('exit')} onHint={() => { if (session.phase === 'playing') hints.showNext(); }}
                onToggleSound={() => settings.set('muted', !settings.muted)} onRestart={restart} onOpenTeacherBar={() => setTeacher(true)} />
              {session.phase !== 'loading' && session.phase !== 'error' && (
                <InstructionBanner mode={banner.mode} text={banner.text} speaking={!!speaking} voiceOn={settings.voiceEnabled && !settings.muted}
                  mascot={mascot} fontPx={bannerPx} compact={m.compact}
                  onReplay={() => { setBanner({ mode: 'instruction', text: p(level.instruction.text) }); void audio.speak(level.instruction.voice); }} />
              )}
              <TeacherBar open={teacher} onClose={() => setTeacher(false)} levels={siblings} currentId={level.id} size={m.B}
                onPickLevel={(id) => onNavigate({ levelId: id })} onAction={teacherAction} onSpeed={(v) => settings.set('speed', v)}
                canPrevious={!!previousId} canNext={!!nextOpenId} onLocked={() => void audio.speak('shared.locked')}
                muted={settings.muted} voiceEnabled={settings.voiceEnabled} speed={settings.speed}
                fullscreen={fs.status} classroom={settings.classroomMode} />
            </div>,
            chrome,
          )}
          <HintBubble hint={bubble?.hint ?? null} text={bubble ? p(bubble.hint.text) : ''} onDone={hideBubble} />
          <RetryNudge visible={nudge} />
          {gate && <StartGate mascot={mascot} onStart={() => void startFromGate()} />}
          {overlayUp && (
            <SuccessOverlay variant={variant} renderSticker={renderSticker} sticker={level.success.sticker} reduced={reduced}
              shiny={session.attempt.retries === 0 && session.attempt.hintsShown === 0} onLeave={() => { overlayClosing.current = true; }}
              bandStickers={variant === 'band' ? bandStickers : variant === 'game' ? gameStickers : undefined} mascots={friends} stone={stone}
              tertiary={variant === 'band' ? { label: t('success.album'), icon: 'sticker', onSelect: () => onNavigate('album') } : undefined}
              onStickerLanded={() => audio.playSfx('sfx.sticker')}
              title={variant === 'band' ? t('success.bandTitle', { band: bandLabels?.current ?? '' }) : variant === 'game' ? t('success.gameTitle') : t('success.title')}
              caption={variant === 'band' ? t('success.bandCaption', { next: bandLabels?.next ?? '' }) : variant === 'game' ? t('success.gameCaption') : variant === 'level-replay' ? t('success.replay') : t('success.newSticker')}
              primary={primary} secondary={secondary} />
          )}
          <ConfettiCanvas ref={confetti} />
          <div className="visually-hidden" aria-live="polite" data-testid="live-region">{live}</div>
          <span hidden data-testid="host-state" data-phase={session.phase} data-busy={queue.busy ? 'true' : 'false'} data-accepted={accepted} data-intro={introStage} />
        </>
      )}
      {demoActive && level.demo && (
        <GhostHand demo={level.demo} loop={preview} onDone={() => { setDemoActive(false); demoResolve.current(); }} />
      )}
    </>
  );
}

function useSyncSpeaking() {
  const [speaking, setSpeaking] = useState<string | null>(null);
  useEffect(() => audio.subscribe(() => setSpeaking(audio.getSnapshot().speaking?.lineId ?? null)), []);
  return { speaking };
}
