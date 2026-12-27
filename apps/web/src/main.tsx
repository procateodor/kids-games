import '@/platform/zodConfig';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import balooLatin from '@fontsource-variable/baloo-2/files/baloo-2-latin-wght-normal.woff2?url';
import nunitoLatin from '@fontsource-variable/nunito/files/nunito-latin-wght-normal.woff2?url';
import '@/design/fonts.css';
import '@/design/tokens.css';
import '@/design/global.css';
import { App, askWho, prepareRouter } from '@/app/App';
import { initI18n } from '@/platform/i18n/init';
import { STORAGE_KEY } from '@/platform/gamification/constants';
import { keyOf } from '@/platform/storage/who';
import { useSettings } from '@/platform/settings/settingsStore';
import { swEscapeHatch } from '@/platform/offline/sw-register';
import { openNewest } from '@/platform/offline/copy';
import { diagnosticsRequested, initPerf } from '@/platform/perf/perf';
import { DEV_TOOLS } from '@/platform/devTools';
import { showBootError } from '@/app/bootError';
import { watchPresses } from '@/app/press';
import { openSpeech } from '@/platform/audio/speechGate';
import { listenForInstall } from '@/platform/offline/homeScreen';
import { watchKeyboardFocus } from '@poiana/ui';

// The production HTML already preloads them (vite.config.ts, poiana-font-preload); the dev server's HTML does not.
if (import.meta.env.DEV) for (const href of [balooLatin, nunitoLatin]) {
  const link = document.createElement('link');
  Object.assign(link, { rel: 'preload', as: 'font', type: 'font/woff2', href, crossOrigin: 'anonymous' });
  document.head.append(link);
}

declare global { interface Window { __poianaUnsupported?: boolean } }

async function start() {
  if (window.__poianaUnsupported) return; // floor-check.js already showed its message
  if (swEscapeHatch()) return; // ?sw=off: clean up and reload without the parameter (doc 11 §A.7)
  const newest = openNewest(); // asked while the rest starts: with the internet, the page is the newest version or gives way to it (D-279)
  // a game controller moves about the pages too; its code comes with the first one (screens/pagePad.ts)
  window.addEventListener('gamepadconnected', () => { void import('@/screens/pagePad').then((m) => m.startPagePad()); }, { once: true });
  watchKeyboardFocus(); // the focus ring shows only to Tab navigation (D-133)
  listenForInstall(); // the browser says it once, early
  watchPresses(); // a key answers the finger as it lands (D-273)
  openSpeech(); // the games' voice on an iPhone: Safari wants a press first
  initPerf(location.search, DEV_TOOLS); // ?perf= in a development build (doc 11 §D.3)
  diagnosticsRequested(location.search); // ?diag=1 on any URL shows the diagnostics panel in Settings (doc 11 §D.4)
  await initI18n(useSettings.getState().locale);
  // The first screen's lazy chunks load before React mounts, so a static page in #root stays until it can be replaced.
  await prepareRouter();
  if (await newest) return; // (being loaded again: nothing of this version is drawn)
  // a run whose tab was closed is counted before the first screen shows the numbers (and after it, should that take long);
  // the record itself is not read for it here, for its code is not the first screen's to wait for
  let put = false;
  try { put = !!localStorage.getItem(keyOf(STORAGE_KEY))?.includes('"pending":{'); } catch { /* (no storage: nothing is put aside either) */ }
  if (put) {
    const counted = import('@/platform/gamification/settle').then((m) => m.settle()).catch(() => {});
    await Promise.race([counted, new Promise((go) => setTimeout(go, 600))]);
  }
  const container = document.getElementById('root')!;
  // React listens on its root for every event it supports, `animationiteration` included. Chrome then wakes the main
  // thread at each repeat of every CSS loop, composited ones too, which costs a full frame each time on a page of
  // looping pictures (D-101). Nothing in the app handles that event, so the root does not take that one listener.
  const listen = container.addEventListener.bind(container);
  container.addEventListener = ((type: string, ...rest: [EventListenerOrEventListenerObject, (boolean | AddEventListenerOptions)?]) =>
    type === 'animationiteration' ? undefined : listen(type, ...rest)) as typeof container.addEventListener;
  createRoot(container).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
  // two tabs of one child never write over each other, and one left with another child makes way
  void import('@/platform/storage/family').then((m) => m.startFollowing(askWho)).catch(() => {});
}
// A start that throws (the router, the translations) shows a plain message with a reload button, not a blank page.
start().catch((error: unknown) => showBootError(error));
