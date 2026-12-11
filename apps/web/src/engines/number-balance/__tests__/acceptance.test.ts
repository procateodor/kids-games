import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import logic from '../logic';
import { restAngle, sign, sums } from '../logic';
import { configSchema, type BalanceConfig } from '../schema';
import type { BalanceState, Place } from '../logic/types';

const dir = join(import.meta.dirname, '../../../../../../content/levels/balanta-lui-martinel');
const ids = Array.from({ length: 15 }, (_, i) => `bal-${String(i + 1).padStart(2, '0')}`);
const cfgOf = (id: string): BalanceConfig => configSchema.parse(JSON.parse(readFileSync(join(dir, `${id}.json`), 'utf8')).config);

/** A deterministic pseudo-random walk of placements (no library: the seed makes failures reproducible). */
function* walk(cfg: BalanceConfig, steps: number, seed: number): Generator<BalanceState> {
  let s = logic.init(cfg);
  let x = seed;
  const rnd = () => ((x = (x * 1103515245 + 12345) % 2 ** 31) / 2 ** 31);
  const free = cfg.items.filter((i) => !i.locked);
  for (let n = 0; n < steps && s.status === 'playing'; n++) {
    const it = free[Math.floor(rnd() * free.length)]!;
    const to = (['left', 'right', 'tray'] as Place[])[Math.floor(rnd() * 3)]!;
    s = logic.reduce(s, { type: 'place', itemId: it.id, to }, cfg).state;
    yield s;
  }
}

describe('Phase 6 acceptance (doc 13): what the scale shows is always true', () => {
  it.each(ids)('%s: a free scale rests tilted exactly when the sums differ; a held one is always level', (id) => {
    const cfg = cfgOf(id);
    for (let seed = 1; seed <= 20; seed++) {
      for (const s of walk(cfg, 40, seed)) {
        const { d } = sums(s, cfg);
        const a = restAngle(s, cfg);
        if (cfg.rules.weighing === 'live') {
          expect(Math.sign(a)).toBe(Math.sign(d));
        } else {
          expect(a).toBe(0);
          // no placement without a weighing says anything about correctness
          if (s.status === 'playing') expect(sign(s, cfg)).toBe('pending');
          expect(s.status).toBe('playing');
        }
      }
    }
  });
});
