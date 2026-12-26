import { Component, lazy, Suspense, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { createBrowserRouter, Outlet, redirect, replace, useLocation, useNavigationType } from 'react-router';
import { useTranslation } from 'react-i18next';
import { loadStage, ToastHost } from '@/ui/Toast';
import { SettingsEffects } from './providers';
import { Landing as LandingPage } from '@/screens/Landing/Landing';
import { OfflineStatus } from '@/platform/offline/OfflineStatus';
import { UpdateToast } from '@/ui/UpdateToast';
import { StorageNotice } from '@/ui/StorageNotice';
// Spelled out here (not imported from platform/devTools) so the bundler drops the tools' chunks from other builds.
const DEV_TOOLS = import.meta.env.DEV || import.meta.env.VITE_DEV_TOOLS === 'on';
import { accountRoutes } from '@/screens/account/routes';
import { askFor, inApp, unsure } from '@/platform/storage/turn';
import { useSession } from '@/platform/session/sessionStore';
import { useDevice } from '@/platform/session/deviceStore';
import { reloadAfterPreloadError } from './preloadReload';
import { useDoubleTap } from './doubleTap';
import { useRouteFocus } from './useRouteFocus';
import { Crossing } from './Crossing';
import { CommandHost } from '@/ui/commands/CommandHost';
import { loadScreenStrings } from '@/platform/i18n/init';
import { GAMES, type GameMeta } from '@/games/registry';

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
 * after a new release), a plain fallback from the first bundle says so and offers a reload. It is fetched soon after the
 * start (Root), while there still is a net: the page it is needed for most is the one the net did not bring.
 */
const family = () => import('@/screens/Family/route');
const loadErrorPage = () => import('./ErrorBoundary').then((m) => ({ default: m.RouteError }));
const RouteErrorPage = lazy(loadErrorPage);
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
      textAlign: 'center', background: 'var(--background)', color: 'var(--foreground)', font: 'var(--type-body-lg)' }}>
      <p style={{ margin: 0 }}>{t('error.crash')}</p>
      <button type="button" onClick={() => location.reload()} style={{ minHeight: 56, padding: '0 var(--space-5)', borderRadius: 16, border: 0,
        background: 'var(--color-brand-500)', color: '#fff', font: 'inherit', fontWeight: 800 }}>{t('error.reload')}</button>
    </div>
  );
}

if (typeof window !== 'undefined') window.addEventListener('vite:preloadError', reloadAfterPreloadError);

/**
 * The first navigation's lazy routes are still loading when React mounts: main.tsx waits for them, but at most 3 s
 * (App.prepareRouter). Past that the static page in #root is replaced, so the wait goes on with the picture the
 * page itself draws before there is any script (design/boot.css), from where it was, instead of a blank page.
 */
function BootFallback() {
  const { t } = useTranslation('shell');
  const [at] = useState(() => `${-Math.round(performance.now())}ms`);
  return <div role="status" className="boot" style={{ '--boot-at': at } as CSSProperties}><span className="visually-hidden">{t('boot.loading')}</span></div>;
}

/** `?fps=1` shows the development FPS meter (doc 11 §D.4); absent from production builds. */
const FpsMeter = DEV_TOOLS ? lazy(() => import('@/dev/FpsMeter')) : null;
const showFps = DEV_TOOLS && typeof location !== 'undefined' && new URLSearchParams(location.search).get('fps') === '1';

function Root() {
  const { pathname, hash, key } = useLocation();
  useRouteFocus(pathname);
  useDoubleTap(pathname);
  useEffect(() => { const id = setTimeout(() => { for (const load of [loadErrorPage, loadStage]) load().catch(() => {}); }, 3000); return () => clearTimeout(id); }, []);
  // A page opened by a link starts at its top (D-154: it kept the scroll of the page it was opened from, so a game's
  // page came up somewhere down its path). Back and forward keep the place the browser remembers.
  const how = useNavigationType();
  // (only as the page itself changes: the first filter pressed after a load writes the address too, and threw the child up to the top;
  // … while the tab of the page one is on leads to its top, each time)
  const at = useRef(pathname);
  useLayoutEffect(() => {
    const here = at.current === pathname;
    at.current = pathname;
    if (here ? how === 'PUSH' && !hash : how !== 'POP') window.scrollTo(0, 0);
  }, [pathname, how, hash, key]);
  return (
    <SettingsEffects>
      <OfflineStatus />
      {PLATFORM && <AccountMode />}
      <UpdateToast />
      <StorageNotice />
      <Outlet />
      <Crossing />
      {/* (a notice waits for the way out of a game: the first „Poiana merge acum și fără internet” came down over its pause key) */}
      <ToastHost paused={pathname.startsWith('/joaca/')} />
      {/* (Ctrl+K opened the search over a running game) */}
      <CommandHost disabled={pathname.startsWith('/joaca/')} />
      {showFps && FpsMeter && <Suspense fallback={null}><FpsMeter /></Suspense>}
    </SettingsEffects>
  );
}

/**
 * A game's three routes (D-143), the same for every game of the registry: its page (`/jocuri/<slug>`), a level
 * (`/joaca/<slug>/nivel/:levelId`) and an endless run (`/joaca/<slug>/fara-sfarsit/:difficulty`). Each route loads the
 * shared screen and the game's own chunk together, so the screen paints once, with the game already there. One route
 * per registered slug, not a `:slug` parameter: an address that names no game stays an unknown route (the `*` below).
 */
function gameRoutes(game: GameMeta) {
  const page = async () => {
    const [{ GamePage }, module, prizes] = await Promise.all([import('@/screens/Games/GamePage'), game.load(), import('@/games/prizes').then((m) => m.loadPrizes(game.id))]);
    const Camp = await module.camp?.();
    return { Component: () => <GamePage game={game} module={module} Camp={Camp} prizes={prizes} /> };
  };
  // one component for both play routes, so going from a level to an endless run changes the screen's key, not its type
  let playing: Promise<{ Component: () => ReactNode }> | undefined;
  const play = () => (playing ??= Promise.all([import('@/screens/Play/Play'), game.load()])
    .then(([{ Play }, module]) => ({ Component: () => <Play game={game} module={module} /> }))
    // (without the internet it failed once and for all: the game did not open when the net was back)
    .catch((e: unknown) => { playing = undefined; throw e; }));
  return [
    { path: `/jocuri/${game.slug}`, lazy: page },
    { path: `/joaca/${game.slug}/nivel/:levelId`, lazy: play },
    { path: `/joaca/${game.slug}/fara-sfarsit/:difficulty`, lazy: play },
    { path: `/joaca/${game.slug}/in-doi`, lazy: async () => (await import('@/screens/Duo/route')).duoRoute(game) },
  ];
}

/**
 * Before a page of the games, where several children share the device and nobody has been here for a while: „Cine se
 * joacă?”, and then on to the page asked for (platform/storage/turn.ts). The same way when another tab has chosen another
 * child: nobody is asked again, and the page comes as that child's (screens/Family/Who.tsx). A loader, so nothing of the page is drawn before
 * the answer, whether it is opened by its address, from the landing or on the way out of a game.
 */
export const turn = {
  loader: ({ request }: { request: Request }) => {
    if (!unsure()) return null;
    const { pathname, search } = new URL(request.url);
    const to = askFor(inApp(pathname) + search);
    // (the page asked for is in the browser's history already, unless it was pressed on another page of the app)
    return request.url === location.href.split('#')[0] ? replace(to) : redirect(to);
  },
  // (a level that is open stays open: only another page asks)
  shouldRevalidate: ({ currentUrl, nextUrl }: { currentUrl: URL; nextUrl: URL }) => unsure() && !(/\/joaca\//.test(nextUrl.pathname) && currentUrl.pathname === nextUrl.pathname),
};

/** Routes of doc 04 §A: the landing, the games hub (`/jocuri`), the league and the quests, each game's page and its play screens (D-128). */
/**
 * `/` without a loader (D-101): a route with a loader renders nothing on the first pass, which cleared the pre-rendered
 * hero for a few blank frames. `/` is always the landing (D-118, product owner): a returning visitor who opens or
 * reloads it stays there; „Intră în poiană” and the game tiles lead on to the games page.
 */
export function Landing() {
  return <LandingPage />;
}

export const routes = [
  {
    element: <Root />,
    errorElement: <RouteError />,
    HydrateFallback: BootFallback,
    children: [
      { path: '/', element: <Landing /> },
      // The games pages and the games are wholly the library's, like the landing (D-128): no shell around them.
      {
        ...turn,
        children: [
          { path: '/jocuri', lazy: async () => ({ Component: (await import('@/screens/Games/Games')).Games }) },
          { path: '/jocuri/clasament', lazy: async () => ({ Component: (await import('@/screens/Games/LeaguePage')).LeaguePage }) },
          { path: '/jocuri/misiuni', lazy: async () => ({ Component: (await import('@/screens/Games/QuestsPage')).QuestsPage }) },
          { path: '/jocuri/profil', lazy: async () => ({ Component: (await import('@/screens/Profile/ProfilePage')).ProfilePage }) },
          { path: '/jocuri/in-doi', lazy: async () => ({ Component: (await import('@/screens/Duo/DuoGames')).DuoGames }) },
          ...GAMES.flatMap(gameRoutes),
        ],
      },
      {
        // The shell (header, bottom bar, main) is a lazy layout route (D-102): the landing never needs it, so it and
        // the header's controls stay out of the first bundle; it loads in parallel with the screen's own chunk.
        lazy: async () => ({ Component: (await Promise.all([import('./Shell'), loadScreenStrings()]))[0].Shell }),
        errorElement: <RouteError />,
        children: [
          // The dev server only: the D-102 foundations gallery (statically dropped from every build).
          ...(import.meta.env.DEV ? [{ path: '/_ui', lazy: async () => ({ Component: (await import('@/ui/dev/Gallery')).Gallery }) }] : []),
        ],
      },
      // who plays, of the children of this device; then the adults' corner, behind its gate: the server's, or this device's own
      { path: '/cine', lazy: () => family().then((m) => m.faces) },
      PLATFORM ? { ...accountRoutes, errorElement: <RouteError /> } : { path: '/cont/*', lazy: () => family().then((m) => m.corner()) },
      // an address that leads nowhere: wholly the library's like the games pages, no shell around it (D-176)
      { path: '*', lazy: async () => ({ Component: (await import('@/screens/NotFound')).NotFound }) },
    ],
  },
];

// BASE_URL is `/` except when the app is served from a sub-path (GitHub Pages: `/kids-games/`, vite.config.ts).
export const createRouter = () => createBrowserRouter(routes, { basename: import.meta.env.BASE_URL.replace(/\/$/, '') || '/' });
