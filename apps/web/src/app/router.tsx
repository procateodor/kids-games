import { lazy, Suspense } from 'react';
import { createBrowserRouter, Outlet, redirect, useLocation } from 'react-router';
import { useSettings } from '@/platform/settings/settingsStore';
import { AppHeader } from '@/ui/AppHeader';
import { ToastHost } from '@/ui/Toast';
import { RouteError } from './ErrorBoundary';
import { SettingsEffects } from './providers';
import { Welcome } from '@/screens/Welcome';
import { Library } from '@/screens/Library';
import { NotFound } from '@/screens/NotFound';
import { useFullscreenFailedToast } from '@/screens/Play/useFullscreen';
import { OfflineStatus } from '@/platform/offline/OfflineStatus';
import { UpdateToast } from '@/ui/UpdateToast';
import { StorageNotice } from '@/ui/StorageNotice';
import { DEV_TOOLS } from '@/platform/devTools';
import { accountRoutes } from '@/screens/account/routes';
import { useSession } from '@/platform/session/sessionStore';
import { useDevice } from '@/platform/session/deviceStore';
import css from './App.module.css';

/** Platform build only (doc 15 §3): the adult area and, in account mode, the session's background effects. */
const PLATFORM = import.meta.env.VITE_PLATFORM === 'on';
const SessionEffects = PLATFORM ? lazy(() => import('@/platform/session/SessionEffects')) : null;
function AccountMode() {
  const session = useSession((s) => !!s.profile || s.pendingSignOut);
  const paired = useDevice((s) => !!s.device);
  const active = session || paired;
  return active && SessionEffects ? <Suspense fallback={null}><SessionEffects /></Suspense> : null;
}

/** `?fps=1` shows the development FPS meter (doc 11 §D.4); absent from production builds. */
const FpsMeter = DEV_TOOLS ? lazy(() => import('@/dev/FpsMeter')) : null;
const showFps = DEV_TOOLS && typeof location !== 'undefined' && new URLSearchParams(location.search).get('fps') === '1';

function Root() {
  const { pathname } = useLocation();
  return (
    <SettingsEffects>
      <OfflineStatus />
      {PLATFORM && <AccountMode />}
      <UpdateToast />
      <StorageNotice />
      <Outlet />
      <ToastHost paused={pathname.startsWith('/joaca/')} />
      {showFps && FpsMeter && <Suspense fallback={null}><FpsMeter /></Suspense>}
    </SettingsEffects>
  );
}

function Shell() {
  useFullscreenFailedToast();
  return (
    <div className={css.shell}>
      <AppHeader />
      <main id="main" className={css.main}><Outlet /></main>
    </div>
  );
}

/** Routes of doc 04 §A. Level-to-level navigation uses `replace`; the play route is lazy. */
export const routes = [
  {
    element: <Root />,
    errorElement: <RouteError />,
    children: [
      { path: '/', element: <Welcome />, loader: () => (useSettings.getState().welcomed ? redirect('/jocuri') : null) },
      {
        element: <Shell />,
        errorElement: <RouteError />,
        children: [
          { path: '/jocuri', element: <Library /> },
          { path: '/jocuri/:gameId', lazy: async () => ({ Component: (await import('@/screens/GameDetails')).GameDetails }) },
          { path: '/album', lazy: async () => ({ Component: (await import('@/screens/Album')).Album }) },
          { path: '/progres', lazy: async () => ({ Component: (await import('@/screens/Progress')).Progress }) },
          { path: '*', element: <NotFound /> },
        ],
      },
      { path: '/joaca/:gameId/:levelId', errorElement: <RouteError />, lazy: async () => ({ Component: (await import('@/screens/Play')).Play }) },
      ...(PLATFORM ? [{ ...accountRoutes, errorElement: <RouteError /> }] : []),
    ],
  },
];

// BASE_URL is `/` except when the app is served from a sub-path (GitHub Pages: `/kids-games/`, vite.config.ts).
export const createRouter = () => createBrowserRouter(routes, { basename: import.meta.env.BASE_URL.replace(/\/$/, '') || '/' });
