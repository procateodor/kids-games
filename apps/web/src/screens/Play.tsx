import { lazy, Suspense, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useNavigate, useParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { GameHost } from '@/engine-kit/host/GameHost';
import { loadLevel, type LoadedLevel, type RemoteLevelSource } from '@/engine-kit/loadLevel';
import { LockedLevelSheet } from '@/engine-kit/LockedLevelSheet';
import { isPlayable } from '@/platform/entitlements/access';
import { EngineNotFoundError, LevelInvalidError, LevelLockedError, LevelNotFoundError } from '@/engine-kit/errors';
import { Backdrop, type ThemeId } from '@/engine-kit/stage/Backdrop';
import { CharacterRenderer } from '@/engine-kit/characters/CharacterRenderer';
import { RotatePrompt } from '@/engine-kit/host/RotatePrompt';
import { bandOf, getGame, getLevel, levelsOf } from '@/platform/catalog/catalog';
import { useProgress } from '@/platform/progress/progressStore';
import { useDocumentTitle } from '@/ui/useDocumentTitle';
import { useLocale } from '@/platform/i18n/useLocale';
import { audio } from '@/platform/audio/AudioManager';
import { ErrorPanel } from '@/ui/ErrorPanel';
import { Card } from '@/ui/Card';
import { Sticker } from '@/ui/Sticker';
import { Loader } from '@/ui/Loader';
import { PlayErrorBoundary } from './Play/PlayErrorBoundary';
import { useWakeLock } from './Play/useWakeLock';
import { useFullscreen } from './Play/useFullscreen';
import { useSettings } from '@/platform/settings/settingsStore';
// Spelled out here (not imported from platform/devTools) so the bundler drops the tools' chunks from other builds.
const DEV_TOOLS = import.meta.env.DEV || import.meta.env.VITE_DEV_TOOLS === 'on';
import css from './Play.module.css';
import { useProgression } from '@/platform/progression/progressionStore';
import { levelStars } from '@/platform/progression/rules';
import { showToast } from '@/ui/toastStore';

/** The reach overlay of Phase 8 exists only in development and in builds made with VITE_DEV_TOOLS=on (the e2e build). */
const ReachOverlay = DEV_TOOLS ? lazy(() => import('@/dev/ReachOverlay')) : null;

type LoadState = { status: 'loading' } | { status: 'ready'; loaded: LoadedLevel } | { status: 'error'; code: 'not-found' | 'invalid' | 'engine-load' }
  | { status: 'locked'; reason: 'no-plan' | 'offline' };

const PLATFORM = import.meta.env.VITE_PLATFORM === 'on';
/** Plus levels come from the API in the platform build (doc 18 §6); the games-only build has every level bundled. */
const remote: RemoteLevelSource | undefined = PLATFORM
  ? (gameId, levelId) => import('@/platform/entitlements/remoteLevels').then((m) => m.remoteLevelSource(gameId, levelId))
  : undefined;

const themeOf = (l: LoadedLevel) => ((l.level.config as { theme?: string }).theme ?? 'meadow-morning') as ThemeId;

/** The level's backdrop under a system moment (loading, error, locked), so Play never shows a bare page (D-102). */
function Scenery({ theme, children }: { theme: ThemeId; children: ReactNode }) {
  return (
    <div className={css.scene}>
      <Backdrop theme={theme} animated={false} />
      {children}
    </div>
  );
}

/** Loading (D-102): the friend hopping over a glass „Se pregătește nivelul…” pill (ui/Loader, after its 300 ms). */
function PlayLoading({ text, mascot }: { text: string; mascot: string }) {
  return <Loader variant="glass" text={text} art={<CharacterRenderer character={mascot} size={150} />} />;
}

/** The only place that knows the catalog and the stores: it loads the level and wires the host (doc 12 §C.3). */
export function Play() {
  const { gameId = '', levelId = '' } = useParams();
  const navigate = useNavigate();
  const { t } = useTranslation(['game', 'common', 'shell']);
  const { p } = useLocale();
  const [retryKey, setRetryKey] = useState(0);
  const [state, setState] = useState<LoadState>({ status: 'loading' });
  const classroom = useSettings((s) => s.classroomMode);
  useWakeLock(classroom && state.status !== 'error');
  const fullscreen = useFullscreen();
  /** The last level's scene: the loading moment keeps it, and „Mai departe” cross-fades from it (app plan §3). */
  const lastTheme = useRef<ThemeId>('meadow-morning');
  const arriving = useRef<{ levelId: string; theme: ThemeId } | null>(null);
  const [underlay, setUnderlay] = useState<ThemeId | null>(null);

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

  const loadedId = state.status === 'ready' ? state.loaded.level.id : null;
  const entering = !!arriving.current && arriving.current.levelId === loadedId;
  useEffect(() => {
    if (state.status !== 'ready') return;
    lastTheme.current = themeOf(state.loaded);
    if (!entering) return;
    setUnderlay(arriving.current!.theme);
    const id = setTimeout(() => { arriving.current = null; setUnderlay(null); }, 400);
    return () => clearTimeout(id);
  }, [loadedId]); // eslint-disable-line react-hooks/exhaustive-deps

  const game = getGame(gameId);
  const levelEntry = getLevel(levelId);
  useDocumentTitle(game && levelEntry ? t('shell:seo.play', { level: p(levelEntry.title), game: p(game.title) }) : t('shell:seo.notFound'));
  const progress = useProgress.getState();
  const stored = useProgression.getState().byProfile[progress.profile.id]?.stars ?? {};
  const siblings = useMemo(() => levelsOf(gameId).map((l, i, all) => ({
    id: l.id, order: l.order, title: p(l.title), completed: (progress.levels[l.id]?.completions ?? 0) > 0, locked: !isPlayable(l.id), sticker: l.sticker,
    stars: levelStars(l.id, stored, progress.levels, progress.history),
    ...(game ? { band: bandOf(game, l.order), bandEnd: !all[i + 1] || bandOf(game, all[i + 1]!.order) !== bandOf(game, l.order) } : {}),
  })),
    [gameId, levelId, retryKey]); // eslint-disable-line react-hooks/exhaustive-deps
  // a personal record (the endless garden's count): kept on the device; a new one is cheered once the child is back in
  // the shell (toasts wait during play)
  const noteRecord = (value: number | undefined) => {
    if (value === undefined || value <= 0) return;
    const beaten = useProgression.getState().noteRecord(useProgress.getState().profile.id, levelId, value);
    if (beaten) showToast({ text: t('shell:records.new', { count: value }), tone: 'success' });
  };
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
  const gameStickers = useMemo(() => levelsOf(gameId).map((l) => l.sticker), [gameId]);
  const mascot = game?.mascot ?? 'tup';
  const exit = () => navigate(`/jocuri/${gameId}/`);
  const art = <CharacterRenderer character="martinel" size={160} mouth="oh" />;

  return (
    <>
      <RotatePrompt mascot={mascot} />
      {state.status === 'loading' && (
        <Scenery theme={arriving.current?.theme ?? lastTheme.current}>
          <PlayLoading text={t('loading')} mascot={mascot} />
        </Scenery>
      )}
      {state.status === 'locked' && (
        <Scenery theme={lastTheme.current}>
          <Card material="glass" className={css.sheet}>
            <LockedLevelSheet reason={state.reason} art={art} onBack={exit} onAdults={PLATFORM && !classroom ? () => navigate('/planuri') : undefined} />
          </Card>
        </Scenery>
      )}
      {state.status === 'error' && (
        <Scenery theme={lastTheme.current}>
          <Card material="glass" className={css.sheet}>
            <ErrorPanel art={art} tone={state.code === 'engine-load' ? 'broken' : 'lost'}
              message={t(state.code === 'not-found' ? 'error.notFound' : state.code === 'invalid' ? 'error.invalid' : 'error.engineLoad')}
              actions={state.code === 'engine-load'
                ? [{ label: t('error.retry'), onAction: () => setRetryKey((k) => k + 1), primary: true }, { label: t('common:back.games'), onAction: () => navigate('/jocuri/') }]
                : [{ label: t('common:back.levels'), onAction: exit, primary: true }]} />
          </Card>
        </Scenery>
      )}
      {state.status === 'ready' && underlay && <Backdrop theme={underlay} animated={false} />}
      {state.status === 'ready' && (
        <PlayErrorBoundary key={`${levelId}:${retryKey}`} onRestart={() => setRetryKey((k) => k + 1)} onBack={exit}>
          <GameHost key={`${levelId}:${retryKey}`} fullscreen={fullscreen} loaded={state.loaded} siblings={siblings}
            personalBest={useProgression.getState().byProfile[progress.profile.id]?.bests[levelId]} nextLevelId={next?.id ?? null}
            bandComplete={bandComplete} bandLabels={bandLabels} bandStickers={bandStickers} gameStickers={gameStickers} mascot={mascot}
            entrance={entering ? 'next' : undefined}
            renderSticker={(id, size) => <Sticker id={id} size={size} />}
            onCompleted={(a) => {
              useProgress.getState().recordCompletion({ ...a, levelId, gameId });
              noteRecord(a.record);
              if (next) void loadLevel(gameId, next.id, remote).then((l) => audio.preloadLevel(l.level, l.engine.audio(l.level.config))).catch(() => {});
            }}
            onAbandoned={(a) => { useProgress.getState().recordAbandon({ ...a, levelId, gameId }); noteRecord(a.record); }}
            onNavigate={(to) => {
              if (to === 'exit') exit();
              else if (to === 'album') navigate('/album/');
              else if (to === 'games') navigate('/jocuri/');
              else {
                // one stone forward: the new level cross-fades in from this one's scene and the friend hops
                arriving.current = to.levelId === next?.id ? { levelId: to.levelId, theme: themeOf(state.loaded) } : null;
                navigate(`/joaca/${gameId}/${to.levelId}`, { replace: true });
              }
            }} />
        </PlayErrorBoundary>
      )}
      {ReachOverlay && state.status === 'ready' && new URLSearchParams(window.location.search).has('reach') && <Suspense fallback={null}><ReachOverlay /></Suspense>}
    </>
  );
}
