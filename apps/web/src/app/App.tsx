import { RouterProvider } from 'react-router/dom';
import { I18nextProvider } from 'react-i18next';
import { getI18n } from '@/platform/i18n/init';
import { askFor } from '@/platform/storage/turn';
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

let asking = false;
/**
 * From an open page of the games to „Cine se joacă?” (platform/storage/follow.ts), in its own place in the history. What was
 * on the screen is not shown while the question is on its way; on a slow net the page's own ground, with the leaf and the
 * bar it always starts with (`.boot`, design/global.css).
 */
export async function askWho(to: string): Promise<void> {
  if (asking) return;
  asking = true;
  const root = document.getElementById('root')!;
  root.style.visibility = 'hidden';
  document.body.classList.add('boot');
  try { await router?.navigate(askFor(to), { replace: true }); } finally { asking = false; root.style.visibility = ''; document.body.classList.remove('boot'); }
}

export function App() {
  router ??= createRouter();
  return (
    <I18nextProvider i18n={getI18n()}>
      <RouterProvider router={router} />
    </I18nextProvider>
  );
}
