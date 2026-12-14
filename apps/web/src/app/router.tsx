import { Component, lazy, Suspense, useState, type ReactNode } from 'react';
import { createBrowserRouter, Navigate, Outlet, useLocation } from 'react-router';
import { useTranslation } from 'react-i18next';
import { useSettings } from '@/platform/settings/settingsStore';
import { loadVoiceScript } from '@/platform/audio/voice';
import { ToastHost } from '@/ui/Toast';
import { Loader } from '@/ui/Loader';
import { SettingsEffects } from './providers';
import { Welcome } from '@/screens/Welcome';
import { OfflineStatus } from '@/platform/offline/OfflineStatus';
import { UpdateToast } from '@/ui/UpdateToast';
import { StorageNotice } from '@/ui/StorageNotice';
// Spelled out here (not imported from platform/devTools) so the bundler drops the tools' chunks from other builds.
const DEV_TOOLS = import.meta.env.DEV || import.meta.env.VITE_DEV_TOOLS === 'on';
import { accountRoutes } from '@/screens/account/routes';
import { useSession } from '@/platform/session/sessionStore';
import { useDevice } from '@/platform/session/deviceStore';
import { reloadAfterPreloadError } from './preloadReload';
import { useRouteFocus } from './useRouteFocus';
import { isHomeState } from './home';
import { CommandHost } from '@/ui/commands/CommandHost';

/** Platform build only (doc 15 §3): the adult area and, in account mode, the session's background effects. */
const PLATFORM = import.meta.env.VITE_PLATFORM === 'on';
const SessionEffects = PLATFORM ? lazy(() => import('@/platform/session/SessionEffects')) : null;
function AccountMode() {
  const session = useSession((s) => !!s.profile || s.pendingSignOut);
  const paired = useDevice((s) => !!s.device);
  const active = session || paired;
  return active && SessionEffects ? <Suspense fallback={null}><SessionEffects /></Suspense> : null;
}

/**
 * The error page loads only when a route fails (D-102): its painted vignettes and the error panel stay out of the first
 * bundle. Rendered inside the error boundary, so a Suspense of its own. When its own chunk cannot load either (offline
 * after a new release), a plain fallback from the first bundle says so and offers a reload.
 */
const RouteErrorPage = lazy(() => import('./ErrorBoundary').then((m) => ({ default: m.RouteError })));
function RouteError() {
  return <ErrorPageGuard><Suspense fallback={null}><RouteErrorPage /></Suspense></ErrorPageGuard>;
}
class ErrorPageGuard extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? <PlainError /> : this.props.children; }
}
function PlainError() {
  const { t } = useTranslation('shell');
  return (
    <div role="alert" style={{ display: 'grid', placeContent: 'center', justifyItems: 'center', gap: 'var(--space-4)', minHeight: '100dvh', padding: 'var(--space-5)',
      textAlign: 'center', background: 'var(--surface-page)', color: 'var(--text-primary)', font: 'var(--type-body-lg)' }}>
      <p style={{ margin: 0 }}>{t('error.crash')}</p>
      <button type="button" onClick={() => location.reload()} style={{ minHeight: 56, padding: '0 var(--space-5)', borderRadius: 'var(--r-pill)', border: 0,
        background: 'var(--action-face)', color: 'var(--action-label)', font: 'inherit', fontWeight: 700 }}>{t('error.reload')}</button>
    </div>
  );
}

if (typeof window !== 'undefined') window.addEventListener('vite:preloadError', reloadAfterPreloadError);

/**
 * The first navigation's lazy routes are still loading when React mounts: main.tsx waits for them, but at most 3 s
 * (App.prepareRouter). Past that the static page in #root is replaced, so the wait shows the app's loader (the same
 * dots and words as the boot loading state), at once, instead of a blank page.
 */
function BootFallback() {
  const { t } = useTranslation('shell');
  return <Loader text={t('boot.loading')} delayMs={0} />;
}

/** `?fps=1` shows the development FPS meter (doc 11 §D.4); absent from production builds. */
const FpsMeter = DEV_TOOLS ? lazy(() => import('@/dev/FpsMeter')) : null;
const showFps = DEV_TOOLS && typeof location !== 'undefined' && new URLSearchParams(location.search).get('fps') === '1';

function Root() {
  const { pathname } = useLocation();
  useRouteFocus(pathname);
  return (
    <SettingsEffects>
      <OfflineStatus />
      {PLATFORM && <AccountMode />}
      <UpdateToast />
      <StorageNotice />
      <Outlet />
      <ToastHost paused={pathname.startsWith('/joaca/')} />
      <CommandHost disabled={pathname.startsWith('/joaca/')} />
      {showFps && FpsMeter && <Suspense fallback={null}><FpsMeter /></Suspense>}
    </SettingsEffects>
  );
}

/** Routes of doc 04 §A. Level-to-level navigation uses `replace`; the play route is lazy. */
/**
 * `/` without a loader (D-101): a route with a loader renders nothing on the first pass, which cleared the pre-rendered
 * hero for a few blank frames. The landing decides on mount, as the loader did, whether a returning visitor goes to the
 * library; reading the flag once keeps a click that marks the welcome as seen on its way. The logo (the header's and
 * the hero's) links here with the `home` state: that always shows the landing, also to a returning visitor, while
 * opening `/` by its address still takes them to the games (product owner).
 */
export function Landing() {
  const home = isHomeState(useLocation().state);
  const [welcomed] = useState(() => useSettings.getState().welcomed);
  return welcomed && !home ? <Navigate to="/jocuri/" replace /> : <Welcome />;
}

export const routes = [
  {
    element: <Root />,
    errorElement: <RouteError />,
    HydrateFallback: BootFallback,
    children: [
      { path: '/', element: <Landing /> },
      {
        // The shell (header, bottom bar, main) is a lazy layout route (D-102): the landing never needs it, so it and
        // the header's controls stay out of the first bundle; it loads in parallel with the screen's own chunk.
        lazy: async () => ({ Component: (await import('./Shell')).Shell }),
        errorElement: <RouteError />,
        children: [
          { path: '/jocuri', lazy: async () => ({ Component: (await import('@/screens/Library')).Library }) },
          { path: '/jocuri/:gameId', lazy: async () => ({ Component: (await import('@/screens/GameDetails')).GameDetails }) },
          { path: '/album', lazy: async () => ({ Component: (await import('@/screens/Album')).Album }) },
          { path: '/progres', lazy: async () => ({ Component: (await import('@/screens/Progress')).Progress }) },
          // The dev server only: the D-102 foundations gallery (statically dropped from every build).
          ...(import.meta.env.DEV ? [{ path: '/_ui', lazy: async () => ({ Component: (await import('@/ui/dev/Gallery')).Gallery }) }] : []),
          { path: '*', lazy: async () => ({ Component: (await import('@/screens/NotFound')).NotFound }) },
        ],
      },
      { path: '/joaca/:gameId/:levelId', errorElement: <RouteError />, lazy: async () => {
        // The captions of the shared lines (retry, notice, success) come from the voice script, which loads with the route.
        const [m] = await Promise.all([import('@/screens/Play'), loadVoiceScript(useSettings.getState().locale)]);
        return { Component: m.Play };
      } },
      ...(PLATFORM ? [{ ...accountRoutes, errorElement: <RouteError /> }] : []),
    ],
  },
];

// BASE_URL is `/` except when the app is served from a sub-path (GitHub Pages: `/kids-games/`, vite.config.ts).
export const createRouter = () => createBrowserRouter(routes, { basename: import.meta.env.BASE_URL.replace(/\/$/, '') || '/' });
