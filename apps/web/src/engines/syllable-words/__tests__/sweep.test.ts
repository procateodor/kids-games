import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { LevelEnvelope } from '@/engine-kit/types';
import logic from '../logic';
import type { SilAction } from '../logic/types';

/*
 * Every shipped level through the whole logic (D-102 integration): the schema, lint, audio, the solver's script replayed
 * to a win, and a seeded random walk of every action kind, with `describe` in both languages and `evaluate` after each
 * step. It guards the pure logic's contract (never throws, always describes) beyond the hand-written cases.
 */
const DIR = join(import.meta.dirname, '../../../../../../content/levels/cuvintele-ilincai');
const levels = readdirSync(DIR).filter((f) => /^sil-\d{2}\.json$/.test(f)).sort().map((f) => JSON.parse(readFileSync(join(DIR, f), 'utf8')));

describe('syllable-words: every shipped level through the logic', () => {
  it('finds the levels', () => { expect(levels.length).toBeGreaterThanOrEqual(3); });

  it.each(levels.map((l) => [l.id, l] as const))('%s', (_id, l) => {
    const config = logic.configSchema.parse(l.config);
    expect(logic.lint(config, l as LevelEnvelope)).toEqual([]);
    const audio = logic.audio(config);
    expect(audio.sfx.length).toBeGreaterThan(0);
    expect(audio.voice.length).toBeGreaterThan(0);
    const describeBoth = (s: ReturnType<typeof logic.init>) => {
      for (const locale of ['ro', 'en'] as const) expect(logic.describe(s, config, locale).length).toBeGreaterThan(0);
      logic.evaluate(s, config);
    };

    // the solver's own script wins
    const solved = logic.solve(config);
    expect(solved.solvable).toBe(true);
    let s = logic.init(config);
    describeBoth(s);
    for (const a of solved.script) { s = logic.reduce(s, a, config).state; describeBoth(s); }
    expect(logic.evaluate(s, config).solved).toBe(true);

    // a seeded random walk: wrong, repeated and impossible actions never throw and always describe
    let seed = l.order * 7919;
    const r = (n: number) => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed % n; };
    s = logic.init(config);
    for (let i = 0; i < 60; i++) {
      const options: SilAction[] = [{ type: 'choose', index: r(5) }, { type: 'place', tile: r(8), at: r(6) }, { type: 'clear', at: r(6) }, { type: 'read' }, { type: 'cut', gap: r(12) }];
      s = logic.reduce(s, options[r(options.length)]!, config).state;
      describeBoth(s);
    }
  });
});
