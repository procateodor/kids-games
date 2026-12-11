import { z } from 'zod';

/** Feature switches the web may read (doc 15 §6, doc 16 §3.2). A switch is a boolean; its default lives in the API configuration. */
export const featureFlags = z.strictObject({
  maintenance: z.boolean(),
  errorReporting: z.boolean(),
  /** Phase 17 (doc 18 §9): the trial may be started. */
  trial: z.boolean(),
  /** Phase 17 (doc 18 §6): plus content is served. Off, no one gets `content.plus`. */
  plusContent: z.boolean(),
  /**
   * Phase 18 (doc 18 §4): „Abonează-te” may lead to the provider's checkout. Off until the questions of doc 18 §10 are
   * answered and the pre-contract text exists (DECISIONS.md D-089).
   */
  checkout: z.boolean(),
});
export type FeatureFlags = z.infer<typeof featureFlags>;
export const FLAG_KEYS = Object.keys(featureFlags.shape) as (keyof FeatureFlags)[];

/**
 * `GET /api/v1/bootstrap` (doc 16 §1.3): what an adult screen needs before anything else. Legal versions are `null`
 * until the legal texts exist (doc 22; DECISIONS.md D-066).
 */
export const bootstrapResponse = z.strictObject({
  apiVersion: z.literal(1),
  release: z.string(),
  minClientVersion: z.string(),
  serverTime: z.iso.datetime(),
  flags: featureFlags,
  legal: z.strictObject({
    termsVersion: z.string().nullable(),
    privacyVersion: z.string().nullable(),
    withdrawalWaiverVersion: z.string().nullable(),
  }),
  auth: z.strictObject({ google: z.boolean() }),
});
export type BootstrapResponse = z.infer<typeof bootstrapResponse>;

/**
 * Compares release tags like `v2027.03.2` part by part (doc 16 §4.8); `dev` and anything unparsable never count
 * as older, so a local build is never told to update. Used by the API's 426 and the app's update prompt.
 */
export function isOlderRelease(version: string, min: string): boolean {
  const parts = (v: string) => (/^v?\d+(\.\d+)*$/.test(v) ? v.replace(/^v/, '').split('.').map(Number) : null);
  const a = parts(version);
  const b = parts(min);
  if (!a || !b) return false;
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    const d = (a[i] ?? 0) - (b[i] ?? 0);
    if (d !== 0) return d < 0;
  }
  return false;
}
