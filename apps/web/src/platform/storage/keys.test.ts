import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { CHILD_KEYS, DEVICE_KEYS } from './keys';

/** The server build's own (its names may not appear in the static site: scripts/check-bundle-size.ts). All go at sign-out, but for the board's pairing. */
const SERVER_KEYS = ['poiana.session.v1', 'poiana.device.v1', 'poiana.entitlements.v1', 'poiana.outbox.v1', 'poiana.sync.v1', 'poiana.classes.v1', 'poiana.pack.v1'];
const SPLIT_BY_CHILD = ['platform/gamification/store.ts', 'platform/hub/hubStore.ts', 'platform/settings/settingsStore.ts', 'platform/progress/progressStore.ts', 'games/runner/who.ts', 'avatar/store.ts', 'medals/store.ts'];

const files = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? files(join(dir, e.name)) : /\.(tsx?|js)$/.test(e.name) && !/\.(test|stories)\./.test(e.name) ? [join(dir, e.name)] : []));

describe('every key the app keeps', () => {
  it('is on the list, as a child’s, the tablet’s or the server build’s: a new one must say whose it is', () => {
    const known = new Set<string>([...CHILD_KEYS, ...DEVICE_KEYS, ...SERVER_KEYS]);
    const found = new Set<string>();
    for (const f of files('src').filter((x) => !/__tests__|[\\/]test[\\/]/.test(x))) {
      for (const [, key] of readFileSync(f, 'utf8').matchAll(/['"`](poiana\.[a-z.]+(?:\.v\d+|\.runner))/g)) found.add(key!);
    }
    expect([...found].filter((k) => !known.has(k))).toEqual([]);
    expect(found.size).toBeGreaterThan(10);
  });

  it('a child’s store takes its key from `keyOf`', () => {
    for (const f of SPLIT_BY_CHILD) expect(readFileSync(join('src', f), 'utf8'), f).toMatch(/keyOf\(/);
  });
});
