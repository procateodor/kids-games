import { RouterProvider } from 'react-router/dom';
import { I18nextProvider } from 'react-i18next';
import { getI18n } from '@/platform/i18n/init';
import { createRouter } from './router';

type Router = ReturnType<typeof createRouter>;

/**
 * Made after i18n, not at import: creating it starts the first navigation, whose lazy routes (the adult area loads its
 * catalogue) need i18n, which main.tsx initialises after the imports.
 */
let router: Router | undefined;

/**
 * Creates the router and resolves once its first navigation has loaded its lazy routes, or after `timeoutMs` at most.
 * Until then React Router would render nothing (the routes' `HydrateFallback`), so main.tsx waits before mounting: the
 * static page in `#root` (scripts/write-static-pages.mjs on GitHub Pages) stays on screen until the real screen can
 * paint in its place. The landing has no lazy route, so it is ready at once and its pre-rendered hero hands over as
 * before (scripts/prerender-hero.mjs).
 */
export function prepareRouter(timeoutMs = 3000): Promise<void> {
  const r = (router ??= createRouter());
  if (r.state.initialized) return Promise.resolve();
  return new Promise((resolve) => {
    const done = () => { clearTimeout(timer); unsubscribe(); resolve(); };
    const timer = setTimeout(done, timeoutMs);
    const unsubscribe = r.subscribe((state) => { if (state.initialized) done(); });
  });
}

export function App() {
  router ??= createRouter();
  return (
    <I18nextProvider i18n={getI18n()}>
      <RouterProvider router={router} />
    </I18nextProvider>
  );
}
