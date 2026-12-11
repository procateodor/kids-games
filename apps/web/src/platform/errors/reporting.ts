import { captureException, close, dedupeIntegration, globalHandlersIntegration, init, linkedErrorsIntegration, type ExhaustiveDataCollection } from '@sentry/react';
import { DATA_COLLECTION_OFF, scrubReport, scrubUrl } from '@poiana/shared';

/**
 * Error reporting in the app (doc 21 §5.3; doc 19 §7: "none in anonymous mode; in account mode, scrubbed technical
 * reports relayed through the API"). Platform build only, started by SessionEffects while an adult is signed in and
 * the `errorReporting` switch is on, stopped at sign-out. This module (and the SDK with it) is loaded only then, as
 * the `reporting-*` chunk that the service worker never precaches; sends only to this origin's
 * relay (`/api/v1/telemetry/errors`, never to a third party), collects nothing beyond the error and its stack, and
 * every report passes the shared scrubber before it leaves, and again on the server.
 */
export const ERROR_EVENT = 'poiana:error';
const OFF: ExhaustiveDataCollection = DATA_COLLECTION_OFF;

export function startErrorReporting(dsn: string): () => void {
  init({
    dsn, release: __APP_RELEASE__, environment: import.meta.env.MODE,
    tunnel: '/api/v1/telemetry/errors',
    dataCollection: OFF,
    defaultIntegrations: false,
    integrations: [globalHandlersIntegration(), linkedErrorsIntegration(), dedupeIntegration()],
    maxBreadcrumbs: 0, beforeBreadcrumb: () => null, sendClientReports: false,
    beforeSend: (event) => scrubReport({ ...event, tags: { screen: scrubUrl(location.pathname) } }),
    beforeSendTransaction: () => null,
  });
  // The shell's error boundary announces what it caught; nobody listens to it in anonymous mode or the games-only build.
  const onError = (e: Event) => { captureException((e as CustomEvent<unknown>).detail); };
  window.addEventListener(ERROR_EVENT, onError);
  return () => {
    window.removeEventListener(ERROR_EVENT, onError);
    void close();
  };
}
