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
import css from './App.module.css';

function Root() {
  const { pathname } = useLocation();
  return (
    <SettingsEffects>
      <OfflineStatus />
      <UpdateToast />
      <StorageNotice />
      <Outlet />
      <ToastHost paused={pathname.startsWith('/joaca/')} />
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
    ],
  },
];

export const createRouter = () => createBrowserRouter(routes);
