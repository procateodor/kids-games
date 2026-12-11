import { config } from 'zod';

/**
 * Zod compiles object parsers with `new Function` unless told not to, after probing with `Function('')`. The app's CSP
 * (packages/shared/src/csp.ts, doc 21 §2.1) has no 'unsafe-eval', so the probe would only produce a violation report on every page: jitless parsing
 * is fast enough for the app's small payloads. Imported first by main.tsx.
 */
config({ jitless: true });
