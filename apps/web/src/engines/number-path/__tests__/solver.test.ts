import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import logic from '../logic';
import { configSchema } from '../schema';

const dir = join(import.meta.dirname, '../../../../../../content/levels/pietrele-lui-tup');
const files = readdirSync(dir).filter((f) => /^sir-\d+\.json$/.test(f)).sort();
const read = (f: string) => JSON.parse(readFileSync(join(dir, f), 'utf8'));

describe('number-path solver and the thirty levels', () => {
  it('finds the thirty levels', () => expect(files).toHaveLength(30));
  it.each(files)('%s: lint-clean, solvable, verified equals the solver facts, the script wins', (f) => {
    const level = read(f);
    const cfg = configSchema.parse(level.config);
    expect(logic.lint(cfg, level)).toEqual([]);
    const r = logic.solve(cfg);
    expect(r.solvable).toBe(true);
    expect(r.facts).toEqual(level.verified);
    let s = logic.init(cfg);
    for (const a of r.script) s = logic.reduce(s, a, cfg).state;
    expect(logic.evaluate(s, cfg).solved).toBe(true);
  });

  it('fill facts: the step and the missing numbers in stone order', () => {
    expect(read('sir-09.json').verified).toEqual({ step: 2, answers: [8, 12] });
    expect(read('sir-12.json').verified).toEqual({ step: -10, answers: [70, 40] });
    expect(read('sir-14.json').verified).toEqual({ step: 3, answers: [12] });
  });
  it('jump facts: the exact jumps and the landings of every size', () => {
    expect(read('sir-10.json').verified).toEqual({ solutions: [2], hops: { 2: 5, 3: 3 } });
    expect(read('sir-13.json').verified).toEqual({ solutions: [2, 3, 4], hops: { 2: 6, 3: 4, 4: 3, 5: 2 } });
  });
  it('the D-120 twists in the facts: the frog, the line counting down, the growing and doubling rows', () => {
    expect(read('sir-24.json').verified).toEqual({ solutions: [5], hops: { 3: 2, 5: 3 } });
    expect(read('sir-22.json').verified).toEqual({ solutions: [3], hops: { 3: 4, 5: 2 } });
    expect(read('sir-26.json').verified).toEqual({ solutions: [5, 10], hops: { 2: 5, 4: 2, 5: 4, 10: 2 } });
    expect(read('sir-27.json').verified).toEqual({ rule: 'growing', answers: [7, 16] });
    expect(read('sir-29.json').verified).toEqual({ rule: 'double', answers: [16, 64] });
  });
  it('property: on random arithmetic rows the solver places the right tiles and wins', () => {
    let seed = 11;
    const rnd = (n: number) => Math.floor(((seed = (seed * 1103515245 + 12345) % 2 ** 31) / 2 ** 31) * n);
    for (let k = 0; k < 60; k++) {
      const len = 3 + rnd(6);
      const step = [1, 2, 3, 5, 10, -1, -2][rnd(7)]!;
      const start = step < 0 ? 40 + rnd(10) : rnd(10);
      const stones = Array.from({ length: len }, (_, i) => start + i * step);
      const hidden = [...new Set([2 + rnd(len - 2), len - 1])];
      const tray = [...hidden.map((i) => stones[i]!), 99].sort(() => rnd(3) - 1);
      const cfg = configSchema.parse({ theme: 'sunset', task: { mode: 'fill', stones, hidden, decoys: [], tray, show: 'numerals', arcs: 'none', checking: k % 2 ? 'live' : 'on-request' } });
      expect(logic.lint(cfg, undefined as never)).toEqual([]);
      const r = logic.solve(cfg);
      let s = logic.init(cfg);
      for (const a of r.script) s = logic.reduce(s, a, cfg).state;
      expect(logic.evaluate(s, cfg).solved).toBe(true);
    }
  });
});
