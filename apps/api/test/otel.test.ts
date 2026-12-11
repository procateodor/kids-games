import { AggregationTemporality, InMemoryMetricExporter, MeterProvider, PeriodicExportingMetricReader } from '@opentelemetry/sdk-metrics';
import { InMemorySpanExporter, SimpleSpanProcessor, TracerProvider } from '@opentelemetry/sdk-trace';
import { describe, expect, it } from 'vitest';
import { ALLOWED_ATTRIBUTES, ALLOWED_RESOURCE_ATTRIBUTES, AllowListSpanExporter, METRIC_VIEWS, resourceOf, startTelemetry, telemetryMiddleware } from '../src/lib/otel';
import { ORIGIN, testApp } from './helpers';

/** Doc 13 Phase 13 §12: the exported metrics and spans carry only the allow-listed attributes (doc 21 §5.5). */
describe('telemetry (doc 21 §5.5)', () => {
  it('is off without an endpoint', () => {
    const t = startTelemetry({ endpoint: undefined, release: 'test', env: 'test' });
    expect(t).toMatchObject({ enabled: false, middleware: null });
  });

  it('exports spans and metrics with allow-listed attributes only', async () => {
    const spans = new InMemorySpanExporter();
    const resource = resourceOf('test', 'test');
    const tracerProvider = new TracerProvider({ resource, spanProcessors: [new SimpleSpanProcessor({ exporter: new AllowListSpanExporter(spans) })] });
    const metricExporter = new InMemoryMetricExporter(AggregationTemporality.CUMULATIVE);
    const reader = new PeriodicExportingMetricReader({ exporter: metricExporter, exportIntervalMillis: 60_000 });
    const meterProvider = new MeterProvider({ resource, readers: [reader], views: METRIC_VIEWS });
    const { app } = await testApp({ telemetry: telemetryMiddleware({ tracerProvider, meterProvider }) });

    const personal = { 'User-Agent': 'Mozilla/5.0 ana@example.ro', Cookie: 'session=secret-cookie', 'X-Forwarded-For': '203.0.113.7', 'X-Client-Version': 'dev' };
    await app.request('/api/v1/bootstrap?email=ana@example.ro', { headers: personal });
    await app.request('/api/v1/bootstrap', { headers: personal });
    await app.request('/api/v1/nothing/ana@example.ro', { headers: personal });
    await app.request('/api/v1/bootstrap', { method: 'POST', headers: { ...personal, Origin: ORIGIN, 'Content-Type': 'application/json' }, body: '{"email":"ana@example.ro"}' });
    await reader.forceFlush();
    await tracerProvider.forceFlush();

    const exported = spans.getFinishedSpans();
    expect(exported.length).toBeGreaterThanOrEqual(4);
    expect(exported.map((s) => s.name)).toContain('GET /api/v1/bootstrap');
    for (const s of exported) {
      expect(Object.keys(s.attributes).filter((k) => !ALLOWED_ATTRIBUTES.includes(k))).toEqual([]);
      expect(Object.keys(s.resource.attributes).filter((k) => !ALLOWED_RESOURCE_ATTRIBUTES.includes(k)), 'resource').toEqual([]);
    }
    const ok = exported.find((s) => s.attributes['http.response.status_code'] === 200)!;
    expect(ok.attributes).toMatchObject({ 'http.request.method': 'GET', 'http.route': '/api/v1/bootstrap' });

    const points = metricExporter.getMetrics().flatMap((rm) => rm.scopeMetrics.flatMap((sm) => sm.metrics.flatMap((m) => m.dataPoints.map((d) => ({ name: m.descriptor.name, attributes: d.attributes })))));
    expect(points.length).toBeGreaterThan(0);
    for (const p of points) expect(Object.keys(p.attributes).filter((k) => !ALLOWED_ATTRIBUTES.includes(k)), p.name).toEqual([]);

    const everything = JSON.stringify({ spans: exported.map((s) => ({ name: s.name, a: s.attributes, e: s.events })), points });
    for (const personalValue of ['ana@example.ro', 'secret-cookie', '203.0.113.7', 'Mozilla']) expect(everything).not.toContain(personalValue);
    await tracerProvider.shutdown();
    await meterProvider.shutdown();
  });
});
