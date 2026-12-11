import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { GameHost } from '@/engine-kit/host/GameHost';
import { loadLevel, type LoadedLevel, type RemoteLevelSource } from '@/engine-kit/loadLevel';
import { LockedLevelSheet } from '@/engine-kit/LockedLevelSheet';
import { isPlayable } from '@/platform/entitlements/access';
import { EngineNotFoundError, LevelInvalidError, LevelLockedError, LevelNotFoundError } from '@/engine-kit/errors';
import { Backdrop } from '@/engine-kit/stage/Backdrop';
import { CharacterRenderer } from '@/engine-kit/characters/CharacterRenderer';
import { bandOf, getGame, levelsOf } from '@/platform/catalog/catalog';
import { useProgress } from '@/platform/progress/progressStore';
import { useLocale } from '@/platform/i18n/useLocale';
import { audio } from '@/platform/audio/AudioManager';
import { ErrorPanel } from '@/ui/ErrorPanel';
import { Loader } from '@/ui/Loader';
import { Sticker } from '@/ui/Sticker';
import { RotatePrompt } from '@/ui/RotatePrompt';
import { PlayErrorBoundary } from './Play/PlayErrorBoundary';
import { useWakeLock } from './Play/useWakeLock';
import { useFullscreen } from './Play/useFullscreen';
import { useSettings } from '@/platform/settings/settingsStore';
import { DEV_TOOLS } from '@/platform/devTools';

/** The reach overlay of Phase 8 exists only in development and in builds made with VITE_DEV_TOOLS=on (the e2e build). */
const ReachOverlay = DEV_TOOLS ? lazy(() => import('@/dev/ReachOverlay')) : null;

type LoadState = { status: 'loading' } | { status: 'ready'; loaded: LoadedLevel } | { status: 'error'; code: 'not-found' | 'invalid' | 'engine-load' }
  | { status: 'locked'; reason: 'no-plan' | 'offline' };

const PLATFORM = import.meta.env.VITE_PLATFORM === 'on';
/** Plus levels come from the API in the platform build (doc 18 §6); the games-only build has every level bundled. */
const remote: RemoteLevelSource | undefined = PLATFORM
  ? (gameId, levelId) => import('@/platform/entitlements/remoteLevels').then((m) => m.remoteLevelSource(gameId, levelId))
  : undefined;

/** The only place that knows the catalog and the stores: it loads the level and wires the host (doc 12 §C.3). */
export function Play() {
  const { gameId = '', levelId = '' } = useParams();
  const navigate = useNavigate();
  const { t } = useTranslation(['game', 'common']);
  const { p } = useLocale();
  const [retryKey, setRetryKey] = useState(0);
  const [state, setState] = useState<LoadState>({ status: 'loading' });
  const classroom = useSettings((s) => s.classroomMode);
  useWakeLock(classroom && state.status !== 'error');
  const fullscreen = useFullscreen();

  useEffect(() => {
    let cancelled = false;
    // The check is made here, when the level opens: a plan that lapses later never interrupts it (doc 13 Phase 17 §13).
    if (!isPlayable(levelId)) {
      setState({ status: 'locked', reason: 'no-plan' });
      void audio.speak('shared.locked');
      return;
    }
    setState({ status: 'loading' });
    loadLevel(gameId, levelId, remote).then(
      (loaded) => { if (!cancelled) setState({ status: 'ready', loaded }); },
      (err: unknown) => {
        if (cancelled) return;
        if (err instanceof LevelLockedError) {
          setState({ status: 'locked', reason: err.reason });
          void audio.speak(err.reason === 'offline' ? 'shared.locked.offline' : 'shared.locked');
          return;
        }
        console.error(err);
        const code = err instanceof LevelNotFoundError ? 'not-found'
          : err instanceof LevelInvalidError || err instanceof EngineNotFoundError || (err as { name?: string })?.name === 'ZodError' ? 'invalid' : 'engine-load';
        setState({ status: 'error', code });
      },
    );
    return () => { cancelled = true; };
  }, [gameId, levelId, retryKey]);

  const game = getGame(gameId);
  const progress = useProgress.getState();
  const siblings = useMemo(() => levelsOf(gameId).map((l) => ({
    id: l.id, order: l.order, title: p(l.title), completed: (progress.levels[l.id]?.completions ?? 0) > 0, locked: !isPlayable(l.id),
  })),
    [gameId, levelId, retryKey]); // eslint-disable-line react-hooks/exhaustive-deps
  const index = siblings.findIndex((s) => s.id === levelId);
  // „Mai departe” never leads a child into a lock: past the last open level of the run there is no next.
  const following = index >= 0 ? siblings[index + 1] ?? null : null;
  const next = following && !following.locked ? following : null;
  const current = siblings[index];
  const bandComplete = !!(game && current && next && bandOf(game, current.order) !== bandOf(game, next.order));
  const bandLabels = game && current && next ? { current: p(game.bands[bandOf(game, current.order)]!.label), next: p(game.bands[bandOf(game, next.order)]!.label) } : undefined;
  const bandStickers = useMemo(() => {
    if (!game || !current || !bandComplete) return undefined;
    const band = bandOf(game, current.order);
    return levelsOf(gameId).filter((l) => bandOf(game, l.order) === band).map((l) => l.sticker);
  }, [game, gameId, current, bandComplete]);
  const exit = () => navigate(`/jocuri/${gameId}`);
  const art = <CharacterRenderer character="martinel" size={160} mouth="oh" />;

  return (
    <>
      <RotatePrompt />
      {state.status === 'loading' && (
        <div style={{ position: 'fixed', inset: 0 }}>
          <Backdrop theme="meadow-morning" animated={false} />
          <div style={{ position: 'relative' }}><Loader text={t('loading')} art={<CharacterRenderer character={game?.mascot === 'martinel' ? 'martinel' : 'tup'} size={160} />} /></div>
        </div>
      )}
      {state.status === 'locked' && <LockedLevelSheet reason={state.reason} art={art} onBack={exit}
        onAdults={PLATFORM && !classroom ? () => navigate('/planuri') : undefined} />}
      {state.status === 'error' && (
        <ErrorPanel art={art} message={t(state.code === 'not-found' ? 'error.notFound' : state.code === 'invalid' ? 'error.invalid' : 'error.engineLoad')}
          actions={state.code === 'engine-load'
            ? [{ label: t('error.retry'), onAction: () => setRetryKey((k) => k + 1), primary: true }, { label: t('common:back.games'), onAction: () => navigate('/jocuri') }]
            : [{ label: t('common:back.levels'), onAction: exit, primary: true }]} />
      )}
      {state.status === 'ready' && (
        <PlayErrorBoundary key={`${levelId}:${retryKey}`} onRestart={() => setRetryKey((k) => k + 1)} onBack={exit}>
          <GameHost key={`${levelId}:${retryKey}`} fullscreen={fullscreen} loaded={state.loaded} siblings={siblings} nextLevelId={next?.id ?? null}
            bandComplete={bandComplete} bandLabels={bandLabels} bandStickers={bandStickers}
            renderSticker={(id, size) => <Sticker id={id} size={size} />}
            onCompleted={(a) => {
              useProgress.getState().recordCompletion({ ...a, levelId, gameId });
              if (next) void loadLevel(gameId, next.id, remote).then((l) => audio.preloadLevel(l.level, l.engine.audio(l.level.config))).catch(() => {});
            }}
            onAbandoned={(a) => useProgress.getState().recordAbandon({ ...a, levelId, gameId })}
            onNavigate={(to) => {
              if (to === 'exit') exit();
              else if (to === 'album') navigate('/album');
              else navigate(`/joaca/${gameId}/${to.levelId}`, { replace: true });
            }} />
        </PlayErrorBoundary>
      )}
      {ReachOverlay && state.status === 'ready' && new URLSearchParams(window.location.search).has('reach') && <Suspense fallback={null}><ReachOverlay /></Suspense>}
    </>
  );
}
