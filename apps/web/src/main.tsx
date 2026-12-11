import '@/platform/zodConfig';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import balooLatin from '@fontsource-variable/baloo-2/files/baloo-2-latin-wght-normal.woff2?url';
import nunitoLatin from '@fontsource-variable/nunito/files/nunito-latin-wght-normal.woff2?url';
import '@/design/fonts.css';
import '@/design/tokens.css';
import '@/design/global.css';
import { App } from '@/app/App';
import { initI18n } from '@/platform/i18n/init';
import { useSettings } from '@/platform/settings/settingsStore';
import { swEscapeHatch } from '@/platform/offline/sw-register';
import { diagnosticsRequested, initPerf } from '@/platform/perf/perf';
import { DEV_TOOLS } from '@/platform/devTools';

for (const href of [balooLatin, nunitoLatin]) {
  const link = document.createElement('link');
  Object.assign(link, { rel: 'preload', as: 'font', type: 'font/woff2', href, crossOrigin: 'anonymous' });
  document.head.append(link);
}

declare global { interface Window { __poianaUnsupported?: boolean } }

async function start() {
  if (window.__poianaUnsupported) return; // floor-check.js already showed its message
  if (swEscapeHatch()) return; // ?sw=off: clean up and reload without the parameter (doc 11 §A.7)
  initPerf(location.search, DEV_TOOLS); // ?perf= in a development build (doc 11 §D.3)
  diagnosticsRequested(location.search); // ?diag=1 on any URL shows the diagnostics panel in Settings (doc 11 §D.4)
  await initI18n(useSettings.getState().locale);
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
}
void start();
