import * as Sentry from '@sentry/node';
import type { ExhaustiveDataCollection } from '@sentry/node';
import { DATA_COLLECTION_OFF as SHARED_OFF, scrubReport } from '@poiana/shared';

/**
 * Error reporting (doc 21 §5.3): every data-collection option off, no default integrations (no HTTP, database or
 * console instrumentation, no breadcrumbs, no tracing, no OpenTelemetry of its own; lib/otel.ts does that), and the
 * shared scrubber on every report. Reports are sent only while the `errorReporting` switch is on. Without a DSN
 * nothing is loaded into the SDK and `capture` does nothing.
 */
export const DATA_COLLECTION_OFF: ExhaustiveDataCollection = SHARED_OFF;

export interface ErrorReporter {
  enabled: boolean;
  /** Reports an unexpected error with allow-listed tags (route pattern, status, job name); never a request or a body. */
  capture(err: unknown, tags?: { route?: string; status?: string; job?: string }): void;
  flush(): Promise<void>;
}

export const NO_REPORTER: ErrorReporter = { enabled: false, capture: () => {}, flush: async () => {} };

export function sentryOptions(o: { dsn: string; release: string; environment: string; on: () => boolean }): Sentry.NodeOptions {
  return {
    dsn: o.dsn, release: o.release, environment: o.environment,
    dataCollection: DATA_COLLECTION_OFF,   // Sentry 11 replaced sendDefaultPii with these options
    defaultIntegrations: false, integrations: [Sentry.linkedErrorsIntegration(), Sentry.dedupeIntegration()],
    enableOpenTelemetrySetup: false, sendClientReports: false,   // no tracesSampleRate: tracing stays off
    maxBreadcrumbs: 0, beforeBreadcrumb: () => null,
    beforeSend: (event) => (o.on() ? scrubReport(event) : null),
    beforeSendTransaction: () => null,
  };
}

export function initErrorReporting(o: { dsn?: string; release: string; environment: string; on: () => boolean }): ErrorReporter {
  if (!o.dsn) return NO_REPORTER;
  Sentry.init(sentryOptions({ ...o, dsn: o.dsn }));
  return {
    enabled: true,
    capture: (err, tags) => { if (o.on()) Sentry.captureException(err, { tags }); },
    flush: async () => { await Sentry.flush(2000); },
  };
}
