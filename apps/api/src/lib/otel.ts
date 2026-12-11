import { metrics, trace, type Attributes, type MeterProvider, type TracerProvider } from '@opentelemetry/api';
import { httpInstrumentationMiddleware } from '@hono/otel';
import { OTLPMetricExporter } from '@opentelemetry/exporter-metrics-otlp-http';
import { OTLPTraceExporter } from '@opentelemetry/exporter-trace-otlp-http';
import { resourceFromAttributes } from '@opentelemetry/resources';
import { createAllowListAttributesProcessor, PeriodicExportingMetricReader, type IMetricReader, type ViewOptions } from '@opentelemetry/sdk-metrics';
import { NodeSDK } from '@opentelemetry/sdk-node';
import { BatchSpanProcessor, type ReadableSpan, type SpanExporter, type SpanProcessor } from '@opentelemetry/sdk-trace';
import type { MiddlewareHandler } from 'hono';
import { routePattern } from './logger';

/**
 * Metrics and traces (doc 21 §5.5). Nothing starts unless OTEL_EXPORTER_OTLP_ENDPOINT names the backend chosen in
 * Phase 13 task 11 (not chosen yet, D-066), so the process runs, and is tested, without one.
 *
 * Only allow-listed attributes leave the process: the request method, the route pattern (never the path, the query
 * or the full URL), the status, the error type, and the database and queue operation names. Client addresses, user
 * agents, headers and query text are dropped wherever they come from (our middleware, drizzle, pg-boss). The list is
 * this phase's placeholder for doc 21 §5.5, which was not in the plan received (D-066).
 */
export const ALLOWED_ATTRIBUTES: readonly string[] = [
  'http.request.method', 'http.route', 'http.response.status_code', 'error.type',
  'db.system.name', 'db.operation.name', 'db.collection.name',
  'messaging.system', 'messaging.operation.name', 'messaging.destination.name',
];
/** Resource attributes: which service and release sent the data. */
export const ALLOWED_RESOURCE_ATTRIBUTES: readonly string[] = ['service.name', 'service.version', 'deployment.environment.name'];
const ALLOWED = new Set(ALLOWED_ATTRIBUTES);
const ALLOWED_EVENT = new Set(['exception.type']);

const pick = (attributes: Attributes, allowed: Set<string>): Attributes =>
  Object.fromEntries(Object.entries(attributes).filter(([k]) => allowed.has(k)));

/** Wraps an exporter so spans leave with allow-listed attributes only; exception messages and stacks never leave. */
export class AllowListSpanExporter implements SpanExporter {
  constructor(private readonly inner: SpanExporter) {}
  export(spans: ReadableSpan[], done: Parameters<SpanExporter['export']>[1]): void {
    this.inner.export(spans.map((s) => Object.create(s, {
      attributes: { value: pick(s.attributes, ALLOWED) },
      events: { value: s.events.map((e) => ({ ...e, attributes: e.attributes ? pick(e.attributes, ALLOWED_EVENT) : undefined })) },
      links: { value: [] },
    }) as ReadableSpan), done);
  }
  shutdown(): Promise<void> { return this.inner.shutdown(); }
  forceFlush(): Promise<void> { return this.inner.forceFlush?.() ?? Promise.resolve(); }
}

/** One view for every instrument, keeping allow-listed attributes only. */
export const METRIC_VIEWS: ViewOptions[] = [{ instrumentName: '*', attributesProcessors: [createAllowListAttributesProcessor([...ALLOWED_ATTRIBUTES])] }];

export function resourceOf(release: string, env: string) {
  return resourceFromAttributes({ 'service.name': 'poiana-api', 'service.version': release, 'deployment.environment.name': env });
}

/** The Hono middleware: one server span and the request-duration histogram per /api request, named by route pattern. */
export function telemetryMiddleware(providers: { tracerProvider?: TracerProvider; meterProvider?: MeterProvider } = {}): MiddlewareHandler {
  return httpInstrumentationMiddleware({
    ...providers,
    getRoute: routePattern,
    spanNameFactory: (c) => `${c.req.method} ${routePattern(c)}`,
    getUrlFull: (c) => new URL(c.req.url).origin,      // never the path or the query (dropped on export anyway)
  });
}

export interface Telemetry { enabled: boolean; middleware: MiddlewareHandler | null; shutdown(): Promise<void> }

export function startTelemetry(o: { endpoint: string | undefined; release: string; env: string }): Telemetry {
  if (!o.endpoint) return { enabled: false, middleware: null, shutdown: async () => {} };
  const base = o.endpoint.replace(/\/$/, '');
  const spanProcessors: SpanProcessor[] = [new BatchSpanProcessor({ exporter: new AllowListSpanExporter(new OTLPTraceExporter({ url: `${base}/v1/traces` })) })];
  const metricReaders: IMetricReader[] = [new PeriodicExportingMetricReader({ exporter: new OTLPMetricExporter({ url: `${base}/v1/metrics` }), exportIntervalMillis: 60_000 })];
  const sdk = new NodeSDK({ resource: resourceOf(o.release, o.env), autoDetectResources: false, spanProcessors, metricReaders, views: METRIC_VIEWS, instrumentations: [] });
  sdk.start();
  return {
    enabled: true,
    middleware: telemetryMiddleware({ tracerProvider: trace.getTracerProvider(), meterProvider: metrics.getMeterProvider() }),
    shutdown: () => sdk.shutdown(),
  };
}
