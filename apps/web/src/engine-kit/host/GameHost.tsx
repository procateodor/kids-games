import { useCallback, useEffect, useMemo, useReducer, useRef, useState, type ReactNode } from 'react';
import { flushSync } from 'react-dom';
import { useTranslation } from 'react-i18next';
import { audio } from '@/platform/audio/AudioManager';
import { AudioScope } from '@/platform/audio/useAudio';
import { useFullscreenState } from '@/ui/useFullscreenState';
import { voiceText } from '@/platform/audio/voice';
import { useSettings, selectAutoHints, selectSpeedFactor } from '@/platform/settings/settingsStore';
import { useReducedMotionSetting } from '@/platform/settings/useReducedMotionSetting';
import { useLocale } from '@/platform/i18n/useLocale';
import { Backdrop, type ThemeId } from '../stage/Backdrop';
import { Stage } from '../stage/Stage';
import { useStage } from '../stage/StageContext';
import { wait } from '../stage/play';
import type { LoadedLevel } from '../loadLevel';
import type { Emitted, EngineEventBase, SharedEvent } from '../types';
import { Hud } from '../hud/Hud';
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
import { samplePerfOnce } from '@/platform/perf/perf';
import css from './GameHost.module.css';

export type AttemptSummary = Pick<Attempt, 'moves' | 'runs' | 'retries' | 'hintsShown' | 'restarts'> & { durationMs: number };

export interface GameHostProps {
  loaded: LoadedLevel;
  /** Levels of the same game, in order, from the level index: HUD dots and the teacher bar's strip. */
  /** The game's levels; `locked` ones (a plan opens them) are skipped by previous and next. */
  siblings: Array<{ id: string; order: number; title: string; completed: boolean; locked?: boolean }>;
  nextLevelId: string | null;
  bandComplete: boolean;
  /** Labels for the band-complete overlay; the kit does not read the catalog. */
  bandLabels?: { current: string; next: string };
  /** The stickers of the band just completed, shown in a row on the band-complete overlay (doc 04 §6). */
  bandStickers?: string[];
  onCompleted(attempt: AttemptSummary): void;
  onAbandoned(attempt: AttemptSummary): void;
  onNavigate(to: { levelId: string } | 'exit' | 'album'): void;
  mode?: 'play' | 'preview';
  renderSticker?(id: string, size: number): ReactNode;
  /** The Play route's fullscreen state (`useFullscreen`, doc 10 §3.3); without it the host reads the document. */
  fullscreen?: { status: 'on' | 'off' | 'unavailable'; toggle(): void };
}

type AnyState = unknown;
type AnyEvent = EngineEventBase;
const isShared = (e: EngineEventBase): e is SharedEvent => e.type === 'feedback/retry' || e.type === 'feedback/notice' || e.type === 'feedback/partial';

/** Runs one loaded level: session, event queue, hints, audio, success, teacher controls (doc 05 §6, doc 12 §C.3). */
export function GameHost(props: GameHostProps) {
  const { level } = props.loaded;
  const { p } = useLocale();
  return (
    <div className={css.host} data-testid="game-host" data-mode={props.mode ?? 'play'} id="game-host">
      <Backdrop theme={((level.config as { theme?: string }).theme ?? 'meadow-morning') as ThemeId} animated={props.mode !== 'preview'} />
      <AudioScope engineId={level.engine}>
        <Stage label={p(level.title)}>
          <HostInner {...props} />
        </Stage>
      </AudioScope>
    </div>
  );
}

function HostInner({ loaded, siblings, nextLevelId, bandComplete, bandLabels, bandStickers, onCompleted, onAbandoned, onNavigate, mode = 'play', renderSticker, fullscreen }: GameHostProps) {
  const { level, engine } = loaded;
  const preview = mode === 'preview';
  const { t } = useTranslation('game');
  const { locale, p } = useLocale();
  const settings = useSettings();
  const speed = selectSpeedFactor(settings);
  const autoOn = selectAutoHints(settings);
  const reduced = useReducedMotionSetting(settings.reducedMotion);
  const stage = useStage();

  const [session, sessionDispatch] = useReducer(sessionReducer<AnyState>, level.hints.length, initialSession);
  const sessionRef = useRef(session);
  sessionRef.current = session;
  const queue = useEventQueue<AnyState, AnyEvent>(speed);

  const [banner, setBanner] = useState<{ mode: BannerMode; text: string }>({ mode: 'instruction', text: p(level.instruction.text) });
  const bannerTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const flashBanner = useCallback((mode: BannerMode, text: string) => {
    clearTimeout(bannerTimer.current);
    setBanner({ mode, text });
    bannerTimer.current = setTimeout(() => setBanner({ mode: 'instruction', text: p(level.instruction.text) }), 4000);
  }, [level, p]);
  useEffect(() => { setBanner({ mode: 'instruction', text: p(level.instruction.text) }); }, [locale]); // eslint-disable-line react-hooks/exhaustive-deps

  const [bubble, setBubble] = useState<number | null>(null);
  const [nudge, setNudge] = useState(false);
  const [teacher, setTeacher] = useState(false);
  const [overlay, setOverlay] = useState(false);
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
  const wasCompleted = useMemo(() => siblings.find((s) => s.id === level.id)?.completed ?? false, []); // eslint-disable-line react-hooks/exhaustive-deps
  const { speaking } = useSyncSpeaking();

  // ---------------------------------------------------------------- hints
  const hintsRef = useRef<{ onIdle(ms: number): void } | null>(null);
  const idle = useIdleTimer(!preview && session.phase === 'playing' && !queue.busy && !teacher, (ms) => hintsRef.current?.onIdle(ms));
  const showHint = useCallback((index: number, automatic: boolean) => {
    const hint = level.hints[index];
    if (!hint) return;
    setBubble(index);
    flashBanner('hint', p(hint.text));
    audio.playSfx('sfx.hint');
    setTimeout(() => void audio.speak(hint.voice), 150);
    sessionDispatch({ type: 'HINT_SHOWN', index, automatic });
    idle.reset();
  }, [level, flashBanner, p, idle]);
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
        if (engine.evaluate(step.state, level.config).solved) sessionDispatch({ type: 'SOLVED' });
        else hints.checkStruggle();
      },
    );
  }, [preview, engine, level, queue, stage, idle, hints, locale]);

  const restart = useCallback(() => {
    if (sessionRef.current.phase !== 'playing' && sessionRef.current.phase !== 'success') return;
    queue.reset();
    audio.stopAll();
    setOverlay(false); setBubble(null); setNudge(false); setTeacher(false);
    hints.resetAttempt();
    idle.reset();
    introMode.current = 'quiet';
    completedOnce.current = false;
    revealed.current = false;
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
  const demoResolve = useRef<() => void>(() => {});

  const startFromGate = async () => {
    await audio.unlock();
    gatePassed.current = true;
    setGate(false);
  };

  // ---------------------------------------------------------------- success (doc 05 §6.7, doc 08 §6)
  useEffect(() => {
    if (session.phase !== 'success' || preview) return;
    if (!completedOnce.current) {
      completedOnce.current = true;
      const a = sessionRef.current.attempt;
      onCompleted({ moves: a.moves, runs: a.runs, retries: a.retries, hintsShown: a.hintsShown, restarts: a.restarts, durationMs: Math.round(performance.now() - a.startedAt) });
    }
    setBubble(null);
    hints.stopPulsing();
    audio.playSfx('sfx.success');
    // Doc 08 §6: V is the success line's length, capped at 3 s; with no file the caption stands for about 1.5 s.
    const V = Math.min(3000, audio.lineDurationMs(level.success.voice) ?? 1500);
    const timers: ReturnType<typeof setTimeout>[] = [];
    timers.push(setTimeout(() => {
      const caption = revealed.current ? voiceText(level.success.voice, locale) : undefined;
      if (caption) { clearTimeout(bannerTimer.current); setBanner({ mode: 'notice', text: caption }); }
      void audio.speak(level.success.voice, { enqueue: true });
    }, 400));
    timers.push(setTimeout(() => void audio.speak(audio.nextInGroup('shared.success', 4), { enqueue: true }), 400 + V + 150));
    timers.push(setTimeout(() => {
      if (confetti.current) fireConfetti(confetti.current, bandComplete || nextLevelId === null ? 'band' : 'level', { reduced, lowPerf: document.documentElement.dataset.perf === 'low' });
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
    onAbandoned({ moves: a.moves, runs: a.runs, retries: a.retries, hintsShown: a.hintsShown, restarts: a.restarts, durationMs: Math.max(0, Math.round(performance.now() - a.startedAt)) });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // ---------------------------------------------------------------- shared keys (doc 05 §8.4)
  const overlayPrimary = useRef<() => void>(() => {});
  useEffect(() => {
    if (preview) return;
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || e.ctrlKey || e.metaKey || e.altKey) return;
      const k = e.key.toLowerCase();
      if (e.key === 'Escape') { if (!document.fullscreenElement || teacher) setTeacher((v) => !v); }
      else if (k === 'r') restart();
      else if (k === 'h' && sessionRef.current.phase === 'playing') hints.showNext();
      else if (k === 'm') settings.set('muted', !settings.muted);
      else if (k === 'n' && overlay) overlayPrimary.current();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [preview, teacher, restart, hints, settings, overlay]);

  // ---------------------------------------------------------------- render
  const Scene = engine.Scene;
  const sceneState = session.shown;
  const interactive = !preview && session.phase === 'playing' && !queue.busy && !teacher;
  // The first level after load measures the frame rate once (doc 11 §D.3.8).
  useEffect(() => { if (!preview && session.phase === 'playing') void samplePerfOnce(); }, [preview, session.phase]);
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

  const variant: 'level' | 'level-replay' | 'band' | 'game' = nextLevelId === null ? 'game' : bandComplete ? 'band' : wasCompleted ? 'level-replay' : 'level';
  const primary = variant === 'game'
    ? { label: t('success.album'), icon: 'sticker' as const, onSelect: () => onNavigate('album') }
    : { label: t('success.next'), icon: 'next' as const, onSelect: () => { void audio.speak('shared.next'); onNavigate({ levelId: nextLevelId! }); } };
  overlayPrimary.current = primary.onSelect;

  return (
    <>
      {sceneState !== null && (
        <Scene key={session.sceneKey} level={level} state={sceneState} interactive={interactive} busy={queue.busy}
          dispatch={dispatch} registerDirector={registerDirector} />
      )}
      {!preview && (
        <>
          <Hud order={order} title={p(level.title)} total={siblings.length || 1} done={done} minimal={session.phase === 'loading'}
            hintPulse={hints.pulse} hintPulsing={hints.pulsing} muted={settings.muted} soundAvailable={!audio.locked || !gatePassed.current}
            onExit={() => onNavigate('exit')} onHint={() => { if (session.phase === 'playing') hints.showNext(); }}
            onToggleSound={() => settings.set('muted', !settings.muted)} onRestart={restart} onOpenTeacherBar={() => setTeacher(true)} />
          {session.phase !== 'loading' && session.phase !== 'error' && (
            <InstructionBanner mode={banner.mode} text={banner.text} speaking={!!speaking} voiceOn={settings.voiceEnabled && !settings.muted}
              onReplay={() => { setBanner({ mode: 'instruction', text: p(level.instruction.text) }); void audio.speak(level.instruction.voice); }} />
          )}
          <HintBubble hint={bubble === null ? null : level.hints[bubble] ?? null} text={bubble === null ? '' : p(level.hints[bubble]!.text)} onDone={() => setBubble(null)} />
          <RetryNudge visible={nudge} />
          {gate && <StartGate onStart={() => void startFromGate()} />}
          <TeacherBar open={teacher} onClose={() => setTeacher(false)} levels={siblings} currentId={level.id}
            onPickLevel={(id) => onNavigate({ levelId: id })} onAction={teacherAction} onSpeed={(v) => settings.set('speed', v)}
            canPrevious={!!previousId} canNext={!!nextOpenId} onLocked={() => void audio.speak('shared.locked')}
            muted={settings.muted} voiceEnabled={settings.voiceEnabled} speed={settings.speed}
            fullscreen={fs.status} classroom={settings.classroomMode} />
          {overlay && session.phase === 'success' && (
            <SuccessOverlay variant={variant} renderSticker={renderSticker} sticker={level.success.sticker} reduced={reduced}
              bandStickers={variant === 'band' ? bandStickers : undefined}
              onStickerLanded={() => audio.playSfx('sfx.sticker')}
              title={variant === 'band' ? t('success.bandTitle', { band: bandLabels?.current ?? '' }) : variant === 'game' ? t('success.gameTitle') : t('success.title')}
              caption={variant === 'band' ? t('success.bandCaption', { next: bandLabels?.next ?? '' }) : variant === 'game' ? t('success.gameCaption') : variant === 'level-replay' ? t('success.replay') : t('success.newSticker')}
              primary={primary} secondary={{ label: t('success.again'), icon: 'restart', onSelect: restart }} />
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
